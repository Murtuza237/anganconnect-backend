import React, { useEffect, useState } from 'react';
import useAuthStore from '../store/authStore';
import AuthStack from './AuthStack';
import MainTabNavigator from './MainTabNavigator';
import LoadingScreen from '../screens/auth/LoadingScreen';
import PinLockScreen from '../screens/auth/PinLockScreen';
import { migrateFromAsyncStorage } from '../database/migrations/migrateFromAsyncStorage';
import { View, Text } from 'react-native';

/**
 * RootNavigator — decides whether to show Auth or Main stack
 * based on the Zustand auth store state. Also runs DB migrations.
 */
export default function RootNavigator() {
  const isLoading = useAuthStore((state) => state.isLoading);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  
  const [isMigrating, setIsMigrating] = useState(true);

  useEffect(() => {
    const init = async () => {
      await restoreSession();
      await migrateFromAsyncStorage();
      setIsMigrating(false);
    };
    init();
  }, []);

  if (isLoading || isMigrating) {
    return (
      <View style={{ flex: 1 }}>
        <LoadingScreen />
        {isMigrating && !isLoading && (
          <Text style={{ position: 'absolute', bottom: 100, width: '100%', textAlign: 'center', color: '#666' }}>
            Setting up your data...
          </Text>
        )}
      </View>
    );
  }

  if (isAuthenticated) {
    const isLocked = useAuthStore.getState().isLocked;
    const unlockApp = useAuthStore.getState().unlockApp;

    if (isLocked) {
      return <PinLockScreen onUnlock={unlockApp} />;
    }

    return <MainTabNavigator />;
  }

  return <AuthStack />;
}
