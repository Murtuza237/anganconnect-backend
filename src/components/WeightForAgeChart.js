import React, { useMemo } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  VictoryChart, VictoryLine, VictoryScatter, VictoryAxis,
  VictoryTheme, VictoryLegend, VictoryArea,
} from 'victory-native';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Reusable Weight-for-Age chart.
 * Props:
 *   healthRecords - array of WatermelonDB health_record objects
 *   beneficiary   - the beneficiary model (needs .gender)
 *   height        - chart container height (default 220)
 *   onAddRecord   - optional callback for "Record" button when <2 records
 *   compact       - if true, hides legend and reduces padding
 */
const WeightForAgeChart = ({
  healthRecords = [],
  beneficiary,
  height = 220,
  onAddRecord,
  compact = false,
}) => {
  const { colors } = useTheme();
  const chartData = useMemo(() => {
    const sorted = [...healthRecords]
      .filter(hr => hr.weight)
      .sort((a, b) => new Date(a.recordDate || a.createdAt) - new Date(b.recordDate || b.createdAt));
    return sorted.map((hr) => {
      const date = new Date(hr.recordDate || hr.createdAt);
      return {
        x: date,
        y: parseFloat(parseFloat(hr.weight).toFixed(1)),
        label: parseFloat(hr.weight).toFixed(1) + 'kg',
      };
    });
  }, [healthRecords]);

  // Rough WHO median reference line
  const medianData = useMemo(() => {
    if (chartData.length === 0) return [];
    return chartData.map((d) => ({
      x: d.x,
      y: beneficiary?.gender === 'M' ? 12.0 : 11.5,
    }));
  }, [chartData, beneficiary?.gender]);

  const chartWidth = compact
    ? SCREEN_WIDTH - spacing.lg * 4
    : SCREEN_WIDTH - spacing.xl * 2;

  if (chartData.length === 0) {
    return (
      <View style={styles.emptyState}>
        <MaterialCommunityIcons
          name="chart-bell-curve-cumulative"
          size={36}
          color={colors.text.disabled}
          style={{ marginBottom: spacing.sm }}
        />
        <Text style={[styles.emptyText, { color: colors.text.secondary }]}>No weight data recorded yet</Text>
        {onAddRecord && (
          <Button mode="contained" onPress={onAddRecord} style={{ marginTop: spacing.md }} buttonColor={colors.accent.primary} textColor={colors.text.inverse}>
            Record First Measurement
          </Button>
        )}
      </View>
    );
  }

  if (chartData.length === 1) {
    return (
      <View style={styles.singlePointContainer}>
        <View style={styles.singlePointRow}>
          <View style={[styles.singlePointDot, { backgroundColor: colors.accent.primary }]} />
          <Text style={[styles.singlePointValue, { color: colors.text.primary }]}>{chartData[0].y} kg</Text>
          <Text style={[styles.singlePointDate, { color: colors.text.secondary }]}>
            {chartData[0].x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </Text>
        </View>
        <Text style={[styles.singlePointHint, { color: colors.text.secondary }]}>
          Record one more measurement to see the growth trajectory
        </Text>
        {onAddRecord && (
          <Button mode="outlined" onPress={onAddRecord} style={{ marginTop: spacing.sm }} textColor={colors.accent.primary}>
            + Add Measurement
          </Button>
        )}
      </View>
    );
  }

  return (
    <View style={{ height }} pointerEvents="none">
      <VictoryChart
        theme={VictoryTheme.material}
        width={chartWidth}
        height={height}
        padding={compact
          ? { top: 10, bottom: 35, left: 35, right: 10 }
          : { top: 20, bottom: 40, left: 40, right: 20 }
        }
      >
        {!compact && (
          <VictoryLegend
            x={50} y={5}
            orientation="horizontal"
            gutter={20}
            style={{ labels: { fontSize: 10, fill: colors.text.secondary } }}
            data={[
              { name: 'Child', symbol: { fill: colors.accent.primary } },
              { name: 'WHO Median', symbol: { fill: colors.text.disabled } },
            ]}
          />
        )}

        <VictoryAxis
          crossAxis
          tickFormat={(x) => {
            try {
              const d = new Date(x);
              return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
            } catch { return x; }
          }}
          style={{
            axisLabel: { padding: 30, fill: colors.text.secondary },
            tickLabels: { fontSize: 9, angle: -45, textAnchor: 'end', fill: colors.text.secondary },
            axis: { stroke: colors.border.default },
            grid: { stroke: colors.border.default, strokeOpacity: 0.3 },
          }}
        />
        <VictoryAxis
          dependentAxis crossAxis
          style={{
            axisLabel: { padding: 28, fill: colors.text.secondary },
            tickLabels: { fontSize: 9, fill: colors.text.secondary },
            axis: { stroke: colors.border.default },
            grid: { stroke: colors.border.default, strokeOpacity: 0.3 },
          }}
          tickFormat={(y) => `${parseFloat(y).toFixed(0)}`}
        />

        {/* Threshold bands */}
        <VictoryArea
          data={[{ x: chartData[0]?.x, y: 5 }, { x: chartData[chartData.length - 1]?.x, y: 5 }]}
          style={{ data: { fill: colors.status.sam.fg, opacity: 0.08 } }}
        />
        <VictoryArea
          data={[{ x: chartData[0]?.x, y: 8, y0: 5 }, { x: chartData[chartData.length - 1]?.x, y: 8, y0: 5 }]}
          style={{ data: { fill: colors.status.mam.fg, opacity: 0.08 } }}
        />
        <VictoryArea
          data={[{ x: chartData[0]?.x, y: 25, y0: 8 }, { x: chartData[chartData.length - 1]?.x, y: 25, y0: 8 }]}
          style={{ data: { fill: colors.status.normal.fg, opacity: 0.04 } }}
        />

        {/* WHO median line */}
        <VictoryLine
          data={medianData}
          style={{ data: { stroke: colors.text.disabled, strokeDasharray: '4,4', strokeWidth: 1.5 } }}
        />

        {/* Child weight area + line */}
        <VictoryArea
          data={chartData}
          style={{ data: { fill: colors.accent.primary, opacity: 0.15 } }}
        />
        <VictoryLine
          data={chartData}
          style={{ data: { stroke: colors.accent.primary, strokeWidth: 2.5 } }}
        />
        <VictoryScatter
          data={chartData}
          size={4}
          style={{ data: { fill: colors.accent.secondary } }}
        />
      </VictoryChart>
    </View>
  );
};

const styles = StyleSheet.create({
  emptyState: {
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13,
  },
  singlePointContainer: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  singlePointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  singlePointDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  singlePointValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  singlePointDate: {
    ...typography.caption,
  },
  singlePointHint: {
    ...typography.caption,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default WeightForAgeChart;
