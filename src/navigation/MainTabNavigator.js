import React, { useState, useEffect, useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BottomNavigation } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import { View, Text, StyleSheet } from 'react-native';

import HomeScreen from '../screens/HomeScreen';
import CommunitiesStack from './CommunitiesStack';
import HealthStack from './HealthStack';
import DailyTrackingScreen from '../screens/DailyTrackingScreen';
import ProfileStack from './ProfileStack';
import CommunitiesDataManager from '../services/CommunitiesDataManager';
import syncEmitter from '../store/syncEmitter';
import { useTheme } from '../theme/ThemeContext';
import { spacing, borderRadius, typography } from '../theme/theme';

const Tab = createBottomTabNavigator();

function CommunitiesIconWithBadge({ color, size }) {
  const { colors } = useTheme();
  const [unsyncedCount, setUnsyncedCount] = useState(0);

  const loadCount = useCallback(async () => {
    const count = await CommunitiesDataManager.getUnsyncedCount();
    setUnsyncedCount(count);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCount();
    }, [loadCount])
  );

  // Also load on mount + listen to sync events
  useEffect(() => {
    loadCount();
    // Refresh badge when sync completes
    const unsubscribe = syncEmitter.on('syncComplete', loadCount);
    return () => unsubscribe();
  }, [loadCount]);

  return (
    <View>
      <MaterialCommunityIcons name="account-group" size={size} color={color} />
      {unsyncedCount > 0 && (
        <View style={[badgeStyles.badge, { backgroundColor: colors.status.pending.fg, borderColor: colors.bg.card }]}>
          <Text style={[badgeStyles.badgeText, { color: colors.text.inverse }]}>{unsyncedCount}</Text>
        </View>
      )}
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: -8,
    top: -4,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
});

export default function MainTabNavigator() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.accent.header,
        },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 17,
        },
        headerShadowVisible: false,
      }}
      tabBar={({ navigation, state, descriptors, insets }) => (
        <BottomNavigation.Bar
          navigationState={state}
          safeAreaInsets={insets}
          activeColor={colors.accent.primary}
          inactiveColor={colors.text.secondary}
          activeIndicatorStyle={{
            backgroundColor: colors.accent.muted,
          }}
          style={{
            backgroundColor: colors.bg.card,
            borderTopWidth: 1,
            borderTopColor: colors.border.default,
          }}
          onTabPress={({ route, preventDefault }) => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (event.defaultPrevented) {
              preventDefault();
            } else {
              navigation.dispatch({
                ...CommonActions.navigate(route.name, route.params),
                target: state.key,
              });
            }
          }}
          renderIcon={({ route, focused, color }) => {
            const { options } = descriptors[route.key];
            if (options.tabBarIcon) {
              return options.tabBarIcon({ focused, color, size: 24 });
            }
            return null;
          }}
          getLabelText={({ route }) => {
            const { options } = descriptors[route.key];
            return options.tabBarLabel !== undefined
              ? options.tabBarLabel
              : options.title !== undefined
              ? options.title
              : route.name;
          }}
        />
      )}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          headerTitle: 'AnganConnect',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Communities"
        component={CommunitiesStack}
        options={{
          tabBarLabel: 'Communities',
          headerShown: false,
          lazy: true,
          tabBarIcon: ({ color, size }) => (
            <CommunitiesIconWithBadge color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Health"
        component={HealthStack}
        options={{
          tabBarLabel: 'Health',
          headerShown: false,
          lazy: true,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="heart-pulse" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="DailyTracking"
        component={DailyTrackingScreen}
        options={{
          tabBarLabel: 'Daily Tracking',
          headerTitle: 'Daily Tracking',
          lazy: true,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="clipboard-check" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          tabBarLabel: 'Profile',
          headerShown: false,
          lazy: true,
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-cog" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
