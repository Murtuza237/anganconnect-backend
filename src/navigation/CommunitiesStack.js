import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TehsilListScreen from '../screens/communities/TehsilListScreen';
import VillageListScreen from '../screens/communities/VillageListScreen';
import FamilyListScreen from '../screens/communities/FamilyListScreen';
import FamilyProfileScreen from '../screens/communities/FamilyProfileScreen';
import useWorkerType from '../hooks/useWorkerType';
import { colors, typography } from '../theme/theme';

const Stack = createNativeStackNavigator();

export default function CommunitiesStack() {
  const { isUrban, labels, awcCode } = useWorkerType();

  return (
    <Stack.Navigator
      initialRouteName={isUrban ? 'FamilyList' : 'TehsilList'}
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
      {!isUrban && (
        <>
          <Stack.Screen
            name="TehsilList"
            component={TehsilListScreen}
            options={{
              headerTitle: 'Communities',
            }}
          />
          <Stack.Screen
            name="VillageList"
            component={VillageListScreen}
            options={({ route }) => ({
              headerTitle: route.params?.tehsilName || 'Villages',
            })}
          />
        </>
      )}
      <Stack.Screen
        name="FamilyList"
        component={FamilyListScreen}
        initialParams={isUrban ? { villageName: labels.location } : {}}
        options={({ route }) => ({
          headerTitle: isUrban ? 'Ward Families' : (route.params?.villageName || 'Families'),
        })}
      />
      <Stack.Screen
        name="FamilyProfile"
        component={FamilyProfileScreen}
        options={({ route }) => ({
          headerTitle: route.params?.familyName || 'Family Profile',
        })}
      />
    </Stack.Navigator>
  );
}
