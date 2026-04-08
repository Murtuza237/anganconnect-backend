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
import { colors, spacing, borderRadius, shadows, typography } from '../../theme/theme';

const getExpectedDocs = (t) => [
  { type: 'Aadhaar Card', label: t('documents.aadhaar'), icon: 'card-account-details' },
  { type: 'Samagra ID', label: t('documents.samagra'), icon: 'identifier' },
  { type: 'Bank Passbook', label: t('documents.bank'), icon: 'bank' },
  { type: 'Birth Certificate', label: t('documents.birth'), icon: 'certificate' },
  { type: 'Vaccination Card', label: t('documents.vaccination'), icon: 'needle' },
];

const FamilyProfileScreen = ({ family, members, documents, healthRecords, route, navigation }) => {
  const { t } = useTranslation();
  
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
      message: `${t(`documents.${d.docType.split(' ')[0].toLowerCase()}`)} ${t('health.docUploaded')}`,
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
    return date.toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const maskMobile = (mobile) => {
    if (!mobile) return '';
    return mobile.substring(0, 3) + '****' + mobile.substring(7);
  };

  const uploadedDocs = documents.filter((d) => d.isUploaded).length;
  const totalDocs = EXPECTED_DOCS.length; // Use the fixed number of expected docs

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
    <View style={styles.profileCard}>
      <View style={styles.profileHeader}>
        <View style={styles.avatarLarge}>
          <Text style={styles.avatarText}>
            {family?.headName?.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{family?.headName}</Text>
          <View style={styles.profileDetail}>
            <MaterialCommunityIcons name="map-marker" size={14} color={colors.textSecondary} />
            <Text style={styles.profileDetailText} numberOfLines={1}>
              {family?.address || 'No Address'}
            </Text>
          </View>
          <View style={styles.profileDetail}>
            <MaterialCommunityIcons name="phone" size={14} color={colors.textSecondary} />
            <Text style={styles.profileDetailText}>{maskMobile(family?.mobile) || t('common.noMobile') || 'No Mobile'}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.editButton} onPress={() => showSnack(t('common.editHint') || 'Edit coming soon!')}>
          <MaterialCommunityIcons name="pencil" size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.idsRow}>
        <View style={styles.idChip}>
          <MaterialCommunityIcons name="card-account-details" size={12} color={colors.info} />
          <Text style={styles.idText}>Family ID: {family?.id?.substring(0,6) || ''}</Text> 
        </View>
        <View style={styles.idChip}>
          <MaterialCommunityIcons name="identifier" size={12} color="#7C4DFF" />
          <Text style={styles.idText}>{family?.rationCard || 'No Ration'}</Text>
        </View>
      </View>

      <View style={styles.profileStats}>
        <View style={styles.profileStat}>
          <Text style={styles.profileStatValue}>{family?.memberCount || members.length}</Text>
          <Text style={styles.profileStatLabel}>{t('profile.members')}</Text>
        </View>
        <View style={styles.profileStatDivider} />
        <View style={styles.profileStat}>
          <Text style={styles.profileStatValue}>{uploadedDocs}/{totalDocs}</Text>
          <Text style={styles.profileStatLabel}>{t('profile.documents')}</Text>
        </View>
        <View style={styles.profileStatDivider} />
        <View style={styles.profileStat}>
          <Text style={styles.profileStatValue}>{formatDate(family?.updatedAt)}</Text>
          <Text style={styles.profileStatLabel}>{t('profile.lastUpdate')}</Text>
        </View>
      </View>
    </View>
  );

  const renderTabBar = () => (
    <View style={styles.tabBar}>
      {TABS.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          style={[styles.tab, activeTab === tab.key && styles.tabActive]}
          onPress={() => setActiveTab(tab.key)}
        >
          <MaterialCommunityIcons
            name={tab.icon}
            size={18}
            color={activeTab === tab.key ? colors.primary : colors.textSecondary}
          />
          <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
            {tab.label}
          </Text>
          {activeTab === tab.key && <View style={styles.tabIndicator} />}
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
          
        return (
          <MemberListItem
            key={member.id}
            member={{
              ...member._raw,
              nutritionStatus: latestHr?.nutritionStatus,
              weight: latestHr?.weight,
              height: latestHr?.height,
              muac: latestHr?.muac,
              ancVisits: 0 // Mocked for now until part C
            }}
            expanded={expandedMember === member.id}
            onPress={() =>
              setExpandedMember(expandedMember === member.id ? null : member.id)
            }
          />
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

      <View style={styles.docContainer}>
        <View style={styles.docProgress}>
          <View style={styles.docProgressBar}>
            <View style={[styles.docProgressFill, { width: `${(uploadedDocs / totalDocs) * 100}%` }]} />
          </View>
          <Text style={styles.docProgressText}>{Math.round((uploadedDocs / totalDocs) * 100)}%</Text>
        </View>
        <View style={styles.docGrid}>
          {fullDocumentsList.map((doc) => (
            <DocumentThumbnail
              key={doc.id || doc.type}
              document={doc}
              onPress={async () => {
                if (doc.isUploaded) {
                  showSnack(`${t('documents.viewing')} ${doc.label}...`);
                } else {
                  showSnack(`${t('documents.connecting')} ${doc.label}...`);
                  const beneficiaryId = members[0]?.id || family?.id; // default to head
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
        <Text style={styles.tabSectionCount}>{healthRecords.length} {t('health.records').split(' ')[0].toLowerCase()}</Text>
      </View>
      {healthRecords.length < 2 ? (
        <View style={styles.docEmptyState}>
          <MaterialCommunityIcons name="chart-line" size={48} color={colors.disabled} />
          <Text style={styles.docEmptyTitle}>{t('health.notEnoughData')}</Text>
          <Text style={styles.docEmptySubtitle}>{t('health.trendDesc')}</Text>
        </View>
      ) : (
        <View style={styles.docEmptyState}>
          <MaterialCommunityIcons name="chart-bar" size={48} color={colors.primary} />
          <Text style={styles.docEmptyTitle}>{t('health.growthCharts')}</Text>
          <Text style={styles.docEmptySubtitle}>{t('health.chartsDesc')}</Text>
        </View>
      )}
    </View>
  );

  const renderActivityTab = () => (
    <View>
      <View style={styles.tabSectionHeader}>
        <Text style={styles.tabSectionTitle}>{t('profile.activityTimeline')}</Text>
        <Text style={styles.tabSectionCount}>{activities.length} {t('profile.events')}</Text>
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
        <Text style={styles.actionSheetTitle}>{t('actions.addUpdate')}</Text>
        <View style={styles.actionSheetDivider} />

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
            <Text style={styles.actionLabel}>{action.label}</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.disabled} />
          </TouchableOpacity>
        ))}

        <Button
          mode="outlined"
          onPress={() => setActionSheetVisible(false)}
          style={styles.cancelButton}
        >
          {t('common.cancel')}
        </Button>
      </Modal>
    </Portal>
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {renderProfileHeader()}
        {renderTabBar()}

        {activeTab === 'members' && renderMembersTab()}
        {activeTab === 'health' && renderHealthTab()}
        {activeTab === 'documents' && renderDocumentsTab()}
        {activeTab === 'activity' && renderActivityTab()}
      </ScrollView>

      <FAB
        icon="plus"
        label={t('actions.addUpdate')}
        style={styles.fab}
        color={colors.textOnPrimary}
        onPress={() => setActionSheetVisible(true)}
      />

      {renderActionSheet()}

      <Snackbar
        visible={snackVisible}
        onDismiss={() => setSnackVisible(false)}
        duration={2000}
        style={styles.snackbar}
      >
        {snackMessage}
      </Snackbar>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 100 },
  profileCard: { backgroundColor: colors.surface, margin: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  profileHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  avatarLarge: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  avatarText: { fontSize: 20, fontWeight: '700', color: colors.primaryDark },
  profileInfo: { flex: 1 },
  profileName: { ...typography.h2, fontSize: 18, marginBottom: 4 },
  profileDetail: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 },
  profileDetailText: { ...typography.bodySmall, flex: 1 },
  editButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primarySurface, justifyContent: 'center', alignItems: 'center' },
  idsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  idChip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.background, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  idText: { fontSize: 11, fontWeight: '500', color: colors.textSecondary },
  profileStats: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: borderRadius.md, padding: spacing.md },
  profileStat: { flex: 1, alignItems: 'center' },
  profileStatValue: { fontSize: 14, fontWeight: '700', color: colors.primary },
  profileStatLabel: { ...typography.caption, fontSize: 9, textTransform: 'uppercase' },
  profileStatDivider: { width: 1, backgroundColor: colors.divider, marginVertical: 2 },
  
  tabBar: { flexDirection: 'row', backgroundColor: colors.surface, marginHorizontal: spacing.lg, borderRadius: borderRadius.lg, ...shadows.sm, overflow: 'hidden' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, gap: 2, position: 'relative' },
  tabActive: {},
  tabLabel: { fontSize: 11, fontWeight: '500', color: colors.textSecondary },
  tabLabelActive: { color: colors.primary, fontWeight: '700' },
  tabIndicator: { position: 'absolute', bottom: 0, alignSelf: 'center', width: '70%', height: 3, backgroundColor: colors.primary, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  
  tabSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  tabSectionTitle: { ...typography.label },
  tabSectionCount: { ...typography.caption },
  
  docContainer: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.sm, borderWidth: 1, borderColor: colors.divider },
  docEmptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  docEmptyTitle: { ...typography.h3, color: colors.textSecondary, marginTop: spacing.lg, marginBottom: spacing.sm },
  docEmptySubtitle: { ...typography.bodySmall, textAlign: 'center' },
  docProgress: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  docProgressBar: { flex: 1, height: 6, backgroundColor: colors.divider, borderRadius: 3, overflow: 'hidden' },
  docProgressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  docProgressText: { ...typography.caption, fontWeight: '600', color: colors.primary, width: 30 },
  docGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs },
  
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, backgroundColor: colors.secondary, borderRadius: borderRadius.xl },
  
  actionSheet: { backgroundColor: colors.surface, marginHorizontal: spacing.xl, borderRadius: borderRadius.lg, padding: spacing.lg, maxHeight: '70%' },
  actionSheetTitle: { ...typography.h3, textAlign: 'center', marginBottom: spacing.md },
  actionSheetDivider: { height: 1, backgroundColor: colors.divider, marginBottom: spacing.md },
  actionItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md, minHeight: 52 },
  actionIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  actionLabel: { ...typography.body, fontWeight: '500', flex: 1 },
  cancelButton: { marginTop: spacing.md, borderColor: colors.border },
  
  snackbar: { backgroundColor: colors.textPrimary, marginBottom: 80 },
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
