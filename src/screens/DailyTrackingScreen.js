import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, ScrollView, Alert, Animated } from 'react-native';
import { Text, Switch, TextInput, Button, Snackbar } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../database';
import AppCard from '../components/AppCard';
import { useTheme } from '../theme/ThemeContext';
import useAuthStore from '../store/authStore';
import useWorkerType from '../hooks/useWorkerType';
import { spacing, borderRadius, typography } from '../theme/theme';
import { isReduceMotionEnabled, SPRING_CONFIG } from '../utils/animationConfig';

const DailyTrackingInner = ({ dailyRecord, totalChildren, awcCode }) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { labels } = useWorkerType();
  const { t } = useTranslation();
  const [openedOnTime, setOpenedOnTime] = useState(dailyRecord?.openedOnTime ?? false);
  const [attendance, setAttendance] = useState(dailyRecord?.attendanceCount ? String(dailyRecord.attendanceCount) : '');
  const [hcm, setHcm] = useState(dailyRecord?.hcmCount ? String(dailyRecord.hcmCount) : '');
  const [snack, setSnack] = useState(dailyRecord?.snackCount ? String(dailyRecord.snackCount) : '');
  const [loading, setLoading] = useState(false);
  const [snackMsg, setSnackMsg] = useState('');

  // ─── Entrance animation ───────────────────────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) {
      fadeAnim.setValue(1);
      scaleAnim.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        delay: 50,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        ...SPRING_CONFIG,
      }),
    ]).start();
  }, []);

  // Update local state if observable changes (e.g. from sync)
  useEffect(() => {
    if (dailyRecord) {
      setOpenedOnTime(dailyRecord.openedOnTime);
      setAttendance(String(dailyRecord.attendanceCount || 0));
      setHcm(String(dailyRecord.hcmCount || 0));
      setSnack(String(dailyRecord.snackCount || 0));
    }
  }, [dailyRecord]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const att = parseInt(attendance || 0);
      const hcms = parseInt(hcm || 0);
      const snacks = parseInt(snack || 0);

      if (att > totalChildren || hcms > totalChildren || snacks > totalChildren) {
        Alert.alert(t('common.error'), `${t('dailyTracking.attendanceDesc')} (${totalChildren}).`);
        setLoading(false);
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      const user = useAuthStore.getState().user;

      await database.write(async () => {
        let record = dailyRecord;
        if (!record) {
          record = await database.get('daily_tracking').create(dt => {
            dt.awcCode = awcCode;
            dt.trackingDate = today;
            dt.openedOnTime = openedOnTime;
            dt.attendanceCount = att;
            dt.hcmCount = hcms;
            dt.snackCount = snacks;
            dt.recordedBy = user?.id || 'worker_1';
            dt.isSynced = false;
            dt.isDeleted = false;
          });
        } else {
          await record.update(dt => {
            dt.openedOnTime = openedOnTime;
            dt.attendanceCount = att;
            dt.hcmCount = hcms;
            dt.snackCount = snacks;
            dt.isSynced = false;
          });
        }

        // Add to Sync Queue
        await database.get('sync_queue').create(sq => {
          sq.tableName = 'daily_tracking';
          sq.recordId = record.id;
          sq.operation = dailyRecord ? 'UPDATE' : 'CREATE';
          sq.payload = JSON.stringify({ ...record._raw, action: dailyRecord ? 'UPDATE' : 'CREATE' });
          sq.retryCount = 0;
        });
      });

      setSnackMsg(t('dailyTracking.saveSuccess'));
    } catch (e) {
      console.error(e);
      Alert.alert(t('common.error'), t('dailyTracking.saveError'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Animated.ScrollView
      style={[styles.container, { backgroundColor: colors.bg.screen, opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={[styles.dateTitle, { color: colors.text.primary }]}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        <Text style={[styles.subtitle, { color: colors.text.secondary }]}>{labels.location} ({awcCode})</Text>
      </View>

      <AppCard style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={[styles.label, { color: colors.text.primary }]}>{t('dailyTracking.openedOnTime')}</Text>
            <Text style={[styles.caption, { color: colors.text.secondary }]}>{t('dailyTracking.openedOnTimeDesc')}</Text>
          </View>
          <Switch value={openedOnTime} onValueChange={setOpenedOnTime} color={colors.accent.primary} />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border.default }]} />

        <Text style={[styles.sectionTitle, { color: colors.accent.primary }]}>{t('dailyTracking.attendance')}</Text>
        <Text style={[styles.caption, { color: colors.text.secondary }]}>{t('dailyTracking.attendanceDesc')}: {totalChildren}</Text>
        {parseInt(attendance || 0) > totalChildren && (
          <Text style={[styles.validationHint, { color: colors.status.sam.fg }]}>Cannot exceed enrolled children ({totalChildren})</Text>
        )}
        
        <View style={styles.inputRow}>
          <Text style={[styles.inputLabel, { color: colors.text.primary }]}>{t('dailyTracking.presentToday')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.bg.elevated, borderColor: colors.border.default, color: colors.text.primary }]}
            keyboardType="numeric"
            value={attendance}
            onChangeText={(text) => setAttendance(text.replace(/[^0-9]/g, ''))}
            placeholder="0"
            placeholderTextColor={colors.text.disabled}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border.default }]} />

        <Text style={[styles.sectionTitle, { color: colors.accent.primary }]}>{t('dailyTracking.nutrition')}</Text>
        <View style={styles.inputRow}>
          <Text style={[styles.inputLabel, { color: colors.text.primary }]}>{t('dailyTracking.hcm')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.bg.elevated, borderColor: colors.border.default, color: colors.text.primary }]}
            keyboardType="numeric"
            value={hcm}
            onChangeText={(text) => setHcm(text.replace(/[^0-9]/g, ''))}
            placeholder="0"
            placeholderTextColor={colors.text.disabled}
          />
        </View>
        <View style={styles.inputRow}>
          <Text style={[styles.inputLabel, { color: colors.text.primary }]}>{t('dailyTracking.morningSnack')}</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.bg.elevated, borderColor: colors.border.default, color: colors.text.primary }]}
            keyboardType="numeric"
            value={snack}
            onChangeText={(text) => setSnack(text.replace(/[^0-9]/g, ''))}
            placeholder="0"
            placeholderTextColor={colors.text.disabled}
          />
        </View>
      </AppCard>

      <Button 
        mode="contained" 
        style={styles.submitBtn} 
        onPress={handleSave}
        loading={loading}
        buttonColor={colors.accent.primary}
        textColor={colors.text.inverse}
      >
        {t('dailyTracking.submitTracking')}
      </Button>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>
        {snackMsg}
      </Snackbar>
    </Animated.ScrollView>
  );
};

