import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '../../lib/authContext';
import { moderateUsername, passwordStrengthError, phoneError } from '../../lib/moderation';
import { TURKISH_CITIES } from '../../lib/turkishCities';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordError = password ? passwordStrengthError(password) : null;
  const phoneErr = phoneError(phone);

  const filteredCities = useMemo(() => {
    const term = citySearch.trim().toLocaleLowerCase('tr-TR');
    if (!term) return TURKISH_CITIES;
    return TURKISH_CITIES.filter((c) => c.toLocaleLowerCase('tr-TR').includes(term));
  }, [citySearch]);

  async function handleRegister() {
    if (!username.trim() || !password) {
      Alert.alert('Eksik bilgi', 'Kullanıcı adı ve şifre gerekli.');
      return;
    }
    const pwErr = passwordStrengthError(password);
    if (pwErr) {
      Alert.alert('Zayıf şifre', pwErr);
      return;
    }
    const phErr = phoneError(phone);
    if (phErr) {
      Alert.alert('Geçersiz telefon', phErr);
      return;
    }
    if (city && !TURKISH_CITIES.includes(city as any)) {
      Alert.alert('Geçersiz şehir', 'Lütfen listeden bir şehir seç.');
      return;
    }

    setLoading(true);
    try {
      const moderation = await moderateUsername(username.trim());
      if (!moderation.approved) {
        Alert.alert('Kullanıcı adı reddedildi', moderation.reason || 'Bu kullanıcı adı kullanılamaz.');
        setLoading(false);
        return;
      }

      await signUp({ username, password, role: 'ikisi', phone: phone.trim() || undefined, city: city.trim() || undefined });
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Kayıt başarısız', e?.message ?? 'Bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 14 }}>
        <Text style={styles.title}>Hesap Oluştur</Text>
        <Text style={styles.subtitle}>Türkiye'nin dört bir yanındaki çiftçilerle bağlan</Text>

        <TextInput
          style={styles.input}
          placeholder="Kullanıcı adı"
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />

        <View>
          <TextInput
            style={styles.input}
            placeholder="Şifre (en az 8 karakter, büyük/küçük harf + rakam)"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          {!!passwordError && <Text style={styles.errorText}>{passwordError}</Text>}
        </View>

        <View>
          <TextInput
            style={styles.input}
            placeholder="Telefon (opsiyonel, Örn. 5xxxxxxxxx)"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/[^\d]/g, '').slice(0, 11))}
            maxLength={11}
          />
          {!!phoneErr && <Text style={styles.errorText}>{phoneErr}</Text>}
        </View>

        <Pressable style={styles.input} onPress={() => setCityPickerOpen(true)}>
          <Text style={{ fontSize: 15, color: city ? '#1b1b1b' : '#999' }}>{city || 'Şehir seç (opsiyonel)'}</Text>
        </Pressable>

        <Pressable style={styles.button} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Kayıt Ol</Text>}
        </Pressable>
        <Link href="/(auth)/login" asChild>
          <Pressable style={styles.linkButton}>
            <Text style={styles.linkText}>Zaten hesabın var mı? Giriş yap</Text>
          </Pressable>
        </Link>
      </ScrollView>

      <Modal visible={cityPickerOpen} animationType="slide" onRequestClose={() => setCityPickerOpen(false)}>
        <View style={styles.modalContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Şehir ara..."
            value={citySearch}
            onChangeText={setCitySearch}
            autoFocus
          />
          <FlatList
            data={filteredCities}
            keyExtractor={(c) => c}
            renderItem={({ item }) => (
              <Pressable
                style={styles.cityRow}
                onPress={() => {
                  setCity(item);
                  setCityPickerOpen(false);
                  setCitySearch('');
                }}
              >
                <Text style={styles.cityRowText}>{item}</Text>
              </Pressable>
            )}
          />
          <Pressable style={styles.closeButton} onPress={() => setCityPickerOpen(false)}>
            <Text style={styles.closeButtonText}>Kapat</Text>
          </Pressable>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: '800', color: '#1b1b1b', marginTop: 12 },
  subtitle: { fontSize: 14, color: '#777', marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    justifyContent: 'center',
  },
  errorText: { color: '#c62828', fontSize: 12, marginTop: 4 },
  button: { backgroundColor: '#2e7d32', borderRadius: 10, paddingVertical: 15, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkButton: { alignItems: 'center', paddingVertical: 10 },
  linkText: { color: '#2e7d32', fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: '#fff', paddingTop: 60, paddingHorizontal: 16 },
  searchInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  cityRow: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  cityRowText: { fontSize: 16, color: '#1b1b1b' },
  closeButton: { paddingVertical: 16, alignItems: 'center' },
  closeButtonText: { color: '#c62828', fontWeight: '700', fontSize: 15 },
});
