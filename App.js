import 'react-native-gesture-handler';
import './src/i18n';
import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import RootNavigator from './src/navigation/RootNavigator';
import { paperTheme, colors } from './src/theme/theme';
import useSyncStore from './src/store/syncStore';
import useAuthStore from './src/store/authStore';
import ErrorBoundary from './src/components/error/ErrorBoundary';

export default function App() {
  useEffect(() => {
    let syncTimeout;

    const handleSync = () => {
      const { isAuthenticated } = useAuthStore.getState();
      const { startSync, isSyncing } = useSyncStore.getState();
      
      if (isAuthenticated && !isSyncing) {
        clearTimeout(syncTimeout);
        syncTimeout = setTimeout(() => {
          startSync();
        }, 2000);
      }
    };

    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        handleSync();
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        const { isAuthenticated, lockApp } = useAuthStore.getState();
        if (isAuthenticated) {
          lockApp();
        }
      }
    });

    const netInfoSub = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        handleSync();
      }
    });

    return () => {
      appStateSub.remove();
      netInfoSub();
      clearTimeout(syncTimeout);
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={paperTheme}>
          <ErrorBoundary>
            <NavigationContainer>
              <StatusBar style="light" backgroundColor={colors.primaryDark} />
              <RootNavigator />
            </NavigationContainer>
          </ErrorBoundary>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
