import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HealthTrackerScreen from '../screens/HealthTrackerScreen';
import GrowthChartScreen from '../screens/healthTracker/GrowthChartScreen';
import { colors } from '../theme/theme';

const Stack = createNativeStackNavigator();

export default function HealthStack() {
  return (
    <Stack.Navigator
      initialRouteName="HealthHome"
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
      }}
    >
      <Stack.Screen 
        name="HealthHome" 
        component={HealthTrackerScreen} 
        options={{ headerTitle: 'Health Tracker' }} 
      />
      <Stack.Screen 
        name="GrowthChart" 
        component={GrowthChartScreen} 
        options={{ headerTitle: 'Growth Chart' }} 
      />
    </Stack.Navigator>
  );
}
