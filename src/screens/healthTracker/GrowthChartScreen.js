import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { VictoryChart, VictoryLine, VictoryScatter, VictoryAxis, VictoryTheme, VictoryLegend } from 'victory-native';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../../database';
import { colors, spacing, borderRadius, typography, shadows } from '../../theme/theme';

const { width } = Dimensions.get('window');

const GrowthChartInner = ({ beneficiary, healthRecords }) => {
  const { t, i18n } = useTranslation();
  const chartData = useMemo(() => {
    // Sort chronologically
    const sorted = [...healthRecords].sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
    return sorted.map((hr, index) => ({
      x: index + 1, // Assuming each measurement is X axis
      y: hr.weight || 0,
      label: hr.weight ? hr.weight + 'kg' : '',
    }));
  }, [healthRecords]);

  // Rough WHO median reference line for visual baseline
  const medianData = useMemo(() => {
    return chartData.map((d, index) => ({
      x: d.x,
      y: d.y ? (beneficiary.gender === 'M' ? 12.0 : 11.5) : 0, // Very rough median baseline approximation
    }));
  }, [chartData, beneficiary.gender]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.headerCard}>
        <Text style={styles.childName}>{beneficiary.name}</Text>
        <Text style={styles.childDetail}>
          {beneficiary.ageInMonths} {t('communities.months') || 'months'} · {beneficiary.gender === 'M' ? t('health.boy') : t('health.girl')}
        </Text>
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>{t('health.weightTrajectory')}</Text>
        {chartData.length < 2 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{t('health.needMoreData')}</Text>
          </View>
        ) : (
          <View pointerEvents="none">
            <VictoryChart 
              theme={VictoryTheme.material} 
              width={width - spacing.xl * 2} 
              height={300}
              padding={{ top: 20, bottom: 40, left: 40, right: 20 }}
            >
              <VictoryLegend x={50} y={10}
                orientation="horizontal"
                gutter={20}
                style={{ title: {fontSize: 12 } }}
                data={[
                  { name: t('health.childWeight'), symbol: { fill: colors.primary } },
                  { name: t('health.whoMedian'), symbol: { fill: "#ccc" } }
                ]}
              />
              <VictoryAxis crossAxis
                label={t('health.measurementNo')}
                style={{ axisLabel: { padding: 30 } }}
              />
              <VictoryAxis dependentAxis crossAxis
                label={t('health.weightKg')}
                style={{ axisLabel: { padding: 30 } }}
              />
              <VictoryLine
                data={medianData}
                style={{
                  data: { stroke: "#cccccc", strokeDasharray: "4,4", strokeWidth: 2 }
                }}
              />
              <VictoryLine
                data={chartData}
                style={{
                  data: { stroke: colors.primary, strokeWidth: 3 }
                }}
              />
              <VictoryScatter
                data={chartData}
                size={5}
                style={{ data: { fill: colors.secondary } }}
              />
            </VictoryChart>
          </View>
        )}
      </View>
      
      <View style={styles.tableCard}>
        <Text style={styles.tableTitle}>{t('health.recentMeasurements')}</Text>
        {healthRecords.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5).map(hr => (
          <View key={hr.id} style={styles.tableRow}>
            <Text style={styles.tableDate}>{new Date(hr.recordDate || hr.createdAt).toLocaleDateString(i18n.language === 'hi' ? 'hi-IN' : 'en-IN')}</Text>
            <Text style={styles.tableValue}>{hr.weight ? hr.weight + ' kg' : '-'}</Text>
            <Text style={[
              styles.tableStatus,
              hr.nutritionStatus === 'SAM' && { color: colors.error },
              hr.nutritionStatus === 'MAM' && { color: colors.warning },
            ]}>
              {hr.nutritionStatus || t('health.unknown')}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const EnhancedGrowthChart = withObservables(['route'], ({ route }) => ({
  beneficiary: database.collections.get('beneficiaries').findAndObserve(route.params.beneficiaryId),
  healthRecords: database.collections.get('health_records').query(
    Q.where('beneficiary_id', route.params.beneficiaryId),
    Q.where('is_deleted', false)
  ).observe(),
}))(GrowthChartInner);

export default EnhancedGrowthChart;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingBottom: 100 },
  headerCard: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: borderRadius.lg, marginBottom: spacing.lg, ...shadows.sm },
  childName: { ...typography.h2 },
  childDetail: { ...typography.bodySmall, color: colors.textSecondary },
  chartCard: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: borderRadius.lg, marginBottom: spacing.lg, ...shadows.sm, overflow: 'hidden' },
  chartTitle: { ...typography.h3, marginBottom: spacing.md },
  emptyState: { padding: spacing.xxl, alignItems: 'center' },
  emptyText: { color: colors.textSecondary, textAlign: 'center' },
  tableCard: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: borderRadius.lg, ...shadows.sm },
  tableTitle: { ...typography.h3, marginBottom: spacing.md },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tableDate: { flex: 1, ...typography.bodySmall },
  tableValue: { flex: 1, ...typography.bodySmall, textAlign: 'center', fontWeight: '600' },
  tableStatus: { flex: 1, ...typography.bodySmall, textAlign: 'right', fontWeight: '700' },
});
