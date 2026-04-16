import React, { useState, useMemo, useEffect } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, FlatList, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, IconButton, Searchbar, List, Chip, Surface, Divider } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Q } from '@nozbe/watermelondb';
import { withObservables } from '@nozbe/watermelondb/react';
import { database } from '../database';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography, shadows } from '../theme/theme';
import useAuthStore from '../store/authStore';
import { calculateNutritionStatus, getStatusConfig } from '../utils/nutritionUtils';

// ─── Beneficiary Row Component ───────────────────────────
const BeneficiaryItem = ({ beneficiary, onSelect }) => {
  const { colors } = useTheme();
  const [lastRecord, setLastRecord] = useState(null);

  useEffect(() => {
    const fetchLastRecord = async () => {
      const records = await database.get('health_records')
        .query(Q.where('beneficiary_id', beneficiary.id), Q.sortBy('record_date', Q.desc), Q.take(1))
        .fetch();
      if (records.length > 0) setLastRecord(records[0]);
    };
    fetchLastRecord();
  }, [beneficiary.id]);

  const typeConfig = {
    child: { label: 'Child', color: colors.accent.primary, icon: 'baby-face-outline' },
    pregnant: { label: 'Pregnant', color: colors.status.sam.fg, icon: 'human-pregnant' },
    lactating: { label: 'Lactating', color: colors.status.normal.fg, icon: 'mother-nurse' },
    adult: { label: 'Adult', color: colors.text.secondary, icon: 'account' },
  };

  const config = typeConfig[beneficiary.category] || typeConfig.adult;

  return (
    <TouchableOpacity style={[styles.beneficiaryRow, { backgroundColor: colors.bg.card }]} onPress={() => onSelect(beneficiary)}>
      <View style={[styles.typeIcon, { backgroundColor: config.color + '15' }]}>
        <MaterialCommunityIcons name={config.icon} size={24} color={config.color} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={[styles.beneficiaryName, { color: colors.text.primary }]}>{beneficiary.name}</Text>
        <View style={styles.badgeRow}>
          <View style={[styles.miniChip, { backgroundColor: config.color + '15', paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center' }]}>
            <Text style={{ color: config.color, fontSize: 10, fontWeight: '700' }}>{config.label}</Text>
          </View>
          <Text style={[styles.lastRecordText, { color: colors.text.disabled }]}>
            {lastRecord ? `Last: ${new Date(lastRecord.recordDate).toLocaleDateString()}` : 'No records yet'}
          </Text>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={colors.text.disabled} />
    </TouchableOpacity>
  );
};

// ─── Main Screen Component ───────────────────────────────
export default function RecordHealthDataScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const user = useAuthStore(state => state.user);
  const awcCode = user?.awcCode || 'AWC-001';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBeneficiary, setSelectedBeneficiary] = useState(null);
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState(null);

  const [formData, setFormData] = useState({
    weight: '',
    height: '',
    muac: '',
    systolic: '',
    diastolic: '',
    hemoglobin: '',
    fundalHeight: '',
    recordDate: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Handle pre-selected beneficiary from navigation params
  useEffect(() => {
    if (route.params?.beneficiaryId) {
      const fetchSelected = async () => {
        const b = await database.get('beneficiaries').find(route.params.beneficiaryId);
        if (b) {
          setSelectedBeneficiary(b);
          setStep(2);
        }
      };
      fetchSelected();
    }
  }, [route.params?.beneficiaryId]);

  // Handle edit mode — load existing record
  useEffect(() => {
    if (route.params?.recordId) {
      const loadRecord = async () => {
        try {
          const record = await database.get('health_records').find(route.params.recordId);
          if (record) {
            setIsEditMode(true);
            setEditingRecordId(record.id);
            setFormData({
              weight: record.weight ? String(record.weight) : '',
              height: record.height ? String(record.height) : '',
              muac: record.muac ? String(record.muac) : '',
              systolic: record.systolic ? String(record.systolic) : '',
              diastolic: record.diastolic ? String(record.diastolic) : '',
              hemoglobin: record.hemoglobin ? String(record.hemoglobin) : '',
              fundalHeight: record.fundalHeight ? String(record.fundalHeight) : '',
              recordDate: record.recordDate || new Date().toISOString().split('T')[0],
              notes: record.notes || '',
            });
          }
        } catch (err) {
          console.error('Failed to load record for editing:', err);
        }
      };
      loadRecord();
    }
  }, [route.params?.recordId]);

  useEffect(() => {
    const fetchBeneficiaries = async () => {
      const query = database.get('beneficiaries').query(
        Q.where('awc_code', awcCode),
        Q.where('is_deleted', false),
        Q.where('name', Q.like(`%${searchQuery}%`)),
        Q.sortBy('category', Q.asc)
      );
      const results = await query.fetch();
      setBeneficiaries(results);
    };
    fetchBeneficiaries();
  }, [searchQuery, awcCode]);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const nutritionStatus = useMemo(() => {
    if (selectedBeneficiary?.category.startsWith('child')) {
      return calculateNutritionStatus(parseFloat(formData.weight), selectedBeneficiary.dob);
    }
    return null;
  }, [formData.weight, selectedBeneficiary]);

  const saveRecord = async () => {
    if (!formData.weight) {
      Alert.alert('Validation Error', 'Weight is required for all categories.');
      return;
    }

    setSubmitting(true);
    try {
      await database.write(async () => {
        if (isEditMode && editingRecordId) {
          // Update existing record
          const existingRecord = await database.get('health_records').find(editingRecordId);
          await existingRecord.update(r => {
            r.weight = parseFloat(formData.weight);
            r.height = formData.height ? parseFloat(formData.height) : null;
            r.muac = formData.muac ? parseFloat(formData.muac) : null;
            r.systolic = formData.systolic ? parseFloat(formData.systolic) : null;
            r.diastolic = formData.diastolic ? parseFloat(formData.diastolic) : null;
            r.hemoglobin = formData.hemoglobin ? parseFloat(formData.hemoglobin) : null;
            r.fundalHeight = formData.fundalHeight ? parseFloat(formData.fundalHeight) : null;
            r.nutritionStatus = nutritionStatus || 'NORMAL';
            r.recordDate = formData.recordDate;
            r.notes = formData.notes;
            r.month = new Date(formData.recordDate).getMonth() + 1;
            r.year = new Date(formData.recordDate).getFullYear();
            r.isSynced = false;
          });
        } else {
          // Create new record
          const record = await database.get('health_records').create(r => {
            r.beneficiaryId = selectedBeneficiary.id;
            r.awcCode = awcCode;
            r.weight = parseFloat(formData.weight);
            r.height = formData.height ? parseFloat(formData.height) : null;
            r.muac = formData.muac ? parseFloat(formData.muac) : null;
            r.systolic = formData.systolic ? parseFloat(formData.systolic) : null;
            r.diastolic = formData.diastolic ? parseFloat(formData.diastolic) : null;
            r.hemoglobin = formData.hemoglobin ? parseFloat(formData.hemoglobin) : null;
            r.fundalHeight = formData.fundalHeight ? parseFloat(formData.fundalHeight) : null;
            r.nutritionStatus = nutritionStatus || 'NORMAL';
            r.recordDate = formData.recordDate;
            r.notes = formData.notes;
            r.month = new Date(formData.recordDate).getMonth() + 1;
            r.year = new Date(formData.recordDate).getFullYear();
            r.isSynced = false;
            r.isDeleted = false;
          });

          // If SAM, upsert Malnutrition Alert
          if (nutritionStatus === 'SAM') {
            const existing = await database.get('malnutrition_alerts').query(
              Q.where('beneficiary_id', selectedBeneficiary.id),
              Q.where('status', Q.notEq('RESOLVED'))
            ).fetch();

            if (existing.length === 0) {
              await database.get('malnutrition_alerts').create(a => {
                a.beneficiaryId = selectedBeneficiary.id;
                a.awcCode = awcCode;
                a.status = 'SAM';
                a.alertDate = formData.recordDate;
                a.isSynced = false;
                a.isDeleted = false;
              });
            }
          }
        }
      });

      Alert.alert('Success', isEditMode ? 'Record updated successfully' : 'Health record saved successfully');
      navigation.goBack();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save record. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Searchbar
        placeholder="Search beneficiary..."
        onChangeText={setSearchQuery}
        value={searchQuery}
        style={[styles.searchBar, { backgroundColor: colors.bg.elevated }]}
        inputStyle={{ color: colors.text.primary }}
        placeholderTextColor={colors.text.secondary}
        iconColor={colors.text.secondary}
        elevation={0}
      />
      <FlatList
        data={beneficiaries}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <BeneficiaryItem 
            beneficiary={item} 
            onSelect={(b) => {
              setSelectedBeneficiary(b);
              setStep(2);
            }} 
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="account-search-outline" size={48} color={colors.text.disabled} />
            <Text style={[styles.emptyText, { color: colors.text.disabled }]}>No beneficiaries found</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      />
    </View>
  );

  const renderForm = () => {
    const category = selectedBeneficiary?.category || 'adult';
    const isChild = category.startsWith('child');
    const isPregnant = category === 'pregnant';
    const isLactating = category === 'lactating';

    return (
      <View style={styles.formContainer}>
        <Surface style={[styles.beneficiaryHeader, { backgroundColor: colors.bg.card }]}>
          <View style={styles.headerInfo}>
            <Text style={[styles.headerName, { color: colors.text.primary }]}>{selectedBeneficiary.name}</Text>
            <Text style={[styles.headerCategory, { color: colors.text.secondary }]}>{selectedBeneficiary.displayCategory}</Text>
          </View>
          <IconButton icon="close" onPress={() => { setSelectedBeneficiary(null); setStep(1); }} iconColor={colors.text.secondary} />
        </Surface>

        <ScrollView style={styles.formScroll} contentContainerStyle={{ paddingBottom: 100 }}>
          <View style={styles.formGroup}>
            <View style={styles.inputRow}>
              <View style={{ flex: 1 }}>
                <TextInput
                  label="Weight (kg) *"
                  value={formData.weight}
                  onChangeText={val => updateField('weight', val)}
                  mode="outlined"
                  keyboardType="decimal-pad"
                  style={[styles.input, { backgroundColor: colors.bg.card }]}
                  textColor={colors.text.primary}
                  outlineColor={colors.border.default}
                  activeOutlineColor={colors.accent.primary}
                />
              </View>
              {isChild && nutritionStatus && (
                <View style={[styles.statusBadge, { backgroundColor: getStatusConfig(nutritionStatus, colors).bg }]}>
                  <Text style={[styles.statusLabel, { color: getStatusConfig(nutritionStatus, colors).color }]}>
                    {getStatusConfig(nutritionStatus, colors).label}
                  </Text>
                </View>
              )}
            </View>

            {(isChild || category === 'adult') && (
              <TextInput
                label="Height / Length (cm)"
                value={formData.height}
                onChangeText={val => updateField('height', val)}
                mode="outlined"
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: colors.bg.card }]}
                textColor={colors.text.primary}
                outlineColor={colors.border.default}
                activeOutlineColor={colors.accent.primary}
              />
            )}

            {(isChild || isLactating || category === 'adult') && (
              <TextInput
                label="MUAC (cm)"
                value={formData.muac}
                onChangeText={val => updateField('muac', val)}
                mode="outlined"
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: colors.bg.card }]}
                textColor={colors.text.primary}
                outlineColor={colors.border.default}
                activeOutlineColor={colors.accent.primary}
              />
            )}

            {isPregnant && (
              <>
                <View style={[styles.gridRow, { marginBottom: spacing.md }]}>
                  <TextInput
                    label="BP Systolic"
                    value={formData.systolic}
                    onChangeText={val => updateField('systolic', val)}
                    mode="outlined"
                    keyboardType="numeric"
                    style={[styles.input, { flex: 1, backgroundColor: colors.bg.card, marginBottom: 0 }]}
                    textColor={colors.text.primary}
                    outlineColor={colors.border.default}
                    activeOutlineColor={colors.accent.primary}
                  />
                  <TextInput
                    label="BP Diastolic"
                    value={formData.diastolic}
                    onChangeText={val => updateField('diastolic', val)}
                    mode="outlined"
                    keyboardType="numeric"
                    style={[styles.input, { flex: 1, marginLeft: spacing.md, backgroundColor: colors.bg.card, marginBottom: 0 }]}
                    textColor={colors.text.primary}
                    outlineColor={colors.border.default}
                    activeOutlineColor={colors.accent.primary}
                  />
                </View>
                <TextInput
                  label="Fundal Height (cm)"
                  value={formData.fundalHeight}
                  onChangeText={val => updateField('fundalHeight', val)}
                  mode="outlined"
                  keyboardType="decimal-pad"
                  style={[styles.input, { backgroundColor: colors.bg.card }]}
                  textColor={colors.text.primary}
                  outlineColor={colors.border.default}
                  activeOutlineColor={colors.accent.primary}
                />
              </>
            )}

            {(isPregnant || isLactating) && (
              <TextInput
                label="Hemoglobin (g/dL)"
                value={formData.hemoglobin}
                onChangeText={val => updateField('hemoglobin', val)}
                mode="outlined"
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: colors.bg.card }]}
                textColor={colors.text.primary}
                outlineColor={colors.border.default}
                activeOutlineColor={colors.accent.primary}
              />
            )}

            <TextInput
              label="Measurement Date"
              value={formData.recordDate}
              onChangeText={val => updateField('recordDate', val)}
              mode="outlined"
              placeholder="YYYY-MM-DD"
              style={[styles.input, { backgroundColor: colors.bg.card }]}
              textColor={colors.text.primary}
              outlineColor={colors.border.default}
              activeOutlineColor={colors.accent.primary}
            />

            <TextInput
              label="Additional Notes"
              value={formData.notes}
              onChangeText={val => updateField('notes', val)}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={[styles.input, { backgroundColor: colors.bg.card }]}
              textColor={colors.text.primary}
              outlineColor={colors.border.default}
              activeOutlineColor={colors.accent.primary}
            />
          </View>
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: colors.bg.card, borderTopColor: colors.border.default }]}>
          <Button 
            mode="contained" 
            onPress={saveRecord} 
            loading={submitting}
            disabled={submitting}
            style={styles.saveButton}
            contentStyle={styles.buttonContent}
            buttonColor={colors.status.normal.fg}
            textColor={colors.text.inverse}
          >
            {isEditMode ? 'Update Record' : 'Save Record'}
          </Button>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.bg.screen }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { backgroundColor: colors.bg.card, borderBottomColor: colors.border.default }]}>
        <IconButton icon="arrow-left" onPress={() => navigation.goBack()} iconColor={colors.text.primary} />
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>{step === 1 ? 'Select Beneficiary' : (isEditMode ? 'Edit Health Data' : 'Record Health Data')}</Text>
        <View style={{ width: 48 }} />
      </View>

      {step === 1 ? renderStep1() : renderForm()}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 44 : 0,
    borderBottomWidth: 1,
  },
  headerTitle: { ...typography.h3 },
  stepContent: { flex: 1 },
  searchBar: { margin: spacing.md, borderRadius: borderRadius.md },
  beneficiaryRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: spacing.md, 
    marginHorizontal: spacing.md, 
    marginBottom: spacing.sm,
    borderRadius: borderRadius.lg,
    ...shadows.sm
  },
  typeIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  beneficiaryName: { fontSize: 16, fontWeight: '700' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  miniChip: { height: 20, justifyContent: 'center' },
  lastRecordText: { fontSize: 11, marginLeft: spacing.sm },
  emptyContainer: { flex: 1, marginTop: 100, alignItems: 'center' },
  emptyText: { marginTop: spacing.md },
  
  formContainer: { flex: 1 },
  beneficiaryHeader: { 
    flexDirection: 'row', 
    padding: spacing.md, 
    alignItems: 'center'
  },
  headerInfo: { flex: 1 },
  headerName: { fontSize: 18, fontWeight: '800' },
  headerCategory: { fontSize: 12 },
  formScroll: { flex: 1 },
  formGroup: { padding: spacing.lg },
  input: { marginBottom: spacing.md },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  statusBadge: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: borderRadius.full, minWidth: 100, alignItems: 'center' },
  statusLabel: { fontWeight: '800', fontSize: 12 },
  gridRow: { flexDirection: 'row', gap: spacing.md },
  footer: { padding: spacing.lg, borderTopWidth: 1 },
  saveButton: { borderRadius: borderRadius.md },
  buttonContent: { paddingVertical: 6 },
});
