import React, { useState } from 'react';
import { View, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import VillageCard from '../../components/VillageCard';
import StatTile from '../../components/StatTile';
import CommunitiesDataManager from '../../services/CommunitiesDataManager';
import useAuthStore from '../../store/authStore';
import { useTheme } from '../../theme/ThemeContext';
import { spacing, borderRadius, shadows, typography } from '../../theme/theme';

const VillageListScreen = ({ villages, awcCode, user, route, navigation }) => {
  const { colors } = useTheme();
  const { tehsilName } = route.params;
  const { t } = useTranslation();
  const [showStats, setShowStats] = useState(true);

  const villageCount = villages.length;
  const totalFamilies = villages.reduce((sum, v) => sum + v.familyCount, 0);
  const totalBeneficiaries = villages.reduce((sum, v) => sum + v.activeBeneficiaries, 0);

  const renderHeader = () => (
    <View>
      <View style={[styles.infoBanner, { backgroundColor: colors.surface }]}>
        <View style={styles.infoBannerLeft}>
          <View style={[styles.tehsilIcon, { backgroundColor: colors.accent.muted }]}>
            <MaterialCommunityIcons
              name="office-building"
              size={28}
              color={colors.primary}
            />
          </View>
          <View>
            <Text style={styles.tehsilName}>{tehsilName} {t('communities.tehsils').slice(0, -1)}</Text>
            <Text style={styles.tehsilDistrict}>{user?.district || 'Ujjain'} {t('communities.beneficiaries').split(' ')[0]} District</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => setShowStats(!showStats)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <MaterialCommunityIcons
            name={showStats ? 'chevron-up' : 'chevron-down'}
            size={22}
            color={colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {showStats && (
        <View style={styles.statsRow}>
          <StatTile
            icon="home-group"
            iconColor={colors.primary}
            value={villageCount}
            label={t('communities.villages')}
          />
          <StatTile
            icon="account-multiple"
            iconColor={colors.info}
            value={totalFamilies}
            label={t('communities.families')}
          />
          <StatTile
            icon="heart-pulse"
            iconColor={colors.secondary}
            value={totalBeneficiaries}
            label={t('communities.beneficiaries')}
          />
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t('communities.villages')}</Text>
        <Text style={styles.sectionCount}>{villageCount} {t('common.total') || 'total'}</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={villages}
        keyExtractor={(item) => item.id}
        numColumns={2}
        renderItem={({ item }) => (
          <VillageCard
            village={item}
            onPress={() => navigation.navigate('FamilyList', {
              villageId: item.id,
              villageName: item.name,
            })}
          />
        )}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.columnWrapper}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingBottom: spacing.xxl },
  infoBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg, borderRadius: borderRadius.lg, padding: spacing.lg,
    ...shadows.sm,
  },
  infoBannerLeft: { flexDirection: 'row', alignItems: 'center' },
  tehsilIcon: {
    width: 48, height: 48, borderRadius: borderRadius.md,
    justifyContent: 'center', alignItems: 'center', marginRight: spacing.md,
  },
  tehsilName: { ...typography.h3 },
  tehsilDistrict: { ...typography.bodySmall },
  statsRow: { flexDirection: 'row', paddingHorizontal: spacing.md, paddingTop: spacing.md },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.sm,
  },
  sectionTitle: { ...typography.label },
  sectionCount: { ...typography.caption },
  columnWrapper: { paddingHorizontal: spacing.sm },
});

const EnhancedVillageListScreen = withObservables(['route', 'awcCode'], ({ route, awcCode }) => ({
  villages: CommunitiesDataManager.observeVillagesByTehsil(route.params.tehsilName, awcCode),
}))(VillageListScreen);

export default function VillageListScreenWrapper(props) {
  const user = useAuthStore((state) => state.user);
  return <EnhancedVillageListScreen {...props} awcCode={user?.awcCode || 'AWC-001'} user={user} />;
}
