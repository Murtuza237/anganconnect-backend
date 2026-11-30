import React, { useState, useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Image, Alert, Dimensions, Modal as RNModal } from 'react-native';
import { Text, Button, Snackbar, Divider, Modal as PaperModal } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../../database';
import AppCard from '../../components/AppCard';
import DocumentThumbnail from '../../components/DocumentThumbnail';
import DocumentActionSheet from '../../components/DocumentActionSheet';
import RenameDocumentModal from '../../components/RenameDocumentModal';
import { useTheme } from '../../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../../theme/theme';
import { formatMeasurement, formatAge } from '../../utils/formatMeasurement';
import StatusBadge from '../../components/StatusBadge';
import WeightForAgeChart from '../../components/WeightForAgeChart';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ─── Category helpers ─────────────────────────────────────
const getCategoryConfig = (category) => {
  switch (category) {
    case 'pregnant':
      return { label: 'Pregnant', color: '#FBBF24', bg: '#78350F', icon: 'human-pregnant' };
    case 'lactating':
      return { label: 'Lactating', color: '#4ADE80', bg: '#14532D', icon: 'mother-nurse' };
    case 'child_0_6m':
      return { label: 'Infant (0-6m)', color: '#60A5FA', bg: '#1E3A5F', icon: 'baby-face-outline' };
    case 'child_6m_3y':
      return { label: 'Child (6m-3y)', color: '#60A5FA', bg: '#1E3A5F', icon: 'baby-face-outline' };
    case 'child_3_6y':
      return { label: 'Child (3-6y)', color: '#60A5FA', bg: '#1E3A5F', icon: 'baby-face-outline' };
    case 'child_0_5':
      return { label: 'Child (0-5y)', color: '#60A5FA', bg: '#1E3A5F', icon: 'baby-face-outline' };
    case 'adolescent':
      return { label: 'Adolescent', color: '#C084FC', bg: '#3B0764', icon: 'human-male-child' };
    default:
      return { label: category || 'General', color: '#9CA3AF', bg: '#374151', icon: 'account' };
  }
};

const isChildCategory = (category) =>
  ['child_0_6m', 'child_6m_3y', 'child_3_6y', 'child_0_5'].includes(category);

// ─── Simple sparkline chart ───────────────────────────────
const MiniChart = ({ data, color, label, unit }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  
  if (!data || data.length < 2) {
    return (
      <View style={chartStyles.emptyChart}>
        <MaterialCommunityIcons name="chart-line" size={20} color={colors.text.disabled} />
        <Text style={[chartStyles.emptyLabel, { color: colors.text.secondary }]}>{label}: {t('health.needMoreData')}</Text>
      </View>
    );
  }

  const maxVal = Math.max(...data.map(d => d.value));
  const minVal = Math.min(...data.map(d => d.value));
  const range = maxVal - minVal || 1;
  const chartHeight = 60;
  const chartWidth = SCREEN_WIDTH - 100;
  const stepX = chartWidth / (data.length - 1);

  return (
    <View style={chartStyles.container}>
      <View style={chartStyles.header}>
        <Text style={[chartStyles.label, { color }]}>{label}</Text>
        <Text style={[chartStyles.latest, { color: colors.text.primary }]}>
          {data[data.length - 1].value} {unit}
        </Text>
      </View>
      <View style={[chartStyles.chart, { height: chartHeight }]}>
        {/* Grid lines */}
        <View style={[chartStyles.gridLine, { top: 0, backgroundColor: colors.border.default }]} />
        <View style={[chartStyles.gridLine, { top: chartHeight / 2, backgroundColor: colors.border.default }]} />
        <View style={[chartStyles.gridLine, { top: chartHeight, backgroundColor: colors.border.default }]} />
        
        {/* Data points and lines */}
        {data.map((point, index) => {
          const x = index * stepX;
          const y = chartHeight - ((point.value - minVal) / range) * (chartHeight - 8);
          return (
            <View key={index}>
              <View
                style={[
                  chartStyles.dot,
                  {
                    left: x - 3,
                    top: y - 3,
                    backgroundColor: color,
                    borderColor: colors.bg.card,
                  },
                ]}
              />
              {/* Connect line to next point */}
              {index < data.length - 1 && (() => {
                const nextX = (index + 1) * stepX;
                const nextY = chartHeight - ((data[index + 1].value - minVal) / range) * (chartHeight - 8);
                const lineLength = Math.sqrt((nextX - x) ** 2 + (nextY - y) ** 2);
                const angle = Math.atan2(nextY - y, nextX - x) * (180 / Math.PI);
                return (
                  <View
                    style={[
                      chartStyles.line,
                      {
                        left: x,
                        top: y,
                        width: lineLength,
                        transform: [{ rotate: `${angle}deg` }],
                        backgroundColor: color + '60',
                      },
                    ]}
                  />
                );
              })()}
            </View>
          );
        })}
      </View>
      {/* Date labels */}
      <View style={chartStyles.dateRow}>
        <Text style={[chartStyles.dateText, { color: colors.text.secondary }]}>{data[0]?.date || ''}</Text>
        <Text style={[chartStyles.dateText, { color: colors.text.secondary }]}>{data[data.length - 1]?.date || ''}</Text>
      </View>
    </View>
  );
};

