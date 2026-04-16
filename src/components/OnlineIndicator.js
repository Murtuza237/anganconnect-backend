import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { checkServerHealth } from '../services/ApiClient';
import NetInfo from '@react-native-community/netinfo';
import { useTheme } from '../theme/ThemeContext';
import { typography } from '../theme/theme';

export default function OnlineIndicator() {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const [isOnline, setIsOnline] = useState(true);
  const [isChecking, setIsChecking] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let mounted = true;

    const checkHealth = async () => {
      setIsChecking(true);
      const healthy = await checkServerHealth();
      if (mounted) {
        setIsOnline(healthy);
        setIsChecking(false);
      }
    };

    checkHealth();

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        checkHealth();
      } else if (mounted) {
        setIsOnline(false);
        setIsChecking(false);
      }
    });

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.4, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    );

    if (!isOnline && !isChecking) {
      pulse.start();
    }

    return () => {
      mounted = false;
      unsubscribe();
      pulse.stop();
    };
  }, [isOnline, isChecking]);

  if (isChecking) return null;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.dot,
          {
            backgroundColor: isOnline ? colors.status.normal.fg : colors.status.sam.fg,
            opacity: isOnline ? 1 : pulseAnim,
          },
        ]}
      />
      <Text style={[styles.text, { color: isOnline ? colors.status.normal.fg : colors.status.sam.fg }]}>
        {isOnline ? 'Online' : 'Offline'}
      </Text>
    </View>
  );
}

const getStyles = (colors) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: colors.bg.elevated,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { fontSize: 10, fontWeight: '600', letterSpacing: 0.3 },
});
