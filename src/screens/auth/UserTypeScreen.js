import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius, shadows } from '../../theme/theme';

const ROLE_CARDS = [
  {
    key: 'worker',
    prefix: 'I am an',
    title: 'Anganwadi Worker',
    icon: 'account-heart',
    apiRole: 'worker',
  },
  {
    key: 'supervisor',
    prefix: 'I am a',
    title: 'Supervisor • CDPO • DPO',
    icon: 'account-supervisor',
    apiRole: 'supervisor',
  },
  {
    key: 'beneficiary',
    prefix: 'I am a',
    title: 'Beneficiary',
    icon: 'mother-nurse',
    apiRole: 'worker', // placeholder — mapped to worker for now
  },
];

export default function UserTypeScreen({ navigation }) {
  const [selectedRole, setSelectedRole] = useState(null);
  const insets = useSafeAreaInsets();

  const handleSelect = (card) => {
    setSelectedRole(card.key);
    // Navigate after 150ms delay for visual feedback
    setTimeout(() => {
      navigation.navigate('Login', {
        userType: card.key,
        userTypeLabel: card.title,
        apiRole: card.apiRole,
      });
    }, 150);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.accent.header} />

      {/* ─── Header ─── */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AnganConnect</Text>
        <View style={styles.backButton} />
      </View>

      {/* ─── Body ─── */}
      <View style={styles.body}>
        <Text style={styles.question}>Select your role</Text>
        <Text style={styles.subtitle}>Choose how you use AnganConnect</Text>

        <View style={styles.cardsContainer}>
          {ROLE_CARDS.map((card) => {
            const isSelected = selectedRole === card.key;
            return (
              <TouchableOpacity
                key={card.key}
                style={[
                  styles.card,
                  isSelected && styles.cardSelected,
                ]}
                onPress={() => handleSelect(card)}
                activeOpacity={0.7}
              >
                <View style={styles.cardIconCircle}>
                  <MaterialCommunityIcons
                    name={card.icon}
                    size={28}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.cardTextContainer}>
                  <Text style={styles.cardPrefix}>{card.prefix}</Text>
                  <Text style={styles.cardTitle}>{card.title}</Text>
                </View>
                <MaterialCommunityIcons
                  name="chevron-right"
                  size={24}
                  color={isSelected ? colors.primary : '#BDBDBD'}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // ── Header ──
  header: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── Body ──
  body: {
    flex: 1,
    paddingTop: 32,
    paddingHorizontal: spacing.lg,
  },
  question: {
    fontSize: 22,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 28,
  },

  // ── Cards ──
  cardsContainer: {
    gap: 16,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    height: 88,
    paddingHorizontal: 16,
    ...shadows.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardSelected: {
    borderColor: '#4CAF50',
    backgroundColor: '#F1F8E9',
  },
  cardIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardPrefix: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#212121',
  },
});
