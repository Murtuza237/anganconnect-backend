import React, { useState, useMemo } from 'react';
import { View, FlatList, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Text, Searchbar, Chip, Button, Snackbar, ActivityIndicator, IconButton } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useNavigation } from '@react-navigation/native';
import { database } from '../database';
import useAuthStore from '../store/authStore';
import HealthRecordService from '../services/HealthRecordService';
import EmptyState from '../components/EmptyState';
import InitialsAvatar from '../components/InitialsAvatar';
import StatusBadge from '../components/StatusBadge';
import { useTheme } from '../theme/ThemeContext';
import { formatAge, formatMeasurement } from '../utils/formatMeasurement';
import { spacing, borderRadius, typography, shadows } from '../theme/theme';

const getFilters = (t) => [
  { key: 'all', label: t('communities.all') },
  { key: 'sam', label: 'SAM' },
  { key: 'mam', label: 'MAM' },
];

const BulkMeasurementItem = ({ member, latestHr, onSave }) => {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [weight, setWeight] = useState(latestHr?.weight ? String(latestHr.weight) : '');
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

  const handleSave = async () => {
    if (!weight) return;
    setLoading(true);
    try {
      await HealthRecordService.saveMeasurement({
        beneficiaryId: member.id,
        weight,
        ageInMonths: member.ageInMonths,
        gender: member.gender,
      });
      onSave(member.name);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'SAM') return colors.status.sam.fg;
    if (status === 'MAM') return colors.status.mam.fg;
    return colors.status.normal.fg;
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.bg.card, borderColor: colors.border.default }]}>
      <View style={styles.cardHeader}>
        <InitialsAvatar name={member.name} size={40} />
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { color: colors.text.primary }]}>{member.name}</Text>
          <Text style={[styles.userDetail, { color: colors.text.secondary }]}>
            {formatAge(member.dob)} · {member.gender === 'M' ? t('health.boy') : t('health.girl')}
          </Text>
        </View>
        <IconButton 
          icon="pencil-outline" 
          size={20} 
          iconColor={colors.text.secondary}
          onPress={() => navigation.navigate('RecordHealthData', { beneficiaryId: member.id })}
          style={styles.editIcon}
        />
        <StatusBadge status={latestHr?.nutritionStatus?.toLowerCase() || 'normal'} />
      </View>
      
      <View style={styles.inputRow}>
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: colors.text.secondary }]}>{t('health.weightKg')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.bg.elevated, borderColor: colors.border.default, color: colors.text.primary }]}
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
            placeholder="e.g. 12.5"
            placeholderTextColor={colors.text.disabled}
          />
        </View>
        <Button 
          mode="outlined" 
          onPress={() => navigation.navigate('GrowthChart', { beneficiaryId: member.id })}
          style={[styles.chartBtn, { borderColor: colors.border.default }]}
          textColor={colors.accent.primary}
        >
          {t('health.charts')}
        </Button>
        <Button 
          mode="contained" 
          onPress={handleSave} 
          loading={loading}
          disabled={!weight || String(weight) === String(latestHr?.weight)}
          style={styles.saveBtn}
          buttonColor={colors.accent.primary}
          textColor={colors.text.inverse}
        >
          {t('health.save')}
        </Button>
      </View>
    </View>
  );
};

