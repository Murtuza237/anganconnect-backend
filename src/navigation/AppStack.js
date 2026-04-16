import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MainTabNavigator from './MainTabNavigator';
import AddBeneficiaryScreen from '../screens/AddBeneficiaryScreen';
import RecordHealthDataScreen from '../screens/RecordHealthDataScreen';

const Stack = createNativeStackNavigator();

export default function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      <Stack.Screen name="AddBeneficiary" component={AddBeneficiaryScreen} />
      <Stack.Screen name="RecordHealthData" component={RecordHealthDataScreen} />
    </Stack.Navigator>
  );
}
