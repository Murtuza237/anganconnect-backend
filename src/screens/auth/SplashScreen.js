import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Animated,
  Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const ORBIT_RADIUS = 140;
const ICON_SIZE = 44;

const ORBIT_ICONS = [
  { name: 'human-pregnant', label: 'Pregnant' },
  { name: 'baby-face-outline', label: 'Baby' },
  { name: 'human-child', label: 'Toddler' },
  { name: 'mother-nurse', label: 'Mother' },
  { name: 'account-tie', label: 'Supervisor' },
];

export default function SplashScreen({ navigation }) {
  // Orbital animation — continuous 15s rotation
  const rotationAnim = useRef(new Animated.Value(0)).current;
  // Bottom section slide-up
  const slideAnim = useRef(new Animated.Value(100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start orbital rotation (continuous loop)
    Animated.loop(
      Animated.timing(rotationAnim, {
        toValue: 1,
        duration: 15000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Slide up bottom section
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
        delay: 300,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
        delay: 300,
      }),
    ]).start();
  }, []);

  const rotationDeg = rotationAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const renderOrbitIcons = () => {
    return ORBIT_ICONS.map((icon, index) => {
      const angle = (index / ORBIT_ICONS.length) * 2 * Math.PI - Math.PI / 2;
      const x = ORBIT_RADIUS * Math.cos(angle);
      const y = ORBIT_RADIUS * Math.sin(angle);

      // Counter-rotation so icons stay upright
      const counterRotation = rotationAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '-360deg'],
      });

      return (
        <Animated.View
          key={index}
          style={[
            styles.orbitIcon,
            {
              transform: [
                { translateX: x },
                { translateY: y },
                { rotate: counterRotation },
              ],
            },
          ]}
        >
          <MaterialCommunityIcons name={icon.name} size={20} color="rgba(255,255,255,0.9)" />
        </Animated.View>
      );
    });
  };

  return (
    <LinearGradient
      colors={['#1B5E20', '#2E7D32', '#1B5E20']}
      start={{ x: 0.3, y: 0 }}
      end={{ x: 0.7, y: 1 }}
      style={styles.container}
    >
      {/* ─── Center Section: Logo + Orbiting Icons ─── */}
      <View style={styles.centerSection}>
        <Animated.View
          style={[
            styles.orbitContainer,
            { transform: [{ rotate: rotationDeg }] },
          ]}
        >
          {/* Dashed orbit path */}
          <View style={styles.orbitPath} />
          {renderOrbitIcons()}
        </Animated.View>

        {/* Central Logo */}
        <View style={styles.logoCircle}>
          <MaterialCommunityIcons name="heart-pulse" size={44} color="#2E7D32" />
        </View>

        {/* App Name */}
        <Text style={styles.appName}>AnganConnect</Text>
        <Text style={styles.tagline}>सशक्त कार्यकर्ता, स्वस्थ भारत</Text>
      </View>

      {/* ─── Bottom Section: Login Button ─── */}
      <Animated.View
        style={[
          styles.bottomSection,
          {
            transform: [{ translateY: slideAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => navigation.navigate('UserType')}
          activeOpacity={0.85}
        >
          <Text style={styles.loginButtonText}>LOGIN</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.forgotLink}>
          <Text style={styles.forgotText}>Forgot MPIN / Password</Text>
        </TouchableOpacity>

        <Text style={styles.version}>v1.0.0</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Center ──
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingTop: 60,
  },
  orbitContainer: {
    width: ORBIT_RADIUS * 2 + ICON_SIZE,
    height: ORBIT_RADIUS * 2 + ICON_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbitPath: {
    position: 'absolute',
    width: ORBIT_RADIUS * 2,
    height: ORBIT_RADIUS * 2,
    borderRadius: ORBIT_RADIUS,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
  },
  orbitIcon: {
    position: 'absolute',
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  logoCircle: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  appName: {
    marginTop: 20,
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  tagline: {
    marginTop: 8,
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '400',
  },

  // ── Bottom ──
  bottomSection: {
    width: '100%',
    paddingHorizontal: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  loginButton: {
    width: '100%',
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2E7D32',
    letterSpacing: 1,
  },
  forgotLink: {
    marginTop: 16,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 14,
    color: '#FFFFFF',
    textDecorationLine: 'underline',
    opacity: 0.9,
  },
  version: {
    marginTop: 12,
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
});
