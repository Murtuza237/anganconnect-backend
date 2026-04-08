import React, { useState, useMemo } from 'react';
import { View, FlatList, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { Text, Searchbar, Chip, Button, Snackbar, ActivityIndicator } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { useNavigation } from '@react-navigation/native';
import { database } from '../database';
import useAuthStore from '../store/authStore';
import HealthRecordService from '../services/HealthRecordService';
import { colors, spacing, borderRadius, typography, shadows } from '../theme/theme';

const getFilters = (t) => [
  { key: 'all', label: t('communities.all') },
  { key: 'sam', label: 'SAM' },
  { key: 'mam', label: 'MAM' },
];

const BulkMeasurementItem = ({ member, latestHr, onSave }) => {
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
    if (status === 'SAM') return colors.error;
    if (status === 'MAM') return colors.warning;
    return colors.success;
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{member.name.substring(0, 2).toUpperCase()}</Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{member.name}</Text>
          <Text style={styles.userDetail}>
            {member.ageInMonths} {t('communities.months') || 'months'} · {member.gender === 'M' ? t('health.boy') : t('health.girl')}
          </Text>
        </View>
        <View style={styles.statusBadge}>
          <MaterialCommunityIcons 
            name="circle" 
            size={10} 
            color={getStatusColor(latestHr?.nutritionStatus || 'Normal')} 
            style={{ marginRight: 4 }}
          />
          <Text style={styles.statusText}>{latestHr?.nutritionStatus || t('health.unmeasured')}</Text>
        </View>
      </View>
      
      <View style={styles.inputRow}>
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>{t('health.weightKg')}</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="decimal-pad"
            value={weight}
            onChangeText={setWeight}
            placeholder="e.g. 12.5"
          />
        </View>
        <Button 
          mode="outlined" 
          onPress={() => navigation.navigate('GrowthChart', { beneficiaryId: member.id })}
          style={styles.chartBtn}
        >
          {t('health.charts')}
        </Button>
        <Button 
          mode="contained" 
          onPress={handleSave} 
          loading={loading}
          disabled={!weight || String(weight) === String(latestHr?.weight)}
          style={styles.saveBtn}
        >
          {t('health.save')}
        </Button>
      </View>
    </View>
  );
};

const HealthTrackerInner = ({ beneficiaries, healthRecords }) => {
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
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('health.bulkTitle')}</Text>
        <Text style={styles.headerSubtitle}>{t('health.bulkSubtitle', { count: beneficiaries.length })}</Text>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder={t('health.searchChild')}
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor={colors.textSecondary}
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
              style={[styles.filterChip, activeFilter === item.key && { backgroundColor: colors.primarySurface }]}
              textStyle={[styles.filterChipText, activeFilter === item.key && { color: colors.primary, fontWeight: '700' }]}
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
        renderItem={({ item }) => (
          <BulkMeasurementItem 
            member={item.member} 
            latestHr={item.latestHr} 
            onSave={(name) => setSnackMessage(t('health.savedSuccess', { name }))} 
          />
        )}
        ListEmptyComponent={() => (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={48} color={colors.disabled} />
            <Text style={styles.emptyTitle}>{t('health.noMatchingChildren')}</Text>
          </View>
        )}
      />

      <Snackbar
        visible={!!snackMessage}
        onDismiss={() => setSnackMessage('')}
        duration={2000}
        style={styles.snackbar}
      >
        {snackMessage}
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
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, paddingBottom: 0 },
  headerTitle: { ...typography.h2, color: colors.textPrimary },
  headerSubtitle: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 4 },
  searchContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  searchBar: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.divider, height: 44 },
  searchInput: { fontSize: 14, minHeight: 44 },
  filterContainer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  filterChip: { marginRight: spacing.sm, borderRadius: borderRadius.full, backgroundColor: colors.surface, borderColor: colors.divider },
  filterChipText: { fontSize: 13, color: colors.textSecondary },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: spacing.md, ...shadows.sm, borderWidth: 1, borderColor: colors.divider },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center', marginRight: spacing.sm },
  avatarText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  userInfo: { flex: 1 },
  userName: { ...typography.h3, fontSize: 15 },
  userDetail: { ...typography.caption, color: colors.textSecondary },
  statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, paddingHorizontal: 8, paddingVertical: 4, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.divider },
  statusText: { fontSize: 10, fontWeight: '600', color: colors.textSecondary },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  inputGroup: { flex: 1 },
  inputLabel: { ...typography.caption, marginBottom: 4 },
  textInput: { height: 44, borderWidth: 1, borderColor: colors.divider, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, backgroundColor: colors.background, fontSize: 16 },
  saveBtn: { borderRadius: borderRadius.md, height: 44, justifyContent: 'center' },
  chartBtn: { borderRadius: borderRadius.md, height: 44, justifyContent: 'center', borderColor: colors.border },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl },
  emptyTitle: { ...typography.h3, color: colors.textSecondary, marginTop: spacing.md },
  snackbar: { backgroundColor: colors.textPrimary, marginBottom: 80 },
});
