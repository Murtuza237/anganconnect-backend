import React, { useState, useMemo } from 'react';
import { View, FlatList, StyleSheet, StatusBar } from 'react-native';
import { Text, Searchbar } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import TehsilCard from '../../components/TehsilCard';
import SyncStatusBar from '../../components/SyncStatusBar';
import useAuthStore from '../../store/authStore';
import useSyncStore from '../../store/syncStore';
import CommunitiesDataManager from '../../services/CommunitiesDataManager';
import { colors, spacing, borderRadius, typography, shadows } from '../../theme/theme';

const TehsilListScreen = ({ tehsils, awcCode, navigation }) => {
  const user = useAuthStore((state) => state.user);
  const { t } = useTranslation();
  const { pendingCount, lastSyncTime } = useSyncStore();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTehsils = useMemo(() => {
    if (searchQuery.trim() === '') return tehsils;
    return tehsils.filter((t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.district.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [tehsils, searchQuery]);

  const renderHeader = () => (
    <View>
      {/* Sync Status */}
      <SyncStatusBar
        lastSync={lastSyncTime || new Date().toISOString()}
        pendingCount={pendingCount}
      />

      {/* Welcome Banner */}
      <View style={styles.banner}>
        <View style={styles.bannerContent}>
          <View style={styles.bannerIcon}>
            <MaterialCommunityIcons name="account-group" size={28} color={colors.primary} />
          </View>
          <View style={styles.bannerText}>
            <Text style={styles.bannerTitle}>{t('communities.title')}</Text>
            <Text style={styles.bannerSubtitle}>
              {user?.district || 'Ujjain'} {t('communities.beneficiaries').split(' ')[0]} District · {tehsils.length} {t('communities.tehsils')}
            </Text>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>
              {tehsils.reduce((sum, t) => sum + t.totalFamilies, 0)}
            </Text>
            <Text style={styles.quickStatLabel}>{t('communities.families')}</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>
              {tehsils.reduce((sum, t) => sum + t.totalBeneficiaries, 0)}
            </Text>
            <Text style={styles.quickStatLabel}>{t('communities.beneficiaries')}</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStatItem}>
            <Text style={styles.quickStatValue}>
              {tehsils.reduce((sum, t) => sum + t.villageCount, 0)}
            </Text>
            <Text style={styles.quickStatLabel}>{t('communities.villages')}</Text>
          </View>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder={`${t('common.search')} ${t('communities.tehsils').toLowerCase()}...`}
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor={colors.textSecondary}
          elevation={0}
        />
      </View>

      {/* Section header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('communities.allTehsils') || `All ${t('communities.tehsils')}`}</Text>
        <View style={styles.sectionCountBadge}>
          <Text style={styles.sectionCount}>{filteredTehsils.length}</Text>
        </View>
      </View>
    </View>
  );

  const renderSeparator = () => (
    <View style={styles.separator} />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.primaryDark} />

      <FlatList
        data={filteredTehsils}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TehsilCard
            tehsil={item}
            onPress={() => navigation.navigate('VillageList', {
              tehsilId: item.id,
              tehsilName: item.name,
            })}
          />
        )}
        ListHeaderComponent={renderHeader}
        ItemSeparatorComponent={renderSeparator}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { paddingBottom: spacing.xxl },
  banner: { backgroundColor: colors.surface, marginHorizontal: spacing.lg, marginTop: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg, ...shadows.md },
  bannerContent: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  bannerIcon: { width: 48, height: 48, borderRadius: borderRadius.md, backgroundColor: colors.primarySurface, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  bannerText: { flex: 1 },
  bannerTitle: { ...typography.h2, marginBottom: 2 },
  bannerSubtitle: { ...typography.bodySmall },
  quickStats: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: borderRadius.md, padding: spacing.md },
  quickStatItem: { flex: 1, alignItems: 'center' },
  quickStatValue: { fontSize: 20, fontWeight: '800', color: colors.primary },
  quickStatLabel: { ...typography.caption, fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.3 },
  quickStatDivider: { width: 1, backgroundColor: colors.divider, marginVertical: 2 },
  searchContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  searchBar: { backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.divider, height: 44 },
  searchInput: { fontSize: 14, minHeight: 44 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  sectionTitle: { ...typography.label },
  sectionCountBadge: { backgroundColor: colors.primarySurface, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full },
  sectionCount: { ...typography.caption, color: colors.primary, fontWeight: '600', fontSize: 11 },
  separator: { height: 1, backgroundColor: colors.divider, marginLeft: 84 },
});

const EnhancedTehsilListScreen = withObservables(['awcCode'], ({ awcCode }) => ({
  tehsils: CommunitiesDataManager.observeTehsils(awcCode),
}))(TehsilListScreen);

export default function TehsilListScreenWrapper(props) {
  const user = useAuthStore((state) => state.user);
  return <EnhancedTehsilListScreen {...props} awcCode={user?.awcCode || 'AWC-001'} />;
}
