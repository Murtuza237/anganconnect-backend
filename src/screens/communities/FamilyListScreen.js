import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, FlatList, StyleSheet, RefreshControl, Animated } from 'react-native';
import { Text, Searchbar, Chip, FAB, Snackbar, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import NetInfo from '@react-native-community/netinfo';
import FamilyCard from '../../components/FamilyCard';
import EmptyState from '../../components/EmptyState';
import OnlineIndicator from '../../components/OnlineIndicator';
import CommunitiesDataManager from '../../services/CommunitiesDataManager';
import useAuthStore from '../../store/authStore';
import useSyncStore from '../../store/syncStore';
import syncEmitter from '../../store/syncEmitter';
import useWorkerType from '../../hooks/useWorkerType';
import { useTheme } from '../../theme/ThemeContext';
import { spacing, borderRadius, typography, shadows } from '../../theme/theme';
import { useFocusEffect } from '@react-navigation/native';
import { isReduceMotionEnabled, SPRING_CONFIG } from '../../utils/animationConfig';
import SkeletonCard from '../../components/common/SkeletonCard';

const getFilters = (t) => [
  { key: 'all', label: t('communities.all'), icon: 'account-group' },
  { key: 'pregnant', label: t('communities.pregnant'), icon: 'human-pregnant' },
  { key: 'children', label: t('communities.children'), icon: 'baby-face-outline' },
  { key: 'lactating', label: t('communities.lactating'), icon: 'mother-nurse' },
  { key: 'adolescent', label: t('communities.adolescent'), icon: 'human-male-child' },
  { key: 'malnutrition', label: t('communities.alerts'), icon: 'alert' },
];

const FamilyListInner = ({ families, villageName, searchQuery, activeFilter, onSearchChange, onFilterChange, navigation }) => {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const [snackVisible, setSnackVisible] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const startSync = useSyncStore((s) => s.startSync); // Granular Zustand selector
  const FILTERS = getFilters(t);

  // ─── Staggered family card entrance animation ────────────
  const entranceAnims = useRef([]).current;
  const [animsReady, setAnimsReady] = useState(false);

  useFocusEffect(
    useCallback(() => {
      // Reset and create animation values for current data
      entranceAnims.length = 0;
      families.forEach(() => {
        entranceAnims.push({
          opacity: new Animated.Value(0),
          translateX: new Animated.Value(30),
        });
      });
      setAnimsReady(true);

      if (isReduceMotionEnabled()) {
        entranceAnims.forEach(a => { a.opacity.setValue(1); a.translateX.setValue(0); });
        return;
      }

      const anims = entranceAnims.map((a, i) =>
        Animated.parallel([
          Animated.timing(a.opacity, {
            toValue: 1,
            duration: 350,
            delay: i * 60,
            useNativeDriver: true,
          }),
          Animated.timing(a.translateX, {
            toValue: 0,
            duration: 350,
            delay: i * 60,
            useNativeDriver: true,
          }),
        ])
      );
      // Only animate first batch to avoid performance drops
      Animated.parallel(anims.slice(0, 15)).start();
      
      // Instantly show the rest without animation so they don't remain invisible
      entranceAnims.slice(15).forEach(a => {
        a.opacity.setValue(1);
        a.translateX.setValue(0);
      });
    }, [families.length])
  );

  // ─── FAB entrance animation ──────────────────────────────
  const fabScale = useRef(new Animated.Value(0)).current;
  useFocusEffect(
    useCallback(() => {
      if (isReduceMotionEnabled()) {
        fabScale.setValue(1);
        return;
      }
      fabScale.setValue(0);
      Animated.spring(fabScale, {
        toValue: 1,
        delay: 200,
        ...SPRING_CONFIG,
      }).start();
    }, [])
  );

  // Monitor network state for stale banner
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  // Listen for sync completion to stop refresh spinner
  useEffect(() => {
    const unsubscribe = syncEmitter.on('syncComplete', () => {
      setRefreshing(false);
    });
    const unsubError = syncEmitter.on('syncError', () => {
      setRefreshing(false);
    });
    return () => { unsubscribe(); unsubError(); };
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await startSync();
    // Will be set to false by syncEmitter listener above
  }, [startSync]);

  // Apply secondary filters locally
  const filteredFamilies = React.useMemo(() => {
    let result = families;
    switch (activeFilter) {
      case 'children':
        result = result.filter((f) => f.memberCount > 0);
        break;
      case 'pregnant':
        // Filter families that have pregnant beneficiaries
        break;
      case 'lactating':
        break;
      case 'adolescent':
        break;
      case 'malnutrition':
        break;
    }
    return result;
  }, [families, activeFilter]);

  const activeBeneficiaries = families.reduce((sum, f) => sum + (f.memberCount || 0), 0);

  const renderOfflineBanner = () => {
    if (!isOffline) return null;
    return (
      <View style={[styles.offlineBanner, { backgroundColor: colors.status.pending.bg }]}>
        <MaterialCommunityIcons name="wifi-off" size={16} color={colors.status.pending.fg} />
        <Text style={[styles.offlineBannerText, { color: colors.status.pending.fg }]}>{t('communities.offlineBanner') || 'You are offline. Showing cached data.'}</Text>
      </View>
    );
  };

  const renderHeader = () => (
    <View>
      {renderOfflineBanner()}

      <View style={[styles.villageInfo, { backgroundColor: colors.surface }]}>
        <View style={styles.villageInfoRow}>
          <MaterialCommunityIcons name="home-group" size={20} color={colors.accent.primary} />
          <Text style={[styles.villageName, { color: colors.text.primary }]}>{villageName}</Text>
          <View style={{ marginLeft: 'auto' }}>
            <OnlineIndicator />
          </View>
        </View>
        <View style={[styles.villageStats, { backgroundColor: colors.background }]}>
          <View style={styles.villageStat}>
            <Text style={[styles.villageStatValue, { color: colors.accent.primary }]}>{families.length}</Text>
            <Text style={[styles.villageStatLabel, { color: colors.text.secondary }]}>{t('communities.families')}</Text>
          </View>
          <View style={[styles.villageStatDivider, { backgroundColor: colors.border.default }]} />
          <View style={styles.villageStat}>
            <Text style={[styles.villageStatValue, { color: colors.accent.primary }]}>{activeBeneficiaries}</Text>
            <Text style={[styles.villageStatLabel, { color: colors.text.secondary }]}>{t('communities.beneficiaries')}</Text>
          </View>
          <View style={[styles.villageStatDivider, { backgroundColor: colors.border.default }]} />
          <View style={styles.villageStat}>
            <Text style={[styles.villageStatValue, { color: colors.accent.primary }]}>0</Text>
            <Text style={[styles.villageStatLabel, { color: colors.text.secondary }]}>{t('communities.pending')}</Text>
          </View>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder={t('communities.searchPlaceholder')}
          onChangeText={onSearchChange}
          value={searchQuery}
          style={[styles.searchBar, { backgroundColor: colors.surface, borderColor: colors.border.default }]}
          inputStyle={[styles.searchInput, { color: colors.text.primary }]}
          iconColor={colors.text.secondary}
          placeholderTextColor={colors.text.disabled}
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
                { backgroundColor: colors.surface, borderColor: colors.border.default },
                activeFilter === item.key && { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary },
              ]}
              textStyle={[
                styles.filterChipText,
                { color: colors.text.secondary },
                activeFilter === item.key && { color: colors.text.inverse },
              ]}
              icon={() => (
                <MaterialCommunityIcons
                  name={item.icon}
                  size={16}
                  color={activeFilter === item.key ? colors.text.inverse : colors.text.secondary}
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
    <EmptyState
      icon="account-search"
      title={t('common.noData')}
      message={t('communities.tryAdjusting')}
      actionLabel={t('communities.addFamily')}
      onAction={() => setSnackVisible(true)}
    />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filteredFamilies}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => {
          const anim = entranceAnims[index];
          const animStyle = anim ? {
            opacity: anim.opacity,
            transform: [{ translateX: anim.translateX }],
          } : {};
          return (
            <Animated.View style={animStyle}>
              <FamilyCard
                family={item}
                onPress={() => navigation.navigate('FamilyProfile', {
                  familyId: item.id,
                  familyName: item.headName,
                })}
              />
            </Animated.View>
          );
        }}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={8}
        getItemLayout={(data, index) => ({ length: 90, offset: 90 * index, index })}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.accent.primary]}
            tintColor={colors.accent.primary}
            title={t('communities.pullToRefresh') || 'Syncing...'}
            titleColor={colors.text.secondary}
          />
        }
      />

      <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabScale }] }]}>
        <FAB
          icon="plus"
          label={t('communities.addFamily')}
          style={[styles.fab, { backgroundColor: colors.accent.primary }]}
          color={colors.text.inverse}
          onPress={() => setSnackVisible(true)}
        />
      </Animated.View>
      
            <Snackbar
              visible={snackVisible}
              onDismiss={() => setSnackVisible(false)}
              duration={2000}
              style={[styles.snackbar, { backgroundColor: colors.text.primary }]}
            >
              <Text style={{ color: colors.text.inverse }}>
                {t('communities.addFamily')} — coming in next update!
              </Text>
            </Snackbar>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: 80 },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  offlineBannerText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  villageInfo: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg,
    ...shadows.sm,
  },
  villageInfoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  villageName: { ...typography.h3 },
  villageStats: {
    flexDirection: 'row',
    borderRadius: borderRadius.md, padding: spacing.md,
  },
  villageStat: { flex: 1, alignItems: 'center' },
  villageStatValue: { fontSize: 18, fontWeight: '800' },
  villageStatLabel: { ...typography.caption, fontSize: 10, textTransform: 'uppercase' },
  villageStatDivider: { width: 1, marginVertical: 2 },
  searchContainer: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm },
  searchBar: {
    borderRadius: borderRadius.md,
    borderWidth: 1, height: 44,
  },
  searchInput: { fontSize: 13, minHeight: 44 },
  filterContainer: { paddingBottom: spacing.sm },
  filterList: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  filterChip: { height: 34 },
  filterChipActive: {},
  filterChipText: { fontSize: 12 },
  filterChipTextActive: {},
  resultsHeader: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  resultsText: { ...typography.caption, fontSize: 12 },
  fabContainer: { position: 'absolute', right: spacing.lg, bottom: spacing.lg, zIndex: 10 },
  fab: { borderRadius: borderRadius.xl },
  snackbar: { marginBottom: 80 },
});

// We inject navigation into FamilyListInner

const EnhancedFamilyList = withObservables(['villageName', 'awcCode', 'debouncedSearch', 'isUrban'], ({ villageName, awcCode, debouncedSearch, isUrban }) => ({
  families: CommunitiesDataManager.observeFamiliesWithFilters(villageName, awcCode, debouncedSearch, isUrban),
}))(FamilyListInner);

export default function FamilyListScreenWrapper({ route, navigation }) {
  const { villageName } = route.params || {};
  const { awcCode, isUrban, labels } = useWorkerType();
  const user = useAuthStore((state) => state.user);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // For workers, always use their assigned village name
  const effectiveVillageName = villageName || user?.villageName || labels.location;

  return (
    <EnhancedFamilyList
      villageName={effectiveVillageName}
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
