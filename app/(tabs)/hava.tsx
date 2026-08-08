import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { buildFarmAdvice, fetchWeather, weatherDescription, weatherEmoji, WeatherData } from '../../lib/weather';
import { getFields } from '../../lib/storage';
import { Field } from '../../lib/types';

const DEVICE_OPTION_ID = '__device__';

export default function HavaScreen() {
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedId, setSelectedId] = useState<string>(DEVICE_OPTION_ID);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      getFields().then(setFields);
    }, [])
  );

  const load = useCallback(
    async (targetId: string) => {
      setLoading(true);
      setError(null);
      try {
        const targetField = fields.find((f) => f.id === targetId);

        if (targetField?.latitude != null && targetField.longitude != null) {
          const data = await fetchWeather(targetField.latitude, targetField.longitude, targetField.location || targetField.name);
          setWeather(data);
          setLoading(false);
          return;
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Konum izni verilmedi. Hava durumu için konum izni gerekli.');
          setLoading(false);
          return;
        }
        const position = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = position.coords;

        let cityName = targetField ? targetField.name : 'Konumun';
        try {
          const places = await Location.reverseGeocodeAsync({ latitude, longitude });
          if (places[0]) {
            cityName = places[0].district || places[0].city || places[0].region || cityName;
          }
        } catch {
          // reverse geocode failed, keep default name
        }

        const data = await fetchWeather(latitude, longitude, cityName);
        setWeather(data);
      } catch (e) {
        setError('Hava durumu bilgisi alınamadı. İnternet bağlantını kontrol et.');
      } finally {
        setLoading(false);
      }
    },
    [fields]
  );

  useEffect(() => {
    load(selectedId);
  }, [selectedId, fields.length]);

  if (loading && !weather) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2e7d32" />
        <Text style={styles.loadingText}>Hava durumu alınıyor...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={() => load(selectedId)}>
          <Text style={styles.retryButtonText}>Tekrar Dene</Text>
        </Pressable>
      </View>
    );
  }

  if (!weather) return null;

  const advice = buildFarmAdvice(weather);

  return (
    <View style={{ flex: 1, backgroundColor: '#f4f6f4' }}>
      {fields.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.selectorBar} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
          <Pressable style={[styles.chip, selectedId === DEVICE_OPTION_ID && styles.chipActive]} onPress={() => setSelectedId(DEVICE_OPTION_ID)}>
            <Text style={[styles.chipText, selectedId === DEVICE_OPTION_ID && styles.chipTextActive]}>📍 Bulunduğum Yer</Text>
          </Pressable>
          {fields.map((f) => (
            <Pressable key={f.id} style={[styles.chip, selectedId === f.id && styles.chipActive]} onPress={() => setSelectedId(f.id)}>
              <Text style={[styles.chipText, selectedId === f.id && styles.chipTextActive]}>🌾 {f.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <ScrollView
        style={styles.container}
        contentContainerStyle={{ padding: 16, gap: 16 }}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load(selectedId)} colors={['#2e7d32']} />}
      >
        <View style={styles.currentCard}>
          <Text style={styles.cityName}>{weather.cityName}</Text>
          <Text style={styles.currentEmoji}>{weatherEmoji(weather.currentWeatherCode)}</Text>
          <Text style={styles.currentTemp}>{Math.round(weather.currentTemp)}°C</Text>
          <Text style={styles.currentDesc}>{weatherDescription(weather.currentWeatherCode)}</Text>
          <View style={styles.currentMetaRow}>
            <Text style={styles.currentMeta}>💧 %{weather.currentHumidity}</Text>
            <Text style={styles.currentMeta}>💨 {Math.round(weather.currentWindSpeed)} km/s</Text>
          </View>
        </View>

        <View>
          <Text style={styles.sectionTitle}>Tarım Tavsiyeleri</Text>
          {advice.map((a, i) => (
            <View key={i} style={styles.adviceCard}>
              <Text style={styles.adviceText}>{a}</Text>
            </View>
          ))}
        </View>

        <View>
          <Text style={styles.sectionTitle}>7 Günlük Tahmin</Text>
          {weather.daily.map((d) => (
            <View key={d.date} style={styles.dayRow}>
              <Text style={styles.dayName}>
                {new Date(d.date).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })}
              </Text>
              <Text style={styles.dayEmoji}>{weatherEmoji(d.weatherCode)}</Text>
              <Text style={styles.dayTemp}>
                {Math.round(d.tempMin)}° / {Math.round(d.tempMax)}°
              </Text>
              <Text style={styles.dayRain}>{d.precipitation > 0 ? `${Math.round(d.precipitation)}mm` : '-'}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  selectorBar: { paddingVertical: 10, backgroundColor: '#f4f6f4' },
  chip: { backgroundColor: '#fff', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: '#ddd' },
  chipActive: { backgroundColor: '#2e7d32', borderColor: '#2e7d32' },
  chipText: { fontSize: 13, color: '#333', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  loadingText: { color: '#666' },
  errorText: { color: '#c62828', textAlign: 'center', fontSize: 15 },
  retryButton: { backgroundColor: '#2e7d32', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  retryButtonText: { color: '#fff', fontWeight: '700' },
  currentCard: {
    backgroundColor: '#2e7d32',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  cityName: { color: '#e8f5e9', fontSize: 16, fontWeight: '600' },
  currentEmoji: { fontSize: 56, marginTop: 8 },
  currentTemp: { color: '#fff', fontSize: 44, fontWeight: '800' },
  currentDesc: { color: '#e8f5e9', fontSize: 15, marginTop: 2 },
  currentMetaRow: { flexDirection: 'row', gap: 20, marginTop: 12 },
  currentMeta: { color: '#e8f5e9', fontSize: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1b1b1b', marginBottom: 10 },
  adviceCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f9a825',
  },
  adviceText: { fontSize: 14, color: '#333', lineHeight: 20 },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
    gap: 8,
  },
  dayName: { flex: 2, fontSize: 13, color: '#333', fontWeight: '600' },
  dayEmoji: { flex: 1, fontSize: 18, textAlign: 'center' },
  dayTemp: { flex: 2, fontSize: 13, color: '#333', textAlign: 'right' },
  dayRain: { flex: 1, fontSize: 12, color: '#2e7d32', textAlign: 'right' },
});
