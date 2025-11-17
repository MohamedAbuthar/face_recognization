import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { checkFirebaseConnection } from '@/services/firebaseConnectionCheck';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    // Check Firebase connection on app start
    const verifyConnection = async () => {
      const result = await checkFirebaseConnection();
      console.log('🔥 Firebase Connection Status:', result.message);
      console.log('📊 Details:', result.details);
      if (result.connected) {
        console.log('✅ Firebase is ready to use!');
      } else {
        console.warn('⚠️ Firebase connection issue detected');
      }
    };

    verifyConnection();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
