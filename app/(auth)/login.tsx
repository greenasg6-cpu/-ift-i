import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '../../lib/authContext';

export default function LoginScreen() {
  const { signIn, configured } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!username.trim() || !password) {
      Alert.alert('Eksik bilgi', 'Kullanıcı adı ve şifre gerekli.');
      return;
    }
    setLoading(true);
    try {
      await signIn({ username, password });
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Giriş başarısız', mapError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.hero}>
        <Text style={styles.logo}>🌾</Text>
        <Text style={styles.title}>Çiftçi Takip</Text>
        <Text style={styles.subtitle}>Tarlanı yönet, pazarı takip et</Text>
      </View>

      {!configured && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            Sunucu bağlantısı henüz yapılandırılmadı. Uygulama şu an yalnızca cihazında yerel modda çalışıyor.
          </Text>
        </View>
      )}

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Kullanıcı adı"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          style={styles.input}
          placeholder="Şifre"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Pressable style={styles.button} onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Giriş Yap</Text>}
        </Pressable>
        <Link href="/(auth)/register" asChild>
          <Pressable style={styles.linkButton}>
            <Text style={styles.linkText}>Hesabın yok mu? Kayıt ol</Text>
          </Pressable>
        </Link>
      </View>
    </KeyboardAvoidingView>
  );
}

function mapError(e: any): string {
  const code = e?.code ?? '';
  if (code.includes('user-not-found') || code.includes('invalid-credential')) return 'Kullanıcı adı veya şifre hatalı.';
  if (code.includes('wrong-password')) return 'Şifre hatalı.';
  if (code.includes('too-many-requests')) return 'Çok fazla deneme yapıldı, biraz sonra tekrar dene.';
  return e?.message ?? 'Bir hata oluştu.';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', padding: 24 },
  hero: { alignItems: 'center', marginBottom: 40 },
  logo: { fontSize: 56 },
  title: { fontSize: 28, fontWeight: '800', color: '#1b1b1b', marginTop: 8 },
  subtitle: { fontSize: 14, color: '#777', marginTop: 4 },
  warningBox: { backgroundColor: '#fff3e0', borderRadius: 10, padding: 12, marginBottom: 20 },
  warningText: { color: '#8a5a00', fontSize: 13, lineHeight: 18 },
  form: { gap: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
  },
  button: { backgroundColor: '#2e7d32', borderRadius: 10, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkButton: { alignItems: 'center', paddingVertical: 10 },
  linkText: { color: '#2e7d32', fontWeight: '600' },
});
