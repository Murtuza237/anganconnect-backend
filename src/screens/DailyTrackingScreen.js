import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Switch, TextInput, Button, Snackbar } from 'react-native-paper';
import { useTranslation } from 'react-i18next';
import { withObservables } from '@nozbe/watermelondb/react';
import { Q } from '@nozbe/watermelondb';
import { database } from '../database';
import useAuthStore from '../store/authStore';
import useWorkerType from '../hooks/useWorkerType';
import { colors, spacing, borderRadius, shadows, typography } from '../theme/theme';

const DailyTrackingInner = ({ dailyRecord, totalChildren, awcCode }) => {
  const { labels } = useWorkerType();
  const { t } = useTranslation();
  const [openedOnTime, setOpenedOnTime] = useState(dailyRecord?.openedOnTime ?? false);
  const [attendance, setAttendance] = useState(dailyRecord?.attendanceCount ? String(dailyRecord.attendanceCount) : '');
  const [hcm, setHcm] = useState(dailyRecord?.hcmCount ? String(dailyRecord.hcmCount) : '');
  const [snack, setSnack] = useState(dailyRecord?.snackCount ? String(dailyRecord.snackCount) : '');
  const [loading, setLoading] = useState(false);
  const [snackMsg, setSnackMsg] = useState('');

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.dateTitle}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</Text>
        <Text style={styles.subtitle}>{labels.location} ({awcCode})</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.label}>{t('dailyTracking.openedOnTime')}</Text>
            <Text style={styles.caption}>{t('dailyTracking.openedOnTimeDesc')}</Text>
          </View>
          <Switch value={openedOnTime} onValueChange={setOpenedOnTime} color={colors.primary} />
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>{t('dailyTracking.attendance')}</Text>
        <Text style={styles.caption}>{t('dailyTracking.attendanceDesc')}: {totalChildren}</Text>
        
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>{t('dailyTracking.presentToday')}</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="number-pad"
            value={attendance}
            onChangeText={setAttendance}
            placeholder="0"
          />
        </View>

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>{t('dailyTracking.nutrition')}</Text>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>{t('dailyTracking.hcm')}</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="number-pad"
            value={hcm}
            onChangeText={setHcm}
            placeholder="0"
          />
        </View>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>{t('dailyTracking.morningSnack')}</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="number-pad"
            value={snack}
            onChangeText={setSnack}
            placeholder="0"
          />
        </View>
      </View>

      <Button 
        mode="contained" 
        style={styles.submitBtn} 
        onPress={handleSave}
        loading={loading}
      >
        {t('dailyTracking.submitTracking')}
      </Button>

      <Snackbar visible={!!snackMsg} onDismiss={() => setSnackMsg('')} duration={3000}>
        {snackMsg}
      </Snackbar>
    </ScrollView>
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
      Q.where('category', 'child_3_6y'), // Usually attendance is for 3-6y
      Q.where('is_deleted', false)
    ).observeCount()
  };
})(({ dailyRecords, ...props }) => (
  <DailyTrackingInner dailyRecord={dailyRecords?.[0] || null} {...props} />
));

export default function DailyTrackingScreen() {
  const user = useAuthStore((state) => state.user);
  return (
    <View style={styles.container}>
      <EnhancedDailyTracking awcCode={user?.awcCode || 'AWC-001'} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: 100 },
  header: { marginBottom: spacing.lg },
  dateTitle: { ...typography.h2, color: colors.textPrimary },
  subtitle: { ...typography.bodySmall, color: colors.textSecondary },
  card: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: borderRadius.lg, ...shadows.sm, marginBottom: spacing.xxl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowText: { flex: 1, paddingRight: spacing.md },
  label: { ...typography.h3, fontSize: 16 },
  caption: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  sectionTitle: { ...typography.h3, marginTop: spacing.md, color: colors.primaryDark },
  divider: { height: 1, backgroundColor: colors.divider, marginVertical: spacing.md },
  inputRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  inputLabel: { ...typography.body, flex: 1 },
  textInput: { width: 100, height: 44, borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: spacing.md, backgroundColor: colors.background, textAlign: 'center' },
  submitBtn: { borderRadius: borderRadius.md, paddingVertical: 6 }
});
