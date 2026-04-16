import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, FAB, Snackbar, Portal, Modal, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import MemberListItem from '../../components/MemberListItem';
import DocumentThumbnail from '../../components/DocumentThumbnail';
import ActivityFeedItem from '../../components/ActivityFeedItem';
import CommunitiesDataManager from '../../services/CommunitiesDataManager';
import DigiLockerService from '../../services/DigiLockerService';
import { database } from '../../database';
import { useTheme } from '../../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../../theme/theme';
import StatusBadge from '../../components/StatusBadge';
import { formatMeasurement } from '../../utils/formatMeasurement';
import * as ImagePicker from 'expo-image-picker';

const getExpectedDocs = (t) => [
  { type: 'Aadhaar Card', label: t('documents.aadhaar'), icon: 'card-account-details' },
  { type: 'Samagra ID', label: t('documents.samagra'), icon: 'identifier' },
  { type: 'Bank Passbook', label: t('documents.bank'), icon: 'bank' },
  { type: 'Birth Certificate', label: t('documents.birth'), icon: 'certificate' },
  { type: 'Vaccination Card', label: t('documents.vaccination'), icon: 'needle' },
];

const FamilyProfileScreen = ({ family, members, documents, healthRecords, route, navigation }) => {
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  
  const TABS = [
    { key: 'members', label: t('profile.members'), icon: 'account-group' },
    { key: 'health', label: t('profile.health'), icon: 'heart-pulse' },
    { key: 'documents', label: t('profile.documents'), icon: 'file-document-multiple' },
    { key: 'activity', label: t('profile.activity'), icon: 'timeline-clock' },
  ];

  const EXPECTED_DOCS = getExpectedDocs(t);

  const activities = React.useMemo(() => {
    const hrEvents = healthRecords.map(hr => ({
      id: `hr_${hr.id}`,
      type: 'health',
      icon: 'scale-bathroom',
      message: hr.weight || hr.height 
        ? `${t('health.measurementsRecorded')}: ${[hr.weight && `${hr.weight}kg`, hr.height && `${hr.height}cm`].filter(Boolean).join(', ')}` 
        : t('health.recordUpdated'),
      timestamp: hr.createdAt
    }));
    const docEvents = documents.map(d => ({
      id: `doc_${d.id}`,
      type: 'document',
      icon: 'file-upload',
      message: `${d.docType || 'Document'} ${t('health.docUploaded')}`,
      timestamp: d.createdAt
    }));
    return [...hrEvents, ...docEvents].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [healthRecords, documents, t]);

  const [activeTab, setActiveTab] = useState('members');
  const [expandedMember, setExpandedMember] = useState(null);
  const [snackVisible, setSnackVisible] = useState(false);
  const [snackMessage, setSnackMessage] = useState('');
  const [actionSheetVisible, setActionSheetVisible] = useState(false);

  const showSnack = (msg) => {
    setSnackMessage(msg);
    setSnackVisible(true);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return t('common.never') || 'Never';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return t('common.never') || 'Never';
    return date.toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const maskMobile = (mobile) => {
    if (!mobile) return '';
    return mobile.substring(0, 3) + '****' + mobile.substring(7);
  };

  // Get last service date for a member
  const getLastServiceDate = (memberId) => {
    const memberRecords = healthRecords.filter(hr => hr.beneficiaryId === memberId);
    if (memberRecords.length === 0) return null;
    const sorted = memberRecords.sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt));
    return sorted[0]?.recordDate || sorted[0]?.createdAt;
  };

  const uploadedDocs = documents.filter((d) => d.isUploaded).length;
  const totalDocs = EXPECTED_DOCS.length;

  const fullDocumentsList = React.useMemo(() => {
    return EXPECTED_DOCS.map(expected => {
      const existing = documents.find(d => d.docType === expected.type);
      if (existing) {
        return {
          ...existing._raw,
          type: existing.docType,
          localUri: existing.localUri,
          icon: expected.icon,
          status: existing.isUploaded ? 'uploaded' : 'pending',
          isUploaded: existing.isUploaded,
        };
      }
      return {
        id: `empty_${expected.type}`,
        type: expected.type,
        icon: expected.icon,
        status: 'missing',
        isUploaded: false,
      };
    });
  }, [documents]);

  const renderProfileHeader = () => (
    <View style={[styles.profileCard, { backgroundColor: colors.surface }]}>
      <View style={styles.profileHeader}>
        <View style={[styles.avatarLarge, { backgroundColor: colors.accent.muted }]}>
          <Text style={[styles.avatarText, { color: colors.accent.secondary }]}>
            {family?.headName?.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={[styles.profileName, { color: colors.text.primary }]}>{family?.headName}</Text>
          <View style={styles.profileDetail}>
            <MaterialCommunityIcons name="map-marker" size={14} color={colors.text.secondary} />
            <Text style={[styles.profileDetailText, { color: colors.text.secondary }]} numberOfLines={1}>
              {family?.address || 'No Address'}
            </Text>
          </View>
          {/* Hamlet / Tola info */}
          <View style={styles.profileDetail}>
            <MaterialCommunityIcons name="home-city" size={14} color={colors.text.secondary} />
            <Text style={[styles.profileDetailText, { color: colors.text.secondary }]} numberOfLines={1}>
              {family?.village || 'Village'}{family?.tehsil ? `, ${family.tehsil}` : ''}
            </Text>
          </View>
          <View style={styles.profileDetail}>
            <MaterialCommunityIcons name="phone" size={14} color={colors.text.secondary} />
            <Text style={[styles.profileDetailText, { color: colors.text.secondary }]}>{maskMobile(family?.mobile) || t('common.noMobile') || 'No Mobile'}</Text>
          </View>
        </View>
        <TouchableOpacity style={[styles.editButton, { backgroundColor: colors.accent.header }]} onPress={() => showSnack(t('common.editHint') || 'Edit coming soon!')}>
          <MaterialCommunityIcons name="pencil" size={18} color={colors.accent.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.idsRow}>
        <View style={[styles.idChip, { backgroundColor: colors.bg.elevated }]}>
          <MaterialCommunityIcons name="card-account-details" size={12} color={colors.status.info.fg} />
          <Text style={[styles.idText, { color: colors.text.secondary }]}>Family ID: {family?.id?.substring(0,6) || ''}</Text> 
        </View>
        <View style={[styles.idChip, { backgroundColor: colors.bg.elevated }]}>
          <MaterialCommunityIcons name="identifier" size={12} color="#7C4DFF" />
          <Text style={[styles.idText, { color: colors.text.secondary }]}>{family?.rationCard || 'No Ration'}</Text>
        </View>
      </View>

      <View style={[styles.profileStats, { backgroundColor: colors.bg.elevated }]}>
        <View style={styles.profileStat}>
          <Text style={[styles.profileStatValue, { color: colors.accent.primary }]}>{family?.memberCount || members.length}</Text>
          <Text style={[styles.profileStatLabel, { color: colors.text.secondary }]}>{t('profile.members')}</Text>
        </View>
        <View style={[styles.profileStatDivider, { backgroundColor: colors.border.default }]} />
        <View style={styles.profileStat}>
          <Text style={[styles.profileStatValue, { color: colors.accent.primary }]}>{uploadedDocs}/{totalDocs}</Text>
          <Text style={[styles.profileStatLabel, { color: colors.text.secondary }]}>{t('profile.documents')}</Text>
        </View>
        <View style={[styles.profileStatDivider, { backgroundColor: colors.border.default }]} />
        <View style={styles.profileStat}>
          <Text style={[styles.profileStatValue, { color: colors.accent.primary }]}>{formatDate(family?.updatedAt)}</Text>
          <Text style={[styles.profileStatLabel, { color: colors.text.secondary }]}>{t('profile.lastUpdate')}</Text>
        </View>
      </View>
    </View>
  );

  const renderTabBar = () => (
    <View style={[styles.tabBar, { backgroundColor: colors.surface }]}>
      {TABS.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={[styles.tab, activeTab === tab.key && styles.tabActive]}
          onPress={() => setActiveTab(tab.key)}
        >
          <MaterialCommunityIcons
            name={tab.icon}
            size={18}
            color={activeTab === tab.key ? colors.accent.primary : colors.text.secondary}
          />
          <Text style={[styles.tabLabel, { color: colors.text.secondary }, activeTab === tab.key && { color: colors.accent.primary, fontWeight: '700' }]}>
            {tab.label}
          </Text>
          {activeTab === tab.key && <View style={[styles.tabIndicator, { backgroundColor: colors.accent.primary }]} />}
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderMembersTab = () => (
    <View>
      <View style={styles.tabSectionHeader}>
        <Text style={styles.tabSectionTitle}>{t('profile.familyMembers')}</Text>
        <Text style={styles.tabSectionCount}>{members.length}</Text>
      </View>
      {members.map((member) => {
        // Find latest health record for this member
        const latestHr = healthRecords
          .filter(hr => hr.beneficiaryId === member.id)
          .sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt))[0];
        
        const lastServiceDate = getLastServiceDate(member.id);
          
        return (
          <View key={member.id}>
            <MemberListItem
              member={{
                ...member._raw,
                nutritionStatus: latestHr?.nutritionStatus,
                weight: latestHr?.weight,
                height: latestHr?.height,
                muac: latestHr?.muac,
                ancVisits: 0, // Mocked for now
                lastServiceDate: lastServiceDate,
              }}
              expanded={expandedMember === member.id}
              onPress={() =>
                setExpandedMember(expandedMember === member.id ? null : member.id)
              }
            />
            {/* Tap to view full profile */}
            {expandedMember === member.id && (
              <TouchableOpacity
                style={[styles.viewProfileButton, { backgroundColor: colors.accent.header, borderColor: colors.accent.primary + '30' }]}
                onPress={() => navigation.navigate('MemberProfile', {
                  memberId: member.id,
                  memberName: member.name,
                  familyId: family?.id,
                })}
              >
                <MaterialCommunityIcons name="account-details" size={16} color={colors.accent.primary} />
                <Text style={[styles.viewProfileText, { color: colors.accent.primary }]}>{t('profile.viewFullProfile') || 'View Full Profile'}</Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={colors.accent.primary} />
              </TouchableOpacity>
            )}
          </View>
        );
      })}
    </View>
  );

  const renderDocumentsTab = () => (
    <View>
      <View style={styles.tabSectionHeader}>
        <Text style={styles.tabSectionTitle}>{t('profile.documents')}</Text>
        <Text style={styles.tabSectionCount}>
          {uploadedDocs}/{totalDocs} {t('documents.uploaded')}
        </Text>
      </View>

      <View style={[styles.docContainer, { backgroundColor: colors.surface, borderColor: colors.border.default }]}>
        <View style={styles.docProgress}>
          <View style={[styles.docProgressBar, { backgroundColor: colors.border.default }]}>
            <View style={[styles.docProgressFill, { width: `${(uploadedDocs / totalDocs) * 100}%`, backgroundColor: colors.accent.primary }]} />
          </View>
          <Text style={[styles.docProgressText, { color: colors.accent.primary }]}>{Math.round((uploadedDocs / totalDocs) * 100)}%</Text>
        </View>
        <View style={styles.docGrid}>
          {fullDocumentsList.map((doc) => (
            <DocumentThumbnail
              key={doc.id || doc.type}
              document={doc}
              onPress={async () => {
                if (doc.isUploaded) {
                  showSnack(`${t('documents.viewing')} ${doc.type}...`);
                } else {
                  showSnack(`${t('documents.connecting')} ${doc.type}...`);
                  const beneficiaryId = members[0]?.id || family?.id;
                  const result = await DigiLockerService.connectDigiLocker(beneficiaryId, doc.type);
                  if (result.success) {
                    showSnack(t('documents.digiSuccess'));
                  } else {
                    showSnack(`${t('documents.digiError')}: ${result.error}`);
                  }
                }
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );

  const renderHealthTab = () => (
    <View>
      <View style={styles.tabSectionHeader}>
        <Text style={styles.tabSectionTitle}>{t('health.records')}</Text>
        <Text style={styles.tabSectionCount}>
          {healthRecords.length} Record{healthRecords.length !== 1 ? 's' : ''}
        </Text>
      </View>
      {healthRecords.length === 0 ? (
        <View style={styles.docEmptyState}>
          <MaterialCommunityIcons name="chart-line" size={48} color={colors.text.disabled} />
          <Text style={[styles.docEmptyTitle, { color: colors.text.secondary }]}>{t('health.notEnoughData')}</Text>
          <Text style={[styles.docEmptySubtitle, { color: colors.text.secondary }]}>{t('health.trendDesc')}</Text>
        </View>
      ) : (
        <View style={{ paddingHorizontal: spacing.lg }}>
          {/* Per-member health summaries */}
          {members.map((member) => {
            const memberRecords = healthRecords.filter(hr => hr.beneficiaryId === member.id);
            if (memberRecords.length === 0) return null;
            const latest = [...memberRecords]
              .sort((a, b) => new Date(b.recordDate || b.createdAt) - new Date(a.recordDate || a.createdAt))[0];
            return (
              <TouchableOpacity
                key={member.id}
                style={[styles.healthMemberRow, { backgroundColor: colors.surface, borderColor: colors.border.default }]}
                onPress={() => navigation.navigate('MemberProfile', { memberId: member.id, memberName: member.name })}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.healthMemberName, { color: colors.text.primary }]}>{member.name}</Text>
                  <Text style={[styles.healthMemberValues, { color: colors.text.secondary }]}>
                    {latest.weight ? `Wt: ${formatMeasurement(latest.weight, 'kg')}` : ''}
                    {latest.height ? `  ·  Ht: ${formatMeasurement(latest.height, 'cm')}` : ''}
                  </Text>
                </View>
                <StatusBadge status={latest.nutritionStatus?.toLowerCase() || 'normal'} />
                <MaterialCommunityIcons name="chevron-right" size={18} color={colors.text.disabled} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );

  const renderActivityTab = () => (
    <View>
      <View style={styles.tabSectionHeader}>
        <Text style={[styles.tabSectionTitle, { color: colors.text.secondary }]}>{t('profile.activityTimeline')}</Text>
        <Text style={[styles.tabSectionCount, { color: colors.text.secondary }]}>{activities.length} {t('profile.events')}</Text>
      </View>
      {activities.map((activity, index) => (
        <ActivityFeedItem
          key={activity.id}
          activity={activity}
          isLast={index === activities.length - 1}
        />
      ))}
    </View>
  );

  const renderActionSheet = () => (
    <Portal>
      <Modal
        visible={actionSheetVisible}
        onDismiss={() => setActionSheetVisible(false)}
        contentContainerStyle={styles.actionSheet}
      >
        <Text style={[styles.actionSheetTitle, { color: colors.text.primary }]}>{t('actions.addUpdate')}</Text>
        <View style={[styles.actionSheetDivider, { backgroundColor: colors.border.default }]} />

        {[
          { icon: 'scale-bathroom', label: t('actions.recordWeightHeight'), color: colors.primary },
          { icon: 'tape-measure', label: t('actions.recordMuac'), color: colors.secondary },
          { icon: 'file-upload', label: t('actions.uploadDoc'), color: colors.info },
          { icon: 'hospital-box', label: t('actions.logAnc'), color: '#EC407A' },
          { icon: 'home-account', label: t('actions.logHome'), color: '#7C4DFF' },
          { icon: 'food-apple', label: t('actions.recordNutrition'), color: '#FF9800' },
        ].map((action, index) => (
          <TouchableOpacity
            key={index}
            style={styles.actionItem}
            onPress={() => {
              setActionSheetVisible(false);
              if (action.label === t('actions.uploadDoc')) {
                showSnack(t('actions.uploadHint'));
              } else {
                showSnack(`${action.label} — ${t('actions.savedLocally')}`);
              }
            }}
          >
            <View style={[styles.actionIcon, { backgroundColor: action.color + '15' }]}>
              <MaterialCommunityIcons name={action.icon} size={22} color={action.color} />
            </View>
            <Text style={[styles.actionLabel, { color: colors.text.primary }]}>{action.label}</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.text.disabled} />
          </TouchableOpacity>
        ))}

        <Button
          mode="outlined"
          onPress={() => setActionSheetVisible(false)}
          style={[styles.cancelButton, { borderColor: colors.border.default }]}
          textColor={colors.text.secondary}
        >
          {t('common.cancel')}
        </Button>
      </Modal>
    </Portal>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {renderProfileHeader()}
        {renderTabBar()}

        {activeTab === 'members' && renderMembersTab()}
        {activeTab === 'health' && renderHealthTab()}
        {activeTab === 'documents' && renderDocumentsTab()}
        {activeTab === 'activity' && renderActivityTab()}
      </ScrollView>

      {activeTab !== 'activity' && (
        <FAB
          icon={activeTab === 'documents' ? 'camera-plus' : 'plus'}
          label={
            activeTab === 'health' ? t('home.recordHealthData') :
            activeTab === 'documents' ? t('actions.uploadDoc') :
            t('actions.addUpdate')
          }
          style={[styles.fab, { backgroundColor: colors.accent.primary }]}
          color={colors.text.inverse}
          onPress={() => {
            if (activeTab === 'health') {
              // Navigate to RecordHealthData with first member pre-selected
              const firstMember = members?.[0];
              if (firstMember) {
                navigation.navigate('RecordHealthData', { beneficiaryId: firstMember.id });
              } else {
                navigation.navigate('RecordHealthData');
              }
            } else if (activeTab === 'documents') {
              // Open image picker for document upload
              (async () => {
                try {
                  const result = await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsEditing: false,
                    quality: 0.8,
                  });
                  if (!result.canceled && result.assets?.length > 0) {
                    const asset = result.assets[0];
                    await database.write(async () => {
                      await database.get('documents').create(doc => {
                        doc._raw.family_id = family?.id;
                        doc.docType = 'Photo';
                        doc.localUri = asset.uri;
                        doc.fileName = asset.fileName || `doc_${Date.now()}.jpg`;
                        doc.fileSize = asset.fileSize || 0;
                        doc.isUploaded = false;
                        doc.isSynced = false;
                        doc.isDeleted = false;
                      });
                    });
                    showSnack(t('health.docUploaded') || 'Document saved!');
                  }
                } catch (err) {
                  showSnack(t('common.error') || 'Failed to save document');
                }
              })();
            } else {
              setActionSheetVisible(true);
            }
          }}
        />
      )}

      {renderActionSheet()}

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

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 100 },
  profileCard: { margin: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  profileHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  avatarLarge: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  avatarText: { fontSize: 20, fontWeight: '700' },
  profileInfo: { flex: 1 },
  profileName: { ...typography.h2, fontSize: 18, marginBottom: 4 },
  profileDetail: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  profileDetailText: { ...typography.bodySmall, flex: 1 },
  editButton: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  idsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  idChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  idText: { fontSize: 11, fontWeight: '500' },
  profileStats: { flexDirection: 'row', borderRadius: borderRadius.md, padding: spacing.md },
  profileStat: { flex: 1, alignItems: 'center' },
  profileStatValue: { fontSize: 14, fontWeight: '700' },
  profileStatLabel: { ...typography.caption, fontSize: 9, textTransform: 'uppercase' },
  profileStatDivider: { width: 1, marginVertical: 2 },
  
  tabBar: { flexDirection: 'row', marginHorizontal: spacing.lg, borderRadius: borderRadius.lg, ...shadows.sm, overflow: 'hidden' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, gap: 2, position: 'relative' },
  tabActive: {},
  tabLabel: { fontSize: 11, fontWeight: '500' },
  tabLabelActive: { fontWeight: '700' },
  tabIndicator: { position: 'absolute', bottom: 0, alignSelf: 'center', width: '70%', height: 3, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  
  tabSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  tabSectionTitle: { ...typography.label },
  tabSectionCount: { ...typography.caption },

  viewProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  viewProfileText: {
    fontSize: 12,
    fontWeight: '600',
  },
  
  docContainer: { marginHorizontal: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.sm, borderWidth: 1 },
  docEmptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  docEmptyTitle: { ...typography.h3, marginTop: spacing.lg, marginBottom: spacing.sm },
  docEmptySubtitle: { ...typography.bodySmall, textAlign: 'center' },
  docProgress: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  docProgressBar: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  docProgressFill: { height: '100%', borderRadius: 3 },
  docProgressText: { ...typography.caption, fontWeight: '600', width: 30 },
  docGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, borderRadius: borderRadius.xl },
  
  actionSheet: { marginHorizontal: spacing.xl, borderRadius: borderRadius.lg, padding: spacing.lg, maxHeight: '70%' },
  actionSheetTitle: { ...typography.h3, textAlign: 'center', marginBottom: spacing.md },
  actionSheetDivider: { height: 1, marginBottom: spacing.md },
  actionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, minHeight: 52 },
  actionIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  actionLabel: { ...typography.body, fontWeight: '500', flex: 1 },
  cancelButton: { marginTop: spacing.md },
  
  snackbar: { marginBottom: 80 },

  healthMemberRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    borderRadius: borderRadius.md,
    padding: spacing.md, marginBottom: spacing.sm,
    borderWidth: 1,
  },
  healthMemberName: { fontSize: 14, fontWeight: '700' },
  healthMemberValues: { ...typography.caption, marginTop: 2 },
});

export default withObservables(['route'], ({ route }) => ({
  family: CommunitiesDataManager.observeFamily(route.params.familyId),
  members: database.get('beneficiaries').query(Q.where('family_id', route.params.familyId), Q.where('is_deleted', false)).observe(),
  documents: database.get('documents').query(Q.where('family_id', route.params.familyId), Q.where('is_deleted', false)).observe(),
  healthRecords: database.get('health_records').query(
    Q.on('beneficiaries', 'family_id', route.params.familyId),
    Q.where('is_deleted', false)
  ).observe(),
}))(FamilyProfileScreen);
