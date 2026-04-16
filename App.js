import 'react-native-gesture-handler';
import './src/i18n';
import React, { useEffect } from 'react';
import { AppState, Animated } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider, useTheme } from './src/theme/ThemeContext';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import RootNavigator from './src/navigation/RootNavigator';
import useSyncStore from './src/store/syncStore';
import useAuthStore from './src/store/authStore';
import ErrorBoundary from './src/components/error/ErrorBoundary';

// Inner component that consumes theme context
function AppInner() {
  const { navigationTheme, animatedBg, isDark } = useTheme();

  useEffect(() => {
    let syncTimeout;

    // Initialize sync store (load last sync time + pending counts)
    useSyncStore.getState().init();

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
    <Animated.View style={{ flex: 1, backgroundColor: animatedBg }}>
      <ErrorBoundary>
        <NavigationContainer theme={navigationTheme}>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <RootNavigator />
        </NavigationContainer>
      </ErrorBoundary>
    </Animated.View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppInner />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
