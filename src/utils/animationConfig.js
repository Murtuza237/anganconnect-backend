/**
 * animationConfig.js — Central animation configuration for AnganConnect.
 *
 * All animation presets are defined here so the app uses a cohesive timing
 * language. Every decorative animation MUST check `reduceMotionEnabled`
 * before running; if true, apply instant transitions instead.
 */
import { Animated, Easing, AccessibilityInfo, Platform } from 'react-native';

// ─── Reduce Motion ──────────────────────────────────────────
// Read once at module load; components can import this synchronously.
let reduceMotionEnabled = false;

// Initialize immediately (non-blocking)
(async () => {
  try {
    reduceMotionEnabled = await AccessibilityInfo.isReduceMotionEnabled();
  } catch {
    reduceMotionEnabled = false;
  }
})();

// Listen for changes during app lifetime
AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
  reduceMotionEnabled = enabled;
});

export const isReduceMotionEnabled = () => reduceMotionEnabled;

// ─── Spring Config ──────────────────────────────────────────
// Moderate stiffness, low damping — for interactive elements
export const SPRING_CONFIG = {
  stiffness: 150,
  damping: 15,
  mass: 1,
  useNativeDriver: true,
};

// ─── Timing Presets ─────────────────────────────────────────
// Fast micro-interactions (150ms)
export const TIMING_FAST = {
  duration: 150,
  easing: Easing.out(Easing.cubic),
  useNativeDriver: true,
};

// Medium transitions (300ms)
export const TIMING_MEDIUM = {
  duration: 300,
  easing: Easing.inOut(Easing.cubic),
  useNativeDriver: true,
};

// Fade-in entrance (400ms with 50ms delay)
export const FADE_IN_CONFIG = {
  duration: 400,
  delay: 50,
  easing: Easing.out(Easing.cubic),
  useNativeDriver: true,
};

// ─── Helper: Staggered Entrance ─────────────────────────────
/**
 * Creates an array of Animated.Values and starts a staggered
 * fade-in + translateY animation for each one.
 *
 * @param {number} count - Number of items to animate
 * @param {number} staggerMs - Delay between each item
 * @param {object} options - { translateY: 20, duration: 400 }
 * @returns {{ values: Animated.Value[], opacities: Animated.Value[] }}
 */
export function createStaggeredEntrance(count, staggerMs = 80, options = {}) {
  const { translateY = 20, duration = 400 } = options;
  const values = [];
  const opacities = [];

  for (let i = 0; i < count; i++) {
    values.push(new Animated.Value(translateY));
    opacities.push(new Animated.Value(0));
  }

  if (reduceMotionEnabled) {
    // Instant — set all to final values
    values.forEach((v) => v.setValue(0));
    opacities.forEach((v) => v.setValue(1));
  } else {
    const animations = [];
    for (let i = 0; i < count; i++) {
      animations.push(
        Animated.parallel([
          Animated.timing(opacities[i], {
            toValue: 1,
            duration,
            delay: staggerMs * i,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(values[i], {
            toValue: 0,
            duration,
            delay: staggerMs * i,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ])
      );
    }
    Animated.parallel(animations).start();
  }

  return { values, opacities };
}

// ─── Helper: Scale Press ────────────────────────────────────
/**
 * Returns onPressIn / onPressOut handlers that animate a scale value.
 * Usage: pass scaleValue to Animated.View transform.
 */
export function createScalePress(scaleValue) {
  return {
    onPressIn: () => {
      if (reduceMotionEnabled) return;
      Animated.spring(scaleValue, {
        toValue: 0.96,
        ...SPRING_CONFIG,
      }).start();
    },
    onPressOut: () => {
      if (reduceMotionEnabled) return;
      Animated.spring(scaleValue, {
        toValue: 1,
        ...SPRING_CONFIG,
      }).start();
    },
  };
}

// ─── Helper: Fade In ────────────────────────────────────────
export function fadeIn(animValue, options = {}) {
  if (reduceMotionEnabled) {
    animValue.setValue(1);
    return;
  }
  Animated.timing(animValue, {
    toValue: 1,
    ...FADE_IN_CONFIG,
    ...options,
  }).start();
}

// ─── Helper: Slide Down ─────────────────────────────────────
export function slideDown(animValue, options = {}) {
  if (reduceMotionEnabled) {
    animValue.setValue(0);
    return;
  }
  Animated.timing(animValue, {
    toValue: 0,
    duration: 300,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: true,
    ...options,
  }).start();
}
