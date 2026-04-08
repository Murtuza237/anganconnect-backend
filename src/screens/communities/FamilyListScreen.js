import React, { useState, useEffect } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text, Searchbar, Chip, FAB, Snackbar, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import FamilyCard from '../../components/FamilyCard';
import CommunitiesDataManager from '../../services/CommunitiesDataManager';
import useAuthStore from '../../store/authStore';
import useWorkerType from '../../hooks/useWorkerType';
import { colors, spacing, borderRadius, typography, shadows } from '../../theme/theme';

const getFilters = (t) => [
  { key: 'all', label: t('communities.all'), icon: 'account-group' },
  { key: 'children', label: t('communities.children'), icon: 'baby-face-outline' },
  { key: 'pregnant', label: t('communities.pregnant'), icon: 'human-pregnant' },
  { key: 'lactating', label: t('communities.lactating'), icon: 'mother-nurse' },
  { key: 'malnutrition', label: t('communities.alerts'), icon: 'alert' },
];

const FamilyListInner = ({ families, villageName, searchQuery, activeFilter, onSearchChange, onFilterChange, navigation }) => {
  const { t } = useTranslation();
  const [snackVisible, setSnackVisible] = useState(false);
  const FILTERS = getFilters(t);

  // Still applying secondary filters locally since they require related tables not yet eager loaded
  const filteredFamilies = React.useMemo(() => {
    let result = families;
    switch (activeFilter) {
      case 'children':
        result = result.filter((f) => f.memberCount > 0); 
        break;
      case 'pregnant':
        // Wait, for now these are still purely visually mocked if relation isn't here
        break;
      case 'lactating':
        break;
      case 'malnutrition':
        break;
    }
    return result;
  }, [families, activeFilter]);

  const activeBeneficiaries = families.reduce((sum, f) => sum + (f.memberCount || 0), 0);

  const renderHeader = () => (
    <View>
      <View style={styles.villageInfo}>
        <View style={styles.villageInfoRow}>
          <MaterialCommunityIcons name="home-group" size={20} color={colors.primary} />
          <Text style={styles.villageName}>{villageName}</Text>
        </View>
        <View style={styles.villageStats}>
          <View style={styles.villageStat}>
            <Text style={styles.villageStatValue}>{families.length}</Text>
            <Text style={styles.villageStatLabel}>{t('communities.families')}</Text>
          </View>
          <View style={styles.villageStatDivider} />
          <View style={styles.villageStat}>
            <Text style={styles.villageStatValue}>{activeBeneficiaries}</Text>
            <Text style={styles.villageStatLabel}>{t('communities.beneficiaries')}</Text>
          </View>
          <View style={styles.villageStatDivider} />
          <View style={styles.villageStat}>
            <Text style={styles.villageStatValue}>0</Text>
            <Text style={styles.villageStatLabel}>{t('communities.pending')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder={t('communities.searchPlaceholder')}
          onChangeText={onSearchChange}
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
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <Chip
              mode={activeFilter === item.key ? 'flat' : 'outlined'}
              selected={activeFilter === item.key}
              onPress={() => onFilterChange(item.key)}
              style={[
                styles.filterChip,
                activeFilter === item.key && styles.filterChipActive,
              ]}
              textStyle={[
                styles.filterChipText,
                activeFilter === item.key && styles.filterChipTextActive,
              ]}
              icon={() => (
                <MaterialCommunityIcons
                  name={item.icon}
                  size={16}
                  color={activeFilter === item.key ? colors.textOnPrimary : colors.textSecondary}
                />
              )}
            >
              {item.label}
            </Chip>
          )}
        />
      </View>

      <View style={styles.resultsHeader}>
        <Text style={styles.resultsText}>
          {filteredFamilies.length} {filteredFamilies.length === 1 ? t('communities.familyFound') : t('communities.familiesFound')}
        </Text>
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <MaterialCommunityIcons name="account-search" size={64} color={colors.disabled} style={{ marginBottom: spacing.md }} />
      <Text style={styles.emptyTitle}>{t('common.noData')}</Text>
      <Text style={styles.emptySubtitle}>
        {t('communities.tryAdjusting')}
      </Text>
      <Button 
        mode="contained" 
        icon="plus" 
        onPress={() => setSnackVisible(true)}
        style={{ marginTop: spacing.xl, borderRadius: borderRadius.md }}
      >
        {t('communities.addFamily')}
      </Button>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredFamilies}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <FamilyCard
            family={item}
            onPress={() => navigation.navigate('FamilyProfile', {
              familyId: item.id,
              familyName: item.headName,
            })}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <FAB
        icon="plus"
        label={t('communities.addFamily')}
        style={styles.fab}
        color={colors.textOnPrimary}
        onPress={() => setSnackVisible(true)}
      />

      <Snackbar
        visible={snackVisible}
        onDismiss={() => setSnackVisible(false)}
        duration={2000}
        style={styles.snackbar}
      >
        {t('communities.addFamily')} — coming in next update!
      </Snackbar>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingBottom: 100 },
  villageInfo: {
    backgroundColor: colors.surface, marginHorizontal: spacing.lg,
    marginTop: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg,
    ...shadows.sm,
  },
  villageInfoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  villageName: { ...typography.h3 },
  villageStats: {
    flexDirection: 'row', backgroundColor: colors.background,
    borderRadius: borderRadius.md, padding: spacing.md,
  },
  villageStat: { flex: 1, alignItems: 'center' },
  villageStatValue: { fontSize: 18, fontWeight: '800', color: colors.primary },
  villageStatLabel: { ...typography.caption, fontSize: 10, textTransform: 'uppercase' },
  villageStatDivider: { width: 1, backgroundColor: colors.divider, marginVertical: 2 },
  searchContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  searchBar: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md,
    borderWidth: 1, borderColor: colors.divider, height: 44,
  },
  searchInput: { fontSize: 13, minHeight: 44 },
  filterContainer: { paddingBottom: spacing.sm },
  filterList: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  filterChip: { backgroundColor: colors.surface, borderColor: colors.border, height: 34 },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { fontSize: 12, color: colors.textSecondary },
  filterChipTextActive: { color: colors.textOnPrimary },
  resultsHeader: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  resultsText: { ...typography.caption, fontSize: 12 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: spacing.xxl },
  emptyTitle: { ...typography.h3, marginTop: spacing.lg, color: colors.textSecondary },
  emptySubtitle: { ...typography.bodySmall, textAlign: 'center', marginTop: spacing.sm },
  fab: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, backgroundColor: colors.primary, borderRadius: borderRadius.xl },
  snackbar: { backgroundColor: colors.textPrimary, marginBottom: 80 },
});

// We inject navigation into FamilyListInner

const EnhancedFamilyList = withObservables(['villageName', 'awcCode', 'debouncedSearch', 'isUrban'], ({ villageName, awcCode, debouncedSearch, isUrban }) => ({
  families: CommunitiesDataManager.observeFamiliesWithFilters(villageName, awcCode, debouncedSearch, isUrban),
}))(FamilyListInner);

export default function FamilyListScreenWrapper({ route, navigation }) {
  const { villageName } = route.params || {};
  const { awcCode, isUrban, labels } = useWorkerType();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  return (
    <EnhancedFamilyList
      villageName={villageName || labels.location}
      awcCode={awcCode}
      isUrban={isUrban}
      debouncedSearch={debouncedSearch}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      activeFilter={activeFilter}
      onFilterChange={setActiveFilter}
      navigation={navigation}
    />
  );
}
