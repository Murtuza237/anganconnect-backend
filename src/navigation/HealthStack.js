import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HealthTrackerScreen from '../screens/HealthTrackerScreen';
import GrowthChartScreen from '../screens/healthTracker/GrowthChartScreen';
import { useTheme } from '../theme/ThemeContext';

const Stack = createNativeStackNavigator();

export default function HealthStack() {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      initialRouteName="HealthHome"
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
