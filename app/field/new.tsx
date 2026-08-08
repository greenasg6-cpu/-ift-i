import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { addField } from '../../lib/storage';

export default function NewFieldScreen() {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [size, setSize] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);

  async function handleUseCurrentLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin gerekli', 'Konumu kullanabilmek için izin vermelisin.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      if (!location.trim()) {
        try {
          const places = await Location.reverseGeocodeAsync(position.coords);
          const place = places[0];
          if (place) {
            const label = [place.district, place.city ?? place.region].filter(Boolean).join(', ');
            if (label) setLocation(label);
          }
        } catch {
          // ignore reverse geocode failure
        }
      }
    } catch {
      Alert.alert('Hata', 'Konum alınamadı. Konum servislerinin açık olduğundan emin ol.');
    } finally {
      setLocating(false);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Eksik bilgi', 'Tarla adı gerekli.');
      return;
    }
    await addField({
      name: name.trim(),
      location: location.trim() || undefined,
      sizeDecare: size ? Number(size) : undefined,
      latitude: coords?.latitude,
      longitude: coords?.longitude,
    });
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View>
        <Text style={styles.label}>Tarla Adı *</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Örn. Aşağı Bahçe" />
      </View>
      <View>
        <Text style={styles.label}>Konum</Text>
        <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Örn. Ceylanpınar" />
      </View>
      <Pressable style={styles.locationButton} onPress={handleUseCurrentLocation} disabled={locating}>
        {locating ? (
          <ActivityIndicator color="#2e7d32" />
        ) : (
          <Text style={styles.locationButtonText}>📍 {coords ? 'Konum Alındı ✓' : 'Şu Anki Konumu Kullan'}</Text>
        )}
      </Pressable>
      <View>
        <Text style={styles.label}>Büyüklük (dekar)</Text>
        <TextInput
          style={styles.input}
          value={size}
          onChangeText={setSize}
          placeholder="Örn. 25"
          keyboardType="numeric"
        />
      </View>
      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveButtonText}>Kaydet</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  locationButton: {
    borderWidth: 1.5,
    borderColor: '#2e7d32',
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  locationButtonText: { color: '#2e7d32', fontWeight: '700' },
  saveButton: {
    backgroundColor: '#2e7d32',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