const HealthTrackerInner = ({ beneficiaries, healthRecords }) => {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const FILTERS = getFilters(t);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [snackMessage, setSnackMessage] = useState('');

  // Map latest health record for each beneficiary
  const memberData = useMemo(() => {
    return beneficiaries.map(b => {
      const records = healthRecords.filter(hr => hr.beneficiaryId === b.id)
        .sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt));
      return { member: b, latestHr: records[0] };
    });
  }, [beneficiaries, healthRecords]);

  const filteredData = useMemo(() => {
    let result = memberData;
    
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(item => item.member.name.toLowerCase().includes(q));
    }
    
    if (activeFilter === 'sam') {
      result = result.filter(item => item.latestHr?.nutritionStatus === 'SAM');
    } else if (activeFilter === 'mam') {
      result = result.filter(item => item.latestHr?.nutritionStatus === 'MAM');
    }
    
    return result;
  }, [memberData, searchQuery, activeFilter]);

  return (
    <KeyboardAvoidingView style={[styles.container, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text.primary }]}>{t('health.records')}</Text>
            <Text style={[styles.headerSubtitle, { color: colors.text.secondary }]}>{t('health.bulkSubtitle', { count: beneficiaries.length })}</Text>
          </View>
          <Button 
            mode="contained" 
            icon="plus" 
            onPress={() => navigation.navigate('RecordHealthData')}
            style={styles.headerRecordBtn}
            labelStyle={{ fontSize: 13 }}
            buttonColor={colors.accent.primary}
            textColor={colors.text.inverse}
          >
            Record New
          </Button>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder={t('health.searchChild')}
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={[styles.searchBar, { backgroundColor: colors.bg.card, borderColor: colors.border.default }]}
          inputStyle={[styles.searchInput, { color: colors.text.primary }]}
          placeholderTextColor={colors.text.secondary}
          iconColor={colors.text.secondary}
          elevation={0}
        />
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item.key}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <Chip
              mode={activeFilter === item.key ? 'flat' : 'outlined'}
              selected={activeFilter === item.key}
              onPress={() => setActiveFilter(item.key)}
              style={[styles.filterChip, { backgroundColor: colors.bg.card, borderColor: colors.border.default }, activeFilter === item.key && { backgroundColor: colors.accent.muted, borderColor: colors.accent.primary }]}
              textStyle={[styles.filterChipText, { color: colors.text.secondary }, activeFilter === item.key && { color: colors.accent.primary, fontWeight: '700' }]}
            >
              {item.label}
            </Chip>
          )}
        />
      </View>

      <FlatList
        data={filteredData}
        keyExtractor={item => item.member.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={8}
        renderItem={({ item }) => (
          <BulkMeasurementItem 
            member={item.member} 
            latestHr={item.latestHr} 
            onSave={(name) => setSnackMessage(t('health.savedSuccess', { name }))} 
          />
        )}
        ListEmptyComponent={() => (
          <EmptyState
            icon="clipboard-text-outline"
            title={t('health.noMatchingChildren')}
          />
        )}
      />

      <Snackbar
        visible={!!snackMessage}
        onDismiss={() => setSnackMessage('')}
        duration={2000}
        style={[styles.snackbar, { backgroundColor: colors.bg.card }]}
      >
        <Text style={{ color: colors.text.primary }}>{snackMessage}</Text>
      </Snackbar>
    </KeyboardAvoidingView>
  );
};

// Eager load beneficiaries & health_records for the active AWC
const EnhancedHealthTracker = withObservables(['awcCode'], ({ awcCode }) => ({
  beneficiaries: database.get('beneficiaries').query(
    Q.where('awc_code', awcCode),
    Q.where('category', Q.like('%child%')), // Filter for children
    Q.where('is_deleted', false)
  ).observe(),
  healthRecords: database.get('health_records').query(
    Q.on('beneficiaries', Q.where('awc_code', awcCode)),
    Q.where('is_deleted', false)
  ).observe(),
}))(HealthTrackerInner);

export default function HealthTrackerScreen() {
  const user = useAuthStore((state) => state.user);
  return <EnhancedHealthTracker awcCode={user?.awcCode || 'AWC-001'} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: spacing.lg, paddingBottom: 0 },
  headerTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { ...typography.h2 },
  headerSubtitle: { ...typography.bodySmall, marginTop: 4 },
  headerRecordBtn: { borderRadius: borderRadius.md },
  editIcon: { margin: 0, marginRight: -8 },
  searchContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  searchBar: { borderRadius: borderRadius.md, borderWidth: 1, height: 44 },
  searchInput: { fontSize: 14, minHeight: 44 },
  filterContainer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  filterChip: { marginRight: spacing.sm, borderRadius: borderRadius.full },
  filterChipText: { fontSize: 13 },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.sm, borderWidth: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  avatar: { marginRight: spacing.sm },
  avatarText: { fontSize: 14, fontWeight: '700' },
  userInfo: { flex: 1 },
  userName: { ...typography.h3, fontSize: 15 },
  userDetail: { ...typography.caption },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: borderRadius.full, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  inputGroup: { flex: 1 },
  inputLabel: { ...typography.caption, marginBottom: 4 },
  textInput: { height: 44, borderWidth: 1, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, fontSize: 16 },
  saveBtn: { borderRadius: borderRadius.md, height: 44, justifyContent: 'center' },
  chartBtn: { borderRadius: borderRadius.md, height: 44, justifyContent: 'center' },
  snackbar: { marginBottom: 80 },
});