const EnhancedDailyTracking = withObservables(['awcCode'], ({ awcCode }) => {
  const today = new Date().toISOString().split('T')[0];
  return {
    dailyRecords: database.get('daily_tracking').query(
      Q.where('awc_code', awcCode),
      Q.where('tracking_date', today)
    ).observe(),
    totalChildren: database.get('beneficiaries').query(
      Q.where('awc_code', awcCode),
      Q.where('category', Q.like('%child%')),
      Q.where('is_deleted', false)
    ).observeCount()
  };
})(({ dailyRecords, ...props }) => (
  <DailyTrackingInner dailyRecord={dailyRecords?.[0] || null} {...props} />
));

export default function DailyTrackingScreen() {
  const { colors } = useTheme();
  const user = useAuthStore((state) => state.user);
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg.screen }}>
      <EnhancedDailyTracking awcCode={user?.awcCode || 'AWC-001'} />
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 100 },
  header: { marginBottom: spacing.lg },
  dateTitle: { ...typography.h2 },
  subtitle: { ...typography.bodySmall },
  card: { padding: spacing.lg, marginBottom: spacing.xxl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowText: { flex: 1, paddingRight: spacing.md },
  label: { ...typography.h3, fontSize: 16 },
  caption: { ...typography.caption, marginTop: 4 },
  sectionTitle: { ...typography.h3, marginTop: spacing.md },
  divider: { height: 1, marginVertical: spacing.md },
  inputRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  inputLabel: { ...typography.body, flex: 1 },
  textInput: { 
    width: 100, 
    height: 44, 
    borderWidth: 1, 
    borderRadius: borderRadius.md, 
    paddingHorizontal: spacing.md, 
    textAlign: 'center', 
    fontSize: 18, 
    fontWeight: '700' 
  },
  validationHint: { fontSize: 12, marginTop: 4 },
  submitBtn: { borderRadius: borderRadius.md, paddingVertical: 6 }
});
