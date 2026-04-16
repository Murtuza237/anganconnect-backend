import React, { useState, useMemo } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, Button, IconButton, ProgressBar, Divider, Surface, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { database } from '../database';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography, shadows } from '../theme/theme';
import useAuthStore from '../store/authStore';

const STEP_LABELS = ['Family', 'Beneficiary', 'Confirm'];

export default function AddBeneficiaryScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const navigation = useNavigation();
  const user = useAuthStore(state => state.user);
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    // Step 1
    headName: '',
    houseNumber: '',
    mobileNumber: '',
    address: '',
    // Step 2
    beneficiaryName: '',
    dateOfBirth: '', // DD/MM/YYYY
    gender: '', // male | female
    beneficiaryType: '', // child | pregnant | lactating | adult
  });

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const calculateAge = (dobString) => {
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dobString)) return null;
    const [d, m, y] = dobString.split('/').map(Number);
    const birthDate = new Date(y, m - 1, d);
    if (isNaN(birthDate.getTime())) return null;
    
    const today = new Date();
    let ageYears = today.getFullYear() - birthDate.getFullYear();
    let ageMonths = today.getMonth() - birthDate.getMonth();
    
    if (ageMonths < 0 || (ageMonths === 0 && today.getDate() < birthDate.getDate())) {
      ageYears--;
      ageMonths += 12;
    }
    
    if (ageYears < 0) return null;
    return { years: ageYears, months: ageMonths, totalMonths: ageYears * 12 + ageMonths };
  };

  const age = useMemo(() => calculateAge(formData.dateOfBirth), [formData.dateOfBirth]);

  const validateStep1 = () => {
    const newErrors = {};
    if (formData.headName.length < 2) newErrors.headName = 'Name must be at least 2 characters';
    if (!formData.houseNumber) newErrors.houseNumber = 'House number is required';
    if (!/^[6-9]\d{9}$/.test(formData.mobileNumber)) newErrors.mobileNumber = 'Enter a valid 10-digit mobile number starting with 6-9';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors = {};
    if (formData.beneficiaryName.length < 2) newErrors.beneficiaryName = 'Name must be at least 2 characters';
    if (!age) newErrors.dateOfBirth = 'Enter a valid date (DD/MM/YYYY)';
    else if (new Date(formData.dateOfBirth.split('/').reverse().join('-')) > new Date()) newErrors.dateOfBirth = 'Date cannot be in the future';
    
    if (!formData.gender) newErrors.gender = 'Gender is required';
    if (!formData.beneficiaryType) newErrors.beneficiaryType = 'Beneficiary type is required';
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2);
    else if (step === 2 && validateStep2()) setStep(3);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
    else navigation.goBack();
  };

  const saveBeneficiary = async () => {
    setLoading(true);
    try {
      const [d, m, y] = formData.dateOfBirth.split('/').map(Number);
      const isoDob = new Date(y, m - 1, d).toISOString();
      const awcCode = user?.awcCode || 'AWC-001';

      await database.write(async () => {
        const family = await database.get('families').create(f => {
          f.headName = formData.headName;
          f.houseNumber = formData.houseNumber;
          f.mobile = formData.mobileNumber;
          f.address = formData.address;
          f.awcCode = awcCode;
          f.isSynced = false;
          f.isDeleted = false;
        });

        await database.get('beneficiaries').create(b => {
          b.familyId = family.id;
          b.name = formData.beneficiaryName;
          b.dob = isoDob;
          b.gender = formData.gender;
          b.category = formData.beneficiaryType;
          b.awcCode = awcCode;
          b.isSynced = false;
          b.isDeleted = false;
        });
      });

      navigation.goBack();
      // In a real app we'd use a global toast, but let's assume navigation back handles it or show simple alert
      Alert.alert('Success', 'Beneficiary added successfully');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to save beneficiary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={[styles.indicatorContainer, { backgroundColor: colors.bg.card, borderBottomColor: colors.border.default }]}>
      <View style={styles.stepsRow}>
        {STEP_LABELS.map((label, i) => {
          const active = step >= i + 1;
          return (
            <React.Fragment key={i}>
              <View style={styles.stepItem}>
                <View style={[
                  styles.stepCircle, 
                  { backgroundColor: colors.bg.elevated, borderColor: colors.border.default },
                  active && [styles.stepCircleActive, { backgroundColor: colors.accent.primary, borderColor: colors.accent.primary }]
                ]}>
                  {step > i + 1 ? (
                    <MaterialCommunityIcons name="check" size={16} color={colors.text.inverse} />
                  ) : (
                    <Text style={[
                      styles.stepNumber, 
                      { color: colors.text.disabled },
                      active && [styles.stepNumberActive, { color: colors.text.inverse }]
                    ]}>{i + 1}</Text>
                  )}
                </View>
                <Text style={[
                  styles.stepLabel, 
                  { color: colors.text.disabled },
                  active && [styles.stepLabelActive, { color: colors.text.primary }]
                ]}>{label}</Text>
              </View>
              {i < STEP_LABELS.length - 1 && (
                <View style={[
                  styles.stepLine, 
                  { backgroundColor: colors.border.default },
                  step > i + 1 && [styles.stepLineActive, { backgroundColor: colors.accent.primary }]
                ]} />
              )}
            </React.Fragment>
          );
        })}
      </View>
      <ProgressBar progress={step / 3} color={colors.accent.primary} style={styles.progressBar} />
      <Text style={[styles.requiredHint, { color: colors.text.disabled }]}>All fields marked * are required</Text>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Family Details</Text>
      <Text style={[styles.stepSubtitle, { color: colors.text.secondary }]}>Basic information about the household</Text>
      
      <TextInput
        label="Head of Family Name *"
        value={formData.headName}
        onChangeText={val => updateField('headName', val)}
        mode="outlined"
        error={!!errors.headName}
        style={[styles.input, { backgroundColor: colors.bg.card }]}
        textColor={colors.text.primary}
        outlineColor={colors.border.default}
        activeOutlineColor={colors.accent.primary}
      />
      {errors.headName && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.headName}</Text>}

      <TextInput
        label="House Number *"
        value={formData.houseNumber}
        onChangeText={val => updateField('houseNumber', val)}
        mode="outlined"
        error={!!errors.houseNumber}
        style={[styles.input, { backgroundColor: colors.bg.card }]}
        textColor={colors.text.primary}
        outlineColor={colors.border.default}
        activeOutlineColor={colors.accent.primary}
      />
      {errors.houseNumber && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.houseNumber}</Text>}

      <TextInput
        label="Mobile Number *"
        value={formData.mobileNumber}
        onChangeText={val => updateField('mobileNumber', val)}
        mode="outlined"
        keyboardType="phone-pad"
        maxLength={10}
        error={!!errors.mobileNumber}
        style={[styles.input, { backgroundColor: colors.bg.card }]}
        textColor={colors.text.primary}
        outlineColor={colors.border.default}
        activeOutlineColor={colors.accent.primary}
      />
      {errors.mobileNumber && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.mobileNumber}</Text>}

      <TextInput
        label="Address / Street (Optional)"
        value={formData.address}
        onChangeText={val => updateField('address', val)}
        mode="outlined"
        multiline
        numberOfLines={3}
        style={[styles.input, { backgroundColor: colors.bg.card }]}
        textColor={colors.text.primary}
        outlineColor={colors.border.default}
        activeOutlineColor={colors.accent.primary}
      />
    </View>
  );

  const renderStep2 = () => {
    const isChildDisabled = age && age.years > 6;
    const isFemaleDisabled = formData.gender === 'male';

    return (
      <View style={styles.stepContent}>
        <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Beneficiary Details</Text>
        <Text style={[styles.stepSubtitle, { color: colors.text.secondary }]}>Individual information for the beneficiary</Text>

        <TextInput
          label="Beneficiary Name *"
          value={formData.beneficiaryName}
          onChangeText={val => updateField('beneficiaryName', val)}
          mode="outlined"
          error={!!errors.beneficiaryName}
          style={[styles.input, { backgroundColor: colors.bg.card }]}
          textColor={colors.text.primary}
          outlineColor={colors.border.default}
          activeOutlineColor={colors.accent.primary}
        />
        {errors.beneficiaryName && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.beneficiaryName}</Text>}

        <TextInput
          label="Date of Birth (DD/MM/YYYY) *"
          value={formData.dateOfBirth}
          onChangeText={val => {
            // Simple mask for DD/MM/YYYY
            let cleaned = val.replace(/\D/g, '');
            if (cleaned.length > 8) cleaned = cleaned.slice(0, 8);
            let masked = cleaned;
            if (cleaned.length > 2) masked = cleaned.slice(0, 2) + '/' + cleaned.slice(2);
            if (cleaned.length > 4) masked = cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4) + '/' + cleaned.slice(4);
            updateField('dateOfBirth', masked);
          }}
          mode="outlined"
          keyboardType="numeric"
          placeholder="15/04/2021"
          error={!!errors.dateOfBirth}
          style={[styles.input, { backgroundColor: colors.bg.card }]}
          textColor={colors.text.primary}
          outlineColor={colors.border.default}
          activeOutlineColor={colors.accent.primary}
        />
        {errors.dateOfBirth && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.dateOfBirth}</Text>}
        {age && (
          <Text style={[styles.ageHint, { color: colors.accent.primary }]}>
            Age: {age.years > 0 ? `${age.years} years ` : ''}{age.months} months
          </Text>
        )}

        <Text style={styles.label}>Gender *</Text>
        <View style={styles.genderRow}>
          {['male', 'female'].map(g => (
            <Chip
              key={g}
              selected={formData.gender === g}
              onPress={() => updateField('gender', g)}
              style={[styles.chip, { backgroundColor: formData.gender === g ? colors.accent.primary : colors.bg.elevated }]}
              mode="outlined"
              showSelectedCheck={false}
              selectedColor={colors.text.inverse}
              textStyle={{ color: formData.gender === g ? colors.text.inverse : colors.text.secondary }}
            >
              {g.charAt(0).toUpperCase() + g.slice(1)}
            </Chip>
          ))}
        </View>
        {errors.gender && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.gender}</Text>}

        <Text style={styles.label}>Beneficiary Type *</Text>
        <View style={styles.typeGrid}>
          {[
            { key: 'child', label: 'Child (0-6y)', disabled: isChildDisabled },
            { key: 'pregnant', label: 'Pregnant', disabled: isFemaleDisabled },
            { key: 'lactating', label: 'Lactating', disabled: isFemaleDisabled },
            { key: 'adult', label: 'Adult', disabled: false },
          ].map(t => (
            <TouchableOpacity
              key={t.key}
              onPress={() => !t.disabled && updateField('beneficiaryType', t.key)}
              style={[
                styles.typeItem,
                { backgroundColor: colors.bg.card, borderColor: colors.border.default },
                formData.beneficiaryType === t.key && [styles.typeItemActive, { borderColor: colors.accent.primary, backgroundColor: colors.accent.primary + '15' }],
                t.disabled && [styles.typeItemDisabled, { backgroundColor: colors.bg.elevated }],
              ]}
              disabled={t.disabled}
            >
              <Text style={[
                styles.typeLabel,
                { color: colors.text.secondary },
                formData.beneficiaryType === t.key && [styles.typeLabelActive, { color: colors.accent.primary }],
                t.disabled && [styles.typeLabelDisabled, { color: colors.text.disabled }]
              ]}>
                {t.label}
              </Text>
              {t.disabled && <Text style={[styles.disabledHint, { color: colors.status.sam.fg }]}>{t.key === 'child' ? '> 6y' : 'Female only'}</Text>}
            </TouchableOpacity>
          ))}
        </View>
        {errors.beneficiaryType && <Text style={[styles.errorText, { color: colors.status.sam.fg }]}>{errors.beneficiaryType}</Text>}
      </View>
    );
  };

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Review & Confirm</Text>
      <Text style={[styles.stepSubtitle, { color: colors.text.secondary }]}>Verify the details before saving</Text>

      <Surface style={[styles.reviewCard, { backgroundColor: colors.bg.card }]}>
        <View style={styles.reviewHeader}>
          <Text style={[styles.reviewSectionTitle, { color: colors.text.secondary }]}>FAMILY</Text>
          <TouchableOpacity onPress={() => setStep(1)}>
            <Text style={[styles.editLink, { color: colors.accent.primary }]}>Edit</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Head Name:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.headName}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>House No:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.houseNumber}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Mobile:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.mobileNumber}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Address:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.address || 'N/A'}</Text>
        </View>

        <Divider style={[styles.divider, { backgroundColor: colors.border.default }]} />

        <View style={styles.reviewHeader}>
          <Text style={[styles.reviewSectionTitle, { color: colors.text.secondary }]}>BENEFICIARY</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Name:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.beneficiaryName}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>DOB:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.dateOfBirth} ({age?.years} years)</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Gender:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.gender.charAt(0).toUpperCase() + formData.gender.slice(1)}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={[styles.reviewLabel, { color: colors.text.secondary }]}>Type:</Text>
          <Text style={[styles.reviewValue, { color: colors.text.primary }]}>{formData.beneficiaryType.charAt(0).toUpperCase() + formData.beneficiaryType.slice(1)}</Text>
        </View>
      </Surface>
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.bg.screen }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { backgroundColor: colors.bg.card }]}>
        <IconButton icon="arrow-left" onPress={handleBack} iconColor={colors.text.primary} />
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>Add Beneficiary</Text>
        <View style={{ width: 48 }} />
      </View>

      {renderStepIndicator()}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.bg.card, borderTopColor: colors.border.default }]}>
        {step < 3 ? (
          <Button 
            mode="contained" 
            onPress={handleNext} 
            style={styles.mainButton}
            contentStyle={styles.buttonContent}
            buttonColor={colors.accent.primary}
            textColor={colors.text.inverse}
          >
            Next
          </Button>
        ) : (
          <Button 
            mode="contained" 
            onPress={saveBeneficiary} 
            loading={loading}
            disabled={loading}
            style={styles.mainButton}
            contentStyle={styles.buttonContent}
            buttonColor={colors.status.normal.fg}
            textColor={colors.text.inverse}
          >
            Save Beneficiary
          </Button>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 44 : 0,
  },
  headerTitle: { 
    ...typography.h3,
    color: colors.text.primary,
  },
  indicatorContainer: { 
    padding: spacing.lg, 
    borderBottomWidth: 1,
    backgroundColor: colors.bg.card,
    borderBottomColor: colors.border.default,
  },
  stepsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  stepItem: { alignItems: 'center', flex: 1 },
  stepCircle: { 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 4, 
    borderWidth: 1.5,
    backgroundColor: colors.bg.elevated, 
    borderColor: colors.border.default,
  },
  stepCircleActive: { 
    backgroundColor: colors.accent.primary, 
    borderColor: colors.accent.primary,
  },
  stepLine: { 
    flex: 1, 
    height: 2, 
    marginBottom: 18, 
    marginHorizontal: 4,
    backgroundColor: colors.border.default,
  },
  stepLineActive: { 
    backgroundColor: colors.accent.primary,
  },
  stepNumber: { 
    fontSize: 12, 
    fontWeight: '700',
    color: colors.text.disabled,
  },
  stepNumberActive: { 
    color: colors.text.inverse,
  },
  stepLabel: { 
    fontSize: 10, 
    fontWeight: '600',
    color: colors.text.disabled,
  },
  stepLabelActive: { 
    color: colors.text.primary,
  },
  progressBar: { height: 4, borderRadius: 2 },
  requiredHint: { 
    fontSize: 11, 
    marginTop: spacing.sm, 
    textAlign: 'center', 
    fontStyle: 'italic',
    color: colors.text.disabled,
  },
  scrollContent: { padding: spacing.lg },
  stepContent: { paddingBottom: spacing.xxl },
  stepTitle: { 
    ...typography.h2, 
    color: colors.text.primary,
    marginBottom: 4,
  },
  stepSubtitle: { 
    ...typography.bodySmall, 
    color: colors.text.secondary, 
    marginBottom: spacing.xl,
  },
  input: { 
    marginBottom: spacing.xs,
    backgroundColor: colors.bg.card,
  },
  errorText: { 
    fontSize: 12, 
    marginBottom: spacing.md, 
    marginLeft: 4,
    color: colors.status.sam.fg,
  },
  ageHint: { 
    fontSize: 13, 
    fontWeight: '600', 
    marginBottom: spacing.md, 
    marginLeft: 4,
    color: colors.accent.primary,
  },
  label: { 
    ...typography.label, 
    marginTop: spacing.md, 
    marginBottom: spacing.sm,
    color: colors.text.secondary,
  },
  genderRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  chip: { borderRadius: borderRadius.full },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  typeItem: { 
    width: '47%', 
    padding: spacing.md, 
    borderRadius: borderRadius.md, 
    borderWidth: 1.5, 
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 80,
    backgroundColor: colors.bg.card, 
    borderColor: colors.border.default,
  },
  typeItemActive: { 
    borderColor: colors.accent.primary, 
    backgroundColor: colors.accent.primary + '15',
  },
  typeItemDisabled: { 
    opacity: 0.5,
    backgroundColor: colors.bg.elevated,
  },
  typeLabel: { 
    fontWeight: '600', 
    textAlign: 'center',
    color: colors.text.secondary,
  },
  typeLabelActive: { 
    color: colors.accent.primary,
  },
  typeLabelDisabled: { 
    color: colors.text.disabled,
  },
  disabledHint: { 
    fontSize: 9, 
    marginTop: 4,
    color: colors.status.sam.fg,
  },
  reviewCard: { 
    padding: spacing.lg, 
    borderRadius: borderRadius.lg, 
    ...shadows.md,
    backgroundColor: colors.bg.card,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md, marginTop: spacing.sm },
  reviewSectionTitle: { 
    fontWeight: '800', 
    fontSize: 13, 
    letterSpacing: 1,
    color: colors.text.secondary,
  },
  editLink: { 
    fontWeight: '700', 
    fontSize: 13,
    color: colors.accent.primary,
  },
  reviewRow: { flexDirection: 'row', marginBottom: spacing.sm },
  reviewLabel: { 
    width: 100, 
    fontSize: 14,
    color: colors.text.secondary,
  },
  reviewValue: { 
    flex: 1, 
    fontWeight: '600', 
    fontSize: 14,
    color: colors.text.primary,
  },
  divider: { 
    marginVertical: spacing.lg, 
    height: 1,
    backgroundColor: colors.border.default,
  },
  footer: { 
    padding: spacing.lg, 
    borderTopWidth: 1,
    backgroundColor: colors.bg.card, 
    borderTopColor: colors.border.default,
  },
  mainButton: { borderRadius: borderRadius.md },
  buttonContent: { paddingVertical: 6 },
});
