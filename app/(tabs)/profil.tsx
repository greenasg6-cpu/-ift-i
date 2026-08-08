import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/authContext';

const ROLE_LABELS: Record<string, string> = {
  alici: 'Alıcı',
  satici: 'Satıcı',
  ikisi: 'Çiftçi',
  admin: 'Yönetici',
};

export default function ProfilScreen() {
  const { profile, signOut, configured } = useAuth();

  function handleLogout() {
    Alert.alert('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Çıkış Yap',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  if (!configured) {
    return (
      <View style={styles.center}>
        <Text style={styles.avatarEmoji}>👤</Text>
        <Text style={styles.configText}>Hesap sistemi henüz aktif değil. Uygulama yerel modda çalışıyor.</Text>
      </View>
    );
  }

  if (!profile) return null;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.avatarEmoji}>👤</Text>
        <Text style={styles.username}>{profile.username}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>{ROLE_LABELS[profile.role]}</Text>
        </View>
        {!!profile.city && <Text style={styles.detail}>📍 {profile.city}</Text>}
        {!!profile.phone && <Text style={styles.detail}>📞 {profile.phone}</Text>}
      </View>

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Çıkış Yap</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4', padding: 16, gap: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
  configText: { color: '#777', textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center', gap: 6 },
  avatarEmoji: { fontSize: 48 },
  username: { fontSize: 20, fontWeight: '800', color: '#1b1b1b', marginTop: 4 },
  roleBadge: { backgroundColor: '#e8f5e9', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4, marginTop: 4 },
  roleBadgeText: { color: '#2e7d32', fontWeight: '700', fontSize: 13 },
  detail: { color: '#666', fontSize: 14, marginTop: 4 },
  logoutButton: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: '#c62828' },
  logoutText: { color: '#c62828', fontWeight: '700' },
});