const chartStyles = StyleSheet.create({
  container: { marginBottom: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  label: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  latest: { fontSize: 14, fontWeight: '700' },
  chart: { position: 'relative', marginHorizontal: 4 },
  gridLine: { position: 'absolute', left: 0, right: 0, height: 1 },
  dot: { position: 'absolute', width: 7, height: 7, borderRadius: 4, borderWidth: 1.5 },
  line: { position: 'absolute', height: 2, borderRadius: 1, transformOrigin: 'left center' },
  emptyChart: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  emptyLabel: { ...typography.caption },
  dateRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  dateText: { ...typography.caption, fontSize: 9 },
});

// ─── Services checklist ───────────────────────────────────
const SERVICE_ITEMS = {
  child: [
    { key: 'weightMeasured', label: 'Weight measured', icon: 'scale-bathroom' },
    { key: 'heightMeasured', label: 'Height measured', icon: 'human-male-height' },
    { key: 'muacMeasured', label: 'MUAC measured', icon: 'tape-measure' },
    { key: 'hcmGiven', label: 'Hot Cooked Meal given', icon: 'food' },
    { key: 'snackGiven', label: 'Morning snack given', icon: 'food-apple' },
    { key: 'immunization', label: 'Immunization up-to-date', icon: 'needle' },
  ],
  pregnant: [
    { key: 'weightMeasured', label: 'Weight measured', icon: 'scale-bathroom' },
    { key: 'bpMeasured', label: 'Blood pressure checked', icon: 'heart-pulse' },
    { key: 'ifaGiven', label: 'IFA tablets given', icon: 'pill' },
    { key: 'ttInjection', label: 'TT injection', icon: 'needle' },
    { key: 'ancVisit', label: 'ANC visit done', icon: 'hospital-box' },
    { key: 'counselling', label: 'Nutrition counselling', icon: 'account-voice' },
  ],
  lactating: [
    { key: 'weightMeasured', label: 'Weight measured', icon: 'scale-bathroom' },
    { key: 'thrGiven', label: 'THR given', icon: 'food-variant' },
    { key: 'counselling', label: 'Breastfeeding counselling', icon: 'account-voice' },
    { key: 'childWeight', label: 'Child weight recorded', icon: 'baby-face-outline' },
  ],
  default: [
    { key: 'homeVisit', label: 'Home visit completed', icon: 'home-account' },
    { key: 'counselling', label: 'Counselling done', icon: 'account-voice' },
  ],
};

const getServiceItems = (category) => {
  if (isChildCategory(category)) return SERVICE_ITEMS.child;
  if (category === 'pregnant') return SERVICE_ITEMS.pregnant;
  if (category === 'lactating') return SERVICE_ITEMS.lactating;
  return SERVICE_ITEMS.default;
};

// ─── Main Component ───────────────────────────────────────
const MemberProfileInner = ({ member, healthRecords, documents }) => {
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const [snackVisible, setSnackVisible] = useState(false);
  const [snackMessage, setSnackMessage] = useState('');
  const catConfig = getCategoryConfig(member?.category);

  // ─── Document management state ────────────────────────────
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [docActionSheetVisible, setDocActionSheetVisible] = useState(false);
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  const showSnack = (msg) => {
    setSnackMessage(msg);
    setSnackVisible(true);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  };

  const formatExactDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '—';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const formatGender = (genderVal) => {
    if (!genderVal) return '—';
    if (genderVal === 'M' || genderVal.toLowerCase() === 'male') return 'Male';
    if (genderVal === 'F' || genderVal.toLowerCase() === 'female') return 'Female';
    return genderVal.charAt(0).toUpperCase() + genderVal.slice(1);
  };

  const calculateAge = (dob) => {
    if (!dob) return '—';
    const birth = new Date(dob);
    if (isNaN(birth.getTime())) return '—';
    const now = new Date();
    const months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth();
    if (months < 12) return `${months} months`;
    const years = Math.floor(months / 12);
    const rem = months % 12;
    return rem > 0 ? `${years}y ${rem}m` : `${years} years`;
  };

  // Build chart data from health records
  const chartData = useMemo(() => {
    const sorted = [...healthRecords].sort(
      (a, b) => new Date(a.recordDate || a.createdAt) - new Date(b.recordDate || b.createdAt)
    );
    const weightData = sorted
      .filter(hr => hr.weight)
      .map(hr => ({
        value: hr.weight,
        date: new Date(hr.recordDate || hr.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      }));
    const heightData = sorted
      .filter(hr => hr.height)
      .map(hr => ({
        value: hr.height,
        date: new Date(hr.recordDate || hr.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      }));
    const muacData = sorted
      .filter(hr => hr.muac)
      .map(hr => ({
        value: hr.muac,
        date: new Date(hr.recordDate || hr.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      }));
    return { weightData, heightData, muacData };
  }, [healthRecords]);

  // Determine services checklist for current month — mock completion state
  const serviceItems = getServiceItems(member?.category);
  const currentMonthRecords = healthRecords.filter(hr => {
    const d = new Date(hr.recordDate || hr.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const hasThisMonthRecord = currentMonthRecords.length > 0;

  // ─── Document action handlers ─────────────────────────────
  const handleDocKebabPress = useCallback((doc) => {
    const wmDoc = documents.find(d => d.id === doc.id);
    if (wmDoc) {
      setSelectedDocument(wmDoc);
      setDocActionSheetVisible(true);
    }
  }, [documents]);

  const handleRename = useCallback((doc) => {
    setSelectedDocument(doc);
    setRenameModalVisible(true);
  }, []);

  const handleRenameConfirm = useCallback(async (newName) => {
    if (!selectedDocument) return;
    try {
      await database.write(async () => {
        await selectedDocument.update(d => {
          d.documentName = newName;
          d.isSynced = false;
        });
      });
    } catch (err) {
      showSnack(t('common.error'));
    }
  }, [selectedDocument, t]);

  const handleReplace = useCallback(async (doc) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        const newFileName = asset.fileName || `doc_${Date.now()}.jpg`;
        Alert.alert(
          t('documents.replaceFile'),
          t('documents.replaceConfirm', { current: doc.displayName || doc.fileName || doc.docType, new: newFileName }),
          [
            { text: t('common.cancel'), style: 'cancel' },
            {
              text: t('common.save'),
              onPress: async () => {
                try {
                  await database.write(async () => {
                    await doc.update(d => {
                      d.localUri = asset.uri;
                      d.fileName = newFileName;
                      d.fileSize = asset.fileSize || 0;
                      d.isUploaded = false;
                      d.isSynced = false;
                    });
                  });
                  showSnack(t('documents.queuedForUpload'));
                } catch (err) {
                  showSnack(t('common.error'));
                }
              },
            },
          ]
        );
      }
    } catch (err) {
      showSnack(t('common.error'));
    }
  }, [t]);

  const handleDelete = useCallback((doc) => {
    const docName = doc.displayName || doc.fileName || doc.docType;
    Alert.alert(
      t('documents.confirmDelete'),
      t('documents.confirmDeleteMessage', { name: docName }),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('documents.delete'),
          style: 'destructive',
          onPress: async () => {
            setDeletingDocId(doc.id);
            setTimeout(async () => {
              try {
                await database.write(async () => {
                  await doc.markAsDeleted();
                });
                showSnack(t('documents.documentDeleted'));
              } catch (err) {
                showSnack(t('common.error'));
              }
              setDeletingDocId(null);
            }, 280);
          },
        },
      ]
    );
  }, [t]);

  const handleAddDocument = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        const fileName = asset.fileName || `doc_${Date.now()}.jpg`;
        const fileSize = asset.fileSize || 0;

        // Get the family of this member to associate the document
        const memberFamilyId = member._raw?.family_id || member.familyId;

        await database.write(async () => {
          await database.get('documents').create(doc => {
            if (memberFamilyId) {
              doc._raw.family_id = memberFamilyId;
            }
            doc._raw.beneficiary_id = member.id;
            doc.docType = 'Photo';
            doc.localUri = asset.uri;
            doc.fileName = fileName;
            doc.fileSize = fileSize;
            doc.isUploaded = false;
            doc.isSynced = false;
            doc.isDeleted = false;
          });
        });

        showSnack(t('health.docUploaded') || 'Document saved successfully!');
      }
    } catch (err) {
      console.error('Document upload error:', err);
      showSnack(t('common.error') || 'Failed to save document');
    }
  };

  if (!member) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="account-off" size={48} color={colors.text.disabled} />
          <Text style={[styles.emptyText, { color: colors.text.secondary }]}>{t('common.noData')}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* ─── Personal Details Card ──────────────────── */}
        <AppCard style={[styles.profileCard, { backgroundColor: colors.surface }]}>
          <View style={styles.profileRow}>
            <View style={[styles.avatarCircle, { backgroundColor: catConfig.bg }]}>
              <MaterialCommunityIcons name={catConfig.icon} size={28} color={catConfig.color} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: colors.text.primary }]}>{member.name}</Text>
              <View style={[styles.categoryBadge, { backgroundColor: catConfig.bg }]}>
                <Text style={[styles.categoryText, { color: catConfig.color }]}>{catConfig.label}</Text>
              </View>
            </View>
          </View>

          <View style={[styles.detailsGrid, { backgroundColor: colors.bg.elevated }]}>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="cake-variant" size={16} color={colors.text.secondary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>{t('memberProfile.dob') || 'Date of Birth'}</Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>{formatExactDate(member.dob)}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="calendar-clock" size={16} color={colors.text.secondary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>{t('memberProfile.age') || 'Age'}</Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>{calculateAge(member.dob)}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="gender-male-female" size={16} color={colors.text.secondary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>{t('memberProfile.gender') || 'Gender'}</Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>{formatGender(member.gender)}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <MaterialCommunityIcons name="card-account-details-outline" size={16} color={colors.text.secondary} />
              <View>
                <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>{t('memberProfile.aadhaarLast4') || 'Aadhaar (Last 4)'}</Text>
                <Text style={[styles.detailValue, { color: colors.text.primary }]}>{member.aadhaarMasked || 'XXXX'}</Text>
              </View>
            </View>
          </View>

          {member.category === 'pregnant' && (
            <View style={styles.pregnancyInfo}>
              <Divider style={{ marginVertical: spacing.md, backgroundColor: colors.border.default }} />
              <Text style={[styles.sectionLabel, { color: colors.text.secondary }]}>{t('memberProfile.pregnancyDetails') || 'Pregnancy Details'}</Text>
              <View style={styles.pregnancyGrid}>
                <View style={styles.pregnancyStat}>
                  <Text style={[styles.pregnancyValue, { color: colors.accent.primary }]}>{formatDate(member.lmp)}</Text>
                  <Text style={[styles.pregnancyLabel, { color: colors.text.secondary }]}>LMP</Text>
                </View>
                <View style={styles.pregnancyStat}>
                  <Text style={[styles.pregnancyValue, { color: colors.accent.primary }]}>{formatDate(member.edd)}</Text>
                  <Text style={[styles.pregnancyLabel, { color: colors.text.secondary }]}>EDD</Text>
                </View>
                <View style={styles.pregnancyStat}>
                  <Text style={[styles.pregnancyValue, { color: colors.accent.primary }]}>{member.pregnancyMonth || '—'}</Text>
                  <Text style={[styles.pregnancyLabel, { color: colors.text.secondary }]}>Month</Text>
                </View>
              </View>
            </View>
          )}
        </AppCard>

        {isChildCategory(member.category) && (
          <AppCard style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="chart-line" size={18} color={colors.accent.primary} />
              <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>{t('memberProfile.healthTimeline') || 'Health Metrics Timeline'}</Text>
              <Text style={[styles.sectionCount, { color: colors.accent.primary }]}>
                {healthRecords.length} Record{healthRecords.length !== 1 ? 's' : ''}
              </Text>
            </View>

            {healthRecords.length > 0 && (() => {
              const sorted = [...healthRecords].sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt));
              const latest = sorted[0];
              return (
                <View style={[styles.latestSummary, { backgroundColor: colors.bg.elevated }]}>
                  <View style={styles.latestRow}>
                    <View style={styles.latestStat}>
                      <Text style={[styles.latestValue, { color: colors.text.primary }]}>{latest.weight ? formatMeasurement(latest.weight, 'kg') : '—'}</Text>
                      <Text style={[styles.latestLabel, { color: colors.text.secondary }]}>Weight</Text>
                    </View>
                    <View style={[styles.latestDivider, { backgroundColor: colors.border.default }]} />
                    <View style={styles.latestStat}>
                      <Text style={[styles.latestValue, { color: colors.text.primary }]}>{latest.height ? formatMeasurement(latest.height, 'cm') : '—'}</Text>
                      <Text style={[styles.latestLabel, { color: colors.text.secondary }]}>Height</Text>
                    </View>
                    <View style={[styles.latestDivider, { backgroundColor: colors.border.default }]} />
                    <View style={styles.latestStat}>
                      <Text style={[styles.latestValue, { color: colors.text.primary }]}>{latest.muac ? formatMeasurement(latest.muac, 'cm') : '—'}</Text>
                      <Text style={[styles.latestLabel, { color: colors.text.secondary }]}>MUAC</Text>
                    </View>
                  </View>
                  <View style={styles.latestFooter}>
                    <StatusBadge status={latest.nutritionStatus?.toLowerCase() || 'normal'} />
                    <Text style={[styles.latestDate, { color: colors.text.secondary }]}>
                      As of {new Date(latest.recordDate || latest.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                  </View>
                </View>
              );
            })()}

            <View style={styles.inlineChartContainer}>
              <WeightForAgeChart
                healthRecords={healthRecords}
                beneficiary={member}
                height={220}
                compact={true}
                onAddRecord={() => navigation.navigate('RecordHealthData', { beneficiaryId: member.id })}
              />
            </View>

            {healthRecords.length > 0 && (
              <View style={styles.historyContainer}>
                <Text style={[styles.historyTitle, { color: colors.text.secondary }]}>All Measurements</Text>
                {[...healthRecords]
                  .sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt))
                  .map((hr) => (
                    <TouchableOpacity
                      key={hr.id}
                      style={[styles.historyRow, { borderBottomColor: colors.border.default }]}
                      onPress={() => navigation.navigate('GrowthChart', { beneficiaryId: member.id })}
                      activeOpacity={0.7}
                    >
                      <View style={styles.historyLeft}>
                        <Text style={[styles.historyDate, { color: colors.text.primary }]}>
                          {new Date(hr.recordDate || hr.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Text>
                        <Text style={[styles.historyValues, { color: colors.text.secondary }]}>
                          {hr.weight ? `Wt: ${formatMeasurement(hr.weight, 'kg')}` : ''}
                          {hr.height ? `  ·  Ht: ${formatMeasurement(hr.height, 'cm')}` : ''}
                          {hr.muac ? `  ·  MUAC: ${formatMeasurement(hr.muac, 'cm')}` : ''}
                        </Text>
                      </View>
                      <StatusBadge status={hr.nutritionStatus?.toLowerCase() || 'normal'} />
                      <TouchableOpacity
                        style={styles.editIconBtn}
                        onPress={() => navigation.navigate('RecordHealthData', {
                          beneficiaryId: member.id,
                          recordId: hr.id,
                        })}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <MaterialCommunityIcons name="pencil-outline" size={16} color={colors.text.secondary} />
                      </TouchableOpacity>
                    </TouchableOpacity>
                  ))}
              </View>
            )}

            <Button
              mode="outlined"
              icon="plus"
              onPress={() => navigation.navigate('RecordHealthData', { beneficiaryId: member.id })}
              style={[styles.addMeasurementBtn, { borderColor: colors.accent.primary }]}
              textColor={colors.accent.primary}
            >
              Add New Measurement
            </Button>
          </AppCard>
        )}

        <AppCard style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="clipboard-check-outline" size={18} color={colors.accent.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>{t('memberProfile.servicesThisMonth') || 'Services This Month'}</Text>
          </View>
          <View style={styles.checklistContainer}>
            {serviceItems.map((item) => {
              const isDone = item.key === 'weightMeasured' ? currentMonthRecords.some(r => r.weight) :
                             item.key === 'heightMeasured' ? currentMonthRecords.some(r => r.height) :
                             item.key === 'muacMeasured' ? currentMonthRecords.some(r => r.muac) :
                             item.key === 'homeVisit' ? member.homeVisitCompleted :
                             item.key === 'counselling' ? member.counsellingDone :
                             false;

              const handleToggle = async () => {
                if (item.key === 'homeVisit' || item.key === 'counselling') {
                   try {
                     await database.write(async () => {
                       await member.update(m => {
                         if (item.key === 'homeVisit') m.homeVisitCompleted = !isDone;
                         if (item.key === 'counselling') m.counsellingDone = !isDone;
                       });
                     });
                   } catch (err) {
                     showSnack(t('common.error') || 'Failed to update status');
                   }
                } else {
                   showSnack('This service is automatically tracked from records.');
                }
              };

              return (
                <TouchableOpacity key={item.key} style={styles.checklistItem} onPress={handleToggle} activeOpacity={0.7}>
                  <View style={[
                    styles.checkCircle,
                    { borderColor: colors.border.default },
                    isDone && { backgroundColor: colors.status.normal.fg, borderColor: colors.status.normal.fg }
                  ]}>
                    {isDone && (
                      <MaterialCommunityIcons name="check" size={14} color="#FFF" />
                    )}
                  </View>
                  <MaterialCommunityIcons name={item.icon} size={16} color={isDone ? colors.status.normal.fg : colors.text.secondary} />
                  <Text style={[styles.checklistLabel, { color: colors.text.primary }, isDone && [styles.checklistLabelDone, { color: colors.text.secondary }]]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </AppCard>

        <AppCard style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="file-document-multiple" size={18} color={colors.accent.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>{t('memberProfile.uploadedDocuments') || 'Uploaded Documents'}</Text>
            <Text style={[styles.sectionCount, { color: colors.accent.primary }]}>{documents.length}</Text>
          </View>

          {documents.length === 0 ? (
            <View style={styles.emptySection}>
              <MaterialCommunityIcons name="file-hidden" size={36} color={colors.text.disabled} />
              <Text style={[styles.emptySectionText, { color: colors.text.secondary }]}>{t('memberProfile.noDocuments') || 'No documents uploaded yet'}</Text>
              <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.md }}>
                 <Button
                  mode="contained"
                  icon="upload"
                  onPress={handleAddDocument}
                  buttonColor={colors.accent.primary}
                  textColor={colors.text.inverse}
                >
                  {t('memberProfile.addDocument')}
                </Button>
                <Button
                  mode="outlined"
                  icon="cloud-search"
                  onPress={() => showSnack('DigiLocker integration coming soon')}
                  textColor={colors.text.secondary}
                  style={{ borderColor: colors.border.default }}
                >
                  DigiLocker
                </Button>
              </View>
            </View>
          ) : (
            <View style={styles.documentsGrid}>
              {documents.map((doc, index) => (
                <DocumentThumbnail
                  key={doc.id}
                  document={{
                    ...doc._raw,
                    id: doc.id,
                    type: doc.docType,
                    localUri: doc.localUri,
                    displayName: doc.displayName,
                    icon: doc.localUri ? 'file-image' : 'file-document',
                    status: doc.isUploaded ? 'uploaded' : 'pending',
                    isUploaded: doc.isUploaded,
                    isDigiLockerVerified: doc.isDigiLockerVerified,
                    source: doc.source,
                    fileName: doc.fileName,
                    docType: doc.docType,
                  }}
                  index={index}
                  isDeleting={deletingDocId === doc.id}
                  onKebabPress={handleDocKebabPress}
                  onPress={() => {
                    if (doc.localUri) {
                      setPreviewDoc(doc);
                    } else {
                      showSnack(`${doc.displayName || doc.docType} — ${t('documents.uploaded')}`);
                    }
                  }}
                />
              ))}
            </View>
          )}

          {documents.length > 0 && (
            <Button
              mode="contained"
              icon="camera-plus"
              onPress={handleAddDocument}
              style={[styles.addDocButton, { backgroundColor: colors.accent.primary }]}
              labelStyle={styles.addDocLabel}
              textColor={colors.text.inverse}
            >
              {t('memberProfile.addDocument') || 'Add Document'}
            </Button>
          )}
        </AppCard>

        {healthRecords.length > 0 && (
          <AppCard style={[styles.sectionCard, { backgroundColor: colors.surface }]}>
            <View style={styles.sectionHeader}>
              <MaterialCommunityIcons name="table" size={18} color={colors.accent.primary} />
              <Text style={[styles.sectionTitle, { color: colors.text.secondary }]}>{t('health.recentMeasurements') || 'Recent Measurements'}</Text>
            </View>
            <View style={[styles.tableHeader, { backgroundColor: colors.bg.elevated }]}>
              <Text style={[styles.tableCell, styles.tableCellDate, { color: colors.text.secondary }]}>Date</Text>
              <Text style={[styles.tableCell, { color: colors.text.secondary }]}>Wt (kg)</Text>
              <Text style={[styles.tableCell, { color: colors.text.secondary }]}>Ht (cm)</Text>
              <Text style={[styles.tableCell, { color: colors.text.secondary }]}>MUAC</Text>
              <Text style={[styles.tableCell, { color: colors.text.secondary }]}>Status</Text>
            </View>
            {[...healthRecords]
              .sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt))
              .slice(0, 6)
              .map((hr) => (
                <View key={hr.id} style={[styles.tableRow, { borderBottomColor: colors.border.default }]}>
                  <Text style={[styles.tableCell, styles.tableCellDate, { color: colors.text.primary }]}>
                    {new Date(hr.recordDate || hr.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </Text>
                  <Text style={[styles.tableCell, { color: colors.text.primary }]}>{hr.weight ? formatMeasurement(hr.weight, '') : '—'}</Text>
                  <Text style={[styles.tableCell, { color: colors.text.primary }]}>{hr.height ? formatMeasurement(hr.height, '') : '—'}</Text>
                  <Text style={[styles.tableCell, { color: colors.text.primary }]}>{hr.muac || '—'}</Text>
                  <Text style={[
                    styles.tableCell,
                    hr.nutritionStatus === 'SAM' && { color: colors.status.sam.fg },
                    hr.nutritionStatus === 'MAM' && { color: colors.status.mam.fg },
                    hr.nutritionStatus === 'Normal' && { color: colors.status.normal.fg },
                  ]}>
                    {hr.nutritionStatus || '—'}
                  </Text>
                </View>
              ))}
          </AppCard>
        )}
      </ScrollView>

      {/* Document management modals */}
      <DocumentActionSheet
        visible={docActionSheetVisible}
        onDismiss={() => setDocActionSheetVisible(false)}
        document={selectedDocument}
        onRename={handleRename}
        onReplace={handleReplace}
        onDelete={handleDelete}
      />
      <RenameDocumentModal
        visible={renameModalVisible}
        onDismiss={() => setRenameModalVisible(false)}
        document={selectedDocument}
        onConfirm={handleRenameConfirm}
      />

      {/* Image Preview Modal */}
      <RNModal
        visible={!!previewDoc}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewDoc(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle} numberOfLines={1}>
              {previewDoc?.displayName || previewDoc?.type || previewDoc?.docType || 'Document'}
            </Text>
            <TouchableOpacity
              onPress={() => setPreviewDoc(null)}
              style={styles.previewCloseBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <MaterialCommunityIcons name="close" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
          {previewDoc?.localUri ? (
            <Image
              source={{ uri: previewDoc.localUri }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.previewEmpty}>
              <MaterialCommunityIcons name="file-document-outline" size={64} color="#FFFFFF80" />
              <Text style={styles.previewEmptyText}>No preview available</Text>
            </View>
          )}
        </View>
      </RNModal>

      <Snackbar
        visible={snackVisible}
        onDismiss={() => setSnackVisible(false)}
        duration={2000}
        style={[styles.snackbar, { backgroundColor: colors.text.primary }]}
      >
        <Text style={{ color: colors.text.inverse }}>{snackMessage}</Text>
      </Snackbar>
    </View>
  );
};

// ─── Styles ──────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  emptyText: { ...typography.bodySmall, marginTop: spacing.md },

  // Profile Card
  profileCard: {
    margin: spacing.lg,
    borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  avatarCircle: {
    width: 56, height: 56, borderRadius: 28,
    justifyContent: 'center', alignItems: 'center', marginRight: spacing.md,
  },
  profileInfo: { flex: 1 },
  profileName: { ...typography.h2, fontSize: 18, marginBottom: 4 },
  categoryBadge: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: borderRadius.full,
  },
  categoryText: { fontSize: 11, fontWeight: '700' },
  detailsGrid: {
    borderRadius: borderRadius.md,
    padding: spacing.md, gap: spacing.md,
  },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  detailLabel: { ...typography.caption, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.3 },
  detailValue: { fontSize: 14, fontWeight: '600' },

  // Pregnancy info
  pregnancyInfo: {},
  sectionLabel: { ...typography.label, marginBottom: spacing.sm },
  pregnancyGrid: { flexDirection: 'row', justifyContent: 'space-around' },
  pregnancyStat: { alignItems: 'center' },
  pregnancyValue: { fontSize: 14, fontWeight: '700' },
  pregnancyLabel: { ...typography.caption, fontSize: 10 },

  // Section Card
  sectionCard: {
    padding: spacing.lg, marginHorizontal: spacing.lg,
    marginBottom: spacing.lg
  },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.label, flex: 1 },
  sectionCount: { ...typography.caption, fontWeight: '600' },
  chartsContainer: { paddingTop: spacing.sm },

  emptySection: {
    alignItems: 'center', paddingVertical: spacing.xxl, gap: spacing.sm,
  },
  emptySectionText: { ...typography.bodySmall, textAlign: 'center' },

  // Checklist
  checklistContainer: { gap: spacing.sm },
  checklistItem: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  checkCircle: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center', alignItems: 'center',
  },
  checklistLabel: { fontSize: 13, flex: 1 },
  checklistLabelDone: { textDecorationLine: 'line-through' },

  // Documents
  documentsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm,
    marginBottom: spacing.md,
  },
  docThumbnail: {
    width: (SCREEN_WIDTH - 80) / 3,
    borderRadius: borderRadius.md,
    padding: spacing.sm, alignItems: 'center',
    borderWidth: 1,
  },
  docIconContainer: {
    width: 44, height: 44, borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center', marginBottom: spacing.xs,
  },
  docName: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  docDate: { fontSize: 9 },
  addDocButton: {
    borderRadius: borderRadius.md, marginTop: spacing.sm,
  },
  addDocLabel: { fontSize: 13 },

  // Table
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: spacing.sm, paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.sm, marginBottom: spacing.xs,
  },
  tableRow: {
    flexDirection: 'row', paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
  },
  tableCell: {
    flex: 1, fontSize: 11,
    textAlign: 'center', fontWeight: '500',
  },
  tableCellDate: { flex: 1.3, textAlign: 'left', fontWeight: '600' },

  // Latest measurements summary
  latestSummary: {
    borderRadius: borderRadius.md,
    padding: spacing.md, marginBottom: spacing.md,
  },
  latestRow: { flexDirection: 'row', alignItems: 'center' },
  latestStat: { flex: 1, alignItems: 'center' },
  latestValue: { fontSize: 16, fontWeight: '700' },
  latestLabel: { ...typography.caption, fontSize: 9, textTransform: 'uppercase', marginTop: 2 },
  latestDivider: { width: 1, height: 30 },
  latestFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  latestDate: { ...typography.caption, fontStyle: 'italic' },

  // Inline chart
  inlineChartContainer: { marginBottom: spacing.md },

  // Measurement history
  historyContainer: { marginTop: spacing.sm },
  historyTitle: { ...typography.label, marginBottom: spacing.sm },
  historyRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.sm, borderBottomWidth: 1,
  },
  historyLeft: { flex: 1 },
  historyDate: { fontSize: 13, fontWeight: '600' },
  historyValues: { ...typography.caption, marginTop: 2 },
  editIconBtn: { padding: 4 },
  snackbar: { marginBottom: 80 },
  addMeasurementBtn: { marginTop: spacing.md, borderRadius: borderRadius.md },

  // Document Preview Modal
  previewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 54,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    zIndex: 10,
  },
  previewTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    marginRight: spacing.md,
  },
  previewCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: Dimensions.get('window').width - 32,
    height: Dimensions.get('window').height * 0.65,
  },
  previewEmpty: {
    alignItems: 'center',
    gap: spacing.md,
  },
  previewEmptyText: {
    color: '#FFFFFF80',
    fontSize: 14,
    fontWeight: '500',
  },
});

// ─── WatermelonDB observable wrapper ─────────────────────
const MemberProfileObserved = withObservables(['route'], ({ route }) => {
  const memberId = route.params?.memberId;
  return {
    member: database.get('beneficiaries').findAndObserve(memberId),
    healthRecords: database.get('health_records').query(
      Q.where('beneficiary_id', memberId),
      Q.where('is_deleted', false)
    ).observe(),
    documents: database.get('documents').query(
      Q.where('beneficiary_id', memberId),
      Q.where('is_deleted', false)
    ).observe(),
  };
})(MemberProfileInner);

export default function MemberProfileScreen(props) {
  return <MemberProfileObserved {...props} />;
}
