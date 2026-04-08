import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProfileScreen from '../screens/ProfileScreen';
import PinSetupScreen from '../screens/auth/PinSetupScreen';
import { colors } from '../theme/theme';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: colors.textOnPrimary,
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 17,
        },
        headerShadowVisible: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen
        name="ProfileMain"
        component={ProfileScreen}
        options={{
          headerTitle: 'Profile & Settings',
        }}
      />
      <Stack.Screen
        name="PinSetup"
        component={PinSetupScreen}
        options={{
          headerTitle: 'Security Settings',
        }}
      />
    </Stack.Navigator>
  );
}
