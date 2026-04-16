import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import TehsilListScreen from '../screens/communities/TehsilListScreen';
import VillageListScreen from '../screens/communities/VillageListScreen';
import FamilyListScreen from '../screens/communities/FamilyListScreen';
import FamilyProfileScreen from '../screens/communities/FamilyProfileScreen';
import MemberProfileScreen from '../screens/communities/MemberProfileScreen';
import useWorkerType from '../hooks/useWorkerType';
import useAuthStore from '../store/authStore';
import { useTheme } from '../theme/ThemeContext';

const Stack = createNativeStackNavigator();

export default function CommunitiesStack() {
  const { colors } = useTheme();
  const { isUrban, labels, awcCode } = useWorkerType();
  const user = useAuthStore((state) => state.user);
  const role = user?.role || 'worker';

  // Workers always go directly to their village's family list
  // Supervisors / admins see the full Tehsil → Village → Family drill-down
  const isWorker = role === 'worker';
  const skipDrillDown = isWorker || isUrban;

  return (
    <Stack.Navigator
      initialRouteName={skipDrillDown ? 'FamilyList' : 'TehsilList'}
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
        animation: 'slide_from_right',
      }}
    >
      {!skipDrillDown && (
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
        initialParams={
          skipDrillDown
            ? { villageName: user?.villageName || labels.location }
            : {}
        }
        options={({ route }) => ({
          headerTitle: skipDrillDown
            ? (isUrban ? 'Ward Families' : (user?.villageName || 'My Village'))
            : (route.params?.villageName || 'Families'),
        })}
      />
      <Stack.Screen
        name="FamilyProfile"
        component={FamilyProfileScreen}
        options={({ route }) => ({
          headerTitle: route.params?.familyName || 'Family Profile',
        })}
      />
      <Stack.Screen
        name="MemberProfile"
        component={MemberProfileScreen}
        options={({ route }) => ({
          headerTitle: route.params?.memberName || 'Member Profile',
        })}
      />
    </Stack.Navigator>
  );
}
