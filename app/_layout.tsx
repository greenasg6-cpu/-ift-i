import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../lib/authContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerStyle: { backgroundColor: '#2e7d32' }, headerTintColor: '#fff' }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="field/new" options={{ title: 'Yeni Tarla' }} />
          <Stack.Screen name="field/[id]" options={{ title: 'Tarla Detayı' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
