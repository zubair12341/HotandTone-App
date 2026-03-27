import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { toastConfig } from '@/components/common/ToastConfig';
import { useAuthStore } from '@/store/authStore';
import { Colors } from '@/constants/theme';
import SplashScreen from '@/components/common/SplashScreen';

export default function RootLayout() {
  const hydrateToken = useAuthStore((s) => s.hydrateToken);
  const isHydrated   = useAuthStore((s) => s.isHydrated);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    hydrateToken();
  }, []);

  const handleSplashFinish = () => {
    if (isHydrated) {
      setShowSplash(false);
    } else {
      const interval = setInterval(() => {
        if (useAuthStore.getState().isHydrated) {
          clearInterval(interval);
          setShowSplash(false);
        }
      }, 100);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar
          style={showSplash ? 'light' : 'dark'}
          backgroundColor={showSplash ? Colors.charcoal : Colors.background}
        />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)"  options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)"  options={{ headerShown: false }} />
          <Stack.Screen name="waiver"  options={{ presentation: 'modal', headerShown: false }} />
        </Stack>
        <Toast config={toastConfig} />
        {showSplash && <SplashScreen onFinish={handleSplashFinish} />}
      </SafeAreaProvider>
    </View>
  );
}
