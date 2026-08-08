import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../lib/authContext';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { loading, user, profile, configured, signOut } = useAuth();

  if (!configured) return <>{children}</>;

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2e7d32" />
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/login" />;

  if (profile?.banned) {
    return (
      <View style={styles.center}>
        <Text style={styles.banTitle}>Hesabın askıya alındı</Text>
        <Text style={styles.banText}>Kurallara aykırı bir davranış nedeniyle hesabına erişim kısıtlandı.</Text>
        <Pressable style={styles.logoutButton} onPress={signOut}>
          <Text style={styles.logoutText}>Çıkış Yap</Text>
        </Pressable>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', padding: 32, gap: 12 },
  banTitle: { fontSize: 18, fontWeight: '800', color: '#c62828' },
  banText: { fontSize: 14, color: '#666', textAlign: 'center' },
  logoutButton: { backgroundColor: '#c62828', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24, marginTop: 8 },
  logoutText: { color: '#fff', fontWeight: '700' },
});
