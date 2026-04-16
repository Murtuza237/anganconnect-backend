import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../../database';
import AppCard from '../../components/AppCard';
import WeightForAgeChart from '../../components/WeightForAgeChart';
import { useTheme } from '../../theme/ThemeContext';
import { formatAge, formatMeasurement } from '../../utils/formatMeasurement';
import { spacing, borderRadius, typography } from '../../theme/theme';

const GrowthChartInner = ({ beneficiary, healthRecords, navigation }) => {
  const { colors } = useTheme();
  const { t, i18n } = useTranslation();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      <AppCard style={[styles.headerCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.childName, { color: colors.text.primary }]}>{beneficiary.name}</Text>
        <Text style={[styles.childDetail, { color: colors.text.secondary }]}>
          {formatAge(beneficiary.dob)} · {beneficiary.gender === 'M' || beneficiary.gender === 'Male' ? t('health.boy') : t('health.girl')}
        </Text>
      </AppCard>

      <AppCard style={[styles.chartCard, { backgroundColor: colors.surface }]} variant="elevated">
        <Text style={[styles.chartTitle, { color: colors.text.secondary }]}>{t('health.weightTrajectory')}</Text>
        <WeightForAgeChart
          healthRecords={healthRecords}
          beneficiary={beneficiary}
          height={300}
          onAddRecord={() => navigation.navigate('RecordHealthData', { beneficiaryId: beneficiary.id })}
        />
      </AppCard>

      <AppCard style={[styles.tableCard, { backgroundColor: colors.surface }]}>
        <Text style={[styles.tableTitle, { color: colors.text.secondary }]}>{t('health.recentMeasurements')}</Text>
        {[...healthRecords]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 5)
          .map(hr => (
            <View key={hr.id} style={[styles.tableRow, { borderBottomColor: colors.border.default }]}>
              <Text style={[styles.tableDate, { color: colors.text.secondary }]}>
                {new Date(hr.recordDate || hr.createdAt).toLocaleDateString(
                  i18n.language === 'hi' ? 'hi-IN' : 'en-IN'
                )}
              </Text>
              <Text style={[styles.tableValue, { color: colors.text.primary }]}>
                {hr.weight ? formatMeasurement(hr.weight, 'kg') : '-'}
              </Text>
              <Text style={[
                styles.tableStatus,
                hr.nutritionStatus === 'SAM' && { color: colors.status.sam.fg },
                hr.nutritionStatus === 'MAM' && { color: colors.status.mam.fg },
                hr.nutritionStatus === 'Normal' && { color: colors.status.normal.fg },
              ]}>
                {hr.nutritionStatus || t('health.unknown')}
              </Text>
            </View>
          ))}
      </AppCard>
    </ScrollView>
  );
};

const EnhancedGrowthChart = withObservables(['route'], ({ route, navigation }) => ({
  beneficiary: database.collections.get('beneficiaries').findAndObserve(route.params.beneficiaryId),
  healthRecords: database.collections.get('health_records').query(
    Q.where('beneficiary_id', route.params.beneficiaryId),
    Q.where('is_deleted', false)
  ).observe(),
}))(GrowthChartInner);

export default EnhancedGrowthChart;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 100 },
  headerCard: { padding: spacing.lg, marginBottom: spacing.lg },
  childName: { ...typography.h2 },
  childDetail: { ...typography.bodySmall },
  chartCard: { padding: spacing.lg, marginBottom: spacing.lg },
  chartTitle: { ...typography.h3, marginBottom: spacing.md },
  tableCard: { padding: spacing.lg },
  tableTitle: { ...typography.h3, marginBottom: spacing.md },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1 },
  tableDate: { flex: 1, ...typography.bodySmall },
  tableValue: { flex: 1, ...typography.bodySmall, textAlign: 'center', fontWeight: '600' },
  tableStatus: { flex: 1, ...typography.bodySmall, textAlign: 'right', fontWeight: '700' },
});
