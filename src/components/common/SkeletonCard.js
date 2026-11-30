/**
 * SkeletonCard — Reusable shimmer placeholder for loading states.
 *
 * Uses expo-linear-gradient for the shimmer sweep. Animated.loop
 * is cleaned up in useEffect return to prevent memory leaks.
 * All Animated.Values use useRef to avoid re-renders.
 */
import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../theme/ThemeContext';
import { borderRadius as br } from '../../theme/theme';
import { isReduceMotionEnabled } from '../../utils/animationConfig';

export default function SkeletonCard({
  width = '100%',
  height = 90,
  borderRadius = br.md,
  style,
  lines = 3, // Number of text-line placeholders inside the card
}) {
  const { colors } = useTheme();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isReduceMotionEnabled()) return;

    const loop = Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      })
    );
    loop.start();

    return () => loop.stop();
  }, [shimmerAnim]);

  const translateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  const baseColor = colors.bg.elevated;
  const shimmerColor = colors.bg.card;

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height: lines > 0 ? undefined : height,
          minHeight: height,
          borderRadius,
          backgroundColor: baseColor,
          borderColor: colors.border.default,
        },
        style,
      ]}
    >
      {/* Avatar placeholder */}
      <View style={styles.row}>
        <View
          style={[
            styles.circle,
            { backgroundColor: colors.border.default },
          ]}
        />
        <View style={styles.textBlock}>
          {Array.from({ length: lines }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.line,
                {
                  backgroundColor: colors.border.default,
                  width: i === 0 ? '70%' : i === lines - 1 ? '40%' : '90%',
                },
              ]}
            />
          ))}
        </View>
      </View>

      {/* Shimmer overlay */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX }], borderRadius },
        ]}
        pointerEvents="none"
      >
        <LinearGradient
          colors={[
            'transparent',
            shimmerColor + '40',
            shimmerColor + '80',
            shimmerColor + '40',
            'transparent',
          ]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    borderWidth: 1,
    padding: 16,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  textBlock: {
    flex: 1,
    gap: 8,
  },
  line: {
    height: 10,
    borderRadius: 5,
  },
});
