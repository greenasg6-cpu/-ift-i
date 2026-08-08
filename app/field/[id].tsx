import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { Field, TaskType, TASK_TYPE_EMOJI, TASK_TYPE_LABELS } from '../../lib/types';
import {
  addCrop,
  addTask,
  deleteCrop,
  deleteField,
  deleteTask,
  getField,
  toggleCropHarvested,
  toggleTaskDone,
  updateFieldLocation,
} from '../../lib/storage';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('tr-TR');
}

const TASK_TYPES: TaskType[] = ['gubreleme', 'ilaclama', 'sulama', 'diger'];

export default function FieldDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [field, setField] = useState<Field | null>(null);

  const [showCropForm, setShowCropForm] = useState(false);
  const [cropName, setCropName] = useState('');
  const [plantedDate, setPlantedDate] = useState('');
  const [harvestDate, setHarvestDate] = useState('');

  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskType, setTaskType] = useState<TaskType>('gubreleme');
  const [taskDate, setTaskDate] = useState('');
  const [taskNotes, setTaskNotes] = useState('');

  const [locating, setLocating] = useState(false);

  const load = useCallback(() => {
    if (id) getField(id).then((f) => setField(f ?? null));
  }, [id]);

  useFocusEffect(load);

  async function handleAddCrop() {
    if (!cropName.trim() || !plantedDate || !harvestDate) {
      Alert.alert('Eksik bilgi', 'Ürün adı, ekim ve hasat tarihi gerekli (GG.AA.YYYY).');
      return;
    }
    const planted = parseTrDate(plantedDate);
    const harvest = parseTrDate(harvestDate);
    if (!planted || !harvest) {
      Alert.alert('Geçersiz tarih', 'Tarihleri GG.AA.YYYY formatında gir. Örn. 15.04.2026');
      return;
    }
    await addCrop(id, {
      name: cropName.trim(),
      plantedDate: planted.toISOString(),
      expectedHarvestDate: harvest.toISOString(),
    });
    setCropName('');
    setPlantedDate('');
    setHarvestDate('');
    setShowCropForm(false);
    load();
  }

  async function handleAddTask() {
    if (!taskDate) {
      Alert.alert('Eksik bilgi', 'İşlem tarihi gerekli (GG.AA.YYYY).');
      return;
    }
    const date = parseTrDate(taskDate);
    if (!date) {
      Alert.alert('Geçersiz tarih', 'Tarihi GG.AA.YYYY formatında gir. Örn. 20.05.2026');
      return;
    }
    await addTask(id, { type: taskType, date: date.toISOString(), notes: taskNotes.trim() || undefined });
    setTaskDate('');
    setTaskNotes('');
    setShowTaskForm(false);
    load();
  }

  async function handleUseCurrentLocation() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin gerekli', 'Konumu kullanabilmek için izin vermelisin.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      let label = field?.location;
      try {
        const places = await Location.reverseGeocodeAsync(position.coords);
        const place = places[0];
        if (place) label = [place.district, place.city ?? place.region].filter(Boolean).join(', ') || label;
      } catch {
        // ignore
      }
      await updateFieldLocation(id, { location: label, latitude: position.coords.latitude, longitude: position.coords.longitude });
      load();
    } catch {
      Alert.alert('Hata', 'Konum alınamadı. Konum servislerinin açık olduğundan emin ol.');
    } finally {
      setLocating(false);
    }
  }

  function handleDeleteField() {
    Alert.alert('Tarlayı sil', `"${field?.name}" tarlasını silmek istediğine emin misin?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await deleteField(id);
          router.back();
        },
      },
    ]);
  }

  if (!field) return null;

  const pendingTasks = (field.tasks ?? []).filter((t) => !t.done);
  const doneTasks = (field.tasks ?? []).filter((t) => t.done);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={styles.headerCard}>
        <Text style={styles.title}>{field.name}</Text>
        {!!field.location && <Text style={styles.subtitle}>📍 {field.location}</Text>}
        {!!field.sizeDecare && <Text style={styles.subtitle}>{field.sizeDecare} dekar</Text>}
        {field.latitude != null && <Text style={styles.coordsText}>✓ Konum kayıtlı — hava durumu bu tarlaya özel gösterilecek</Text>}
        <Pressable style={styles.locationButton} onPress={handleUseCurrentLocation} disabled={locating}>
          {locating ? (
            <ActivityIndicator color="#2e7d32" />
          ) : (
            <Text style={styles.locationButtonText}>📍 {field.latitude != null ? 'Konumu Güncelle' : 'Şu Anki Konumu Kaydet'}</Text>
          )}
        </Pressable>
      </View>

      <View>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Ürünler</Text>
          <Pressable onPress={() => setShowCropForm((v) => !v)}>
            <Text style={styles.link}>{showCropForm ? 'Kapat' : '+ Ürün Ekle'}</Text>
          </Pressable>
        </View>

        {showCropForm && (
          <View style={styles.form}>
            <TextInput style={styles.input} placeholder="Ürün adı (Örn. Buğday)" value={cropName} onChangeText={setCropName} />
            <TextInput style={styles.input} placeholder="Ekim tarihi (GG.AA.YYYY)" value={plantedDate} onChangeText={setPlantedDate} />
            <TextInput style={styles.input} placeholder="Tahmini hasat tarihi (GG.AA.YYYY)" value={harvestDate} onChangeText={setHarvestDate} />
            <Pressable style={styles.saveButton} onPress={handleAddCrop}>
              <Text style={styles.saveButtonText}>Ekle</Text>
            </Pressable>
          </View>
        )}

        {field.crops.length === 0 && !showCropForm && <Text style={styles.emptyText}>Henüz ürün eklenmedi.</Text>}

        {field.crops.map((crop) => (
          <View key={crop.id} style={[styles.cropCard, crop.harvested && styles.cropCardDone]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cropName}>{crop.name}</Text>
              <Text style={styles.cropDates}>
                Ekim: {formatDate(crop.plantedDate)} · Hasat: {formatDate(crop.expectedHarvestDate)}
              </Text>
            </View>
            <Pressable onPress={() => toggleCropHarvested(id, crop.id).then(load)}>
              <Text style={styles.smallAction}>{crop.harvested ? '↺ Geri al' : '✓ Hasat edildi'}</Text>
            </Pressable>
            <Pressable onPress={() => deleteCrop(id, crop.id).then(load)}>
              <Text style={[styles.smallAction, styles.deleteAction]}>Sil</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Gübreleme / İlaçlama / Sulama</Text>
          <Pressable onPress={() => setShowTaskForm((v) => !v)}>
            <Text style={styles.link}>{showTaskForm ? 'Kapat' : '+ İşlem Ekle'}</Text>
          </Pressable>
        </View>

        {showTaskForm && (
          <View style={styles.form}>
            <View style={styles.taskTypeRow}>
              {TASK_TYPES.map((t) => (
                <Pressable
                  key={t}
                  style={[styles.taskTypeChip, taskType === t && styles.taskTypeChipActive]}
                  onPress={() => setTaskType(t)}
                >
                  <Text style={styles.taskTypeEmoji}>{TASK_TYPE_EMOJI[t]}</Text>
                  <Text style={[styles.taskTypeLabel, taskType === t && styles.taskTypeLabelActive]}>{TASK_TYPE_LABELS[t]}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="Tarih (GG.AA.YYYY)" value={taskDate} onChangeText={setTaskDate} />
            <TextInput style={styles.input} placeholder="Not (opsiyonel)" value={taskNotes} onChangeText={setTaskNotes} />
            <Pressable style={styles.saveButton} onPress={handleAddTask}>
              <Text style={styles.saveButtonText}>Ekle</Text>
            </Pressable>
          </View>
        )}

        {pendingTasks.length === 0 && !showTaskForm && <Text style={styles.emptyText}>Planlanan işlem yok.</Text>}

        {pendingTasks.map((task) => (
          <View key={task.id} style={styles.taskCard}>
            <Text style={styles.taskEmoji}>{TASK_TYPE_EMOJI[task.type]}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.taskType}>{TASK_TYPE_LABELS[task.type]}</Text>
              <Text style={styles.taskDate}>{formatDate(task.date)}{task.notes ? ` · ${task.notes}` : ''}</Text>
            </View>
            <Pressable onPress={() => toggleTaskDone(id, task.id).then(load)}>
              <Text style={styles.smallAction}>✓ Tamamlandı</Text>
            </Pressable>
            <Pressable onPress={() => deleteTask(id, task.id).then(load)}>
              <Text style={[styles.smallAction, styles.deleteAction]}>Sil</Text>
            </Pressable>
          </View>
        ))}

        {doneTasks.length > 0 && (
          <Text style={styles.doneSummary}>{doneTasks.length} işlem tamamlandı</Text>
        )}
      </View>

      <Pressable style={styles.deleteFieldButton} onPress={handleDeleteField}>
        <Text style={styles.deleteFieldText}>Tarlayı Sil</Text>
      </Pressable>
    </ScrollView>
  );
}

function parseTrDate(input: string): Date | null {
  const match = input.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(date.getTime()) ? null : date;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  headerCard: { backgroundColor: '#f4f6f4', borderRadius: 12, padding: 16, gap: 8 },
  title: { fontSize: 22, fontWeight: '700', color: '#1b1b1b' },
  subtitle: { fontSize: 14, color: '#666', marginTop: 4 },
  coordsText: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },
  locationButton: {
    borderWidth: 1.5,
    borderColor: '#2e7d32',
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  locationButtonText: { color: '#2e7d32', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1b1b1b' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { color: '#2e7d32', fontWeight: '600' },
  emptyText: { color: '#777', marginTop: 12 },
  form: { gap: 10, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
  },
  saveButton: { backgroundColor: '#2e7d32', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: '700' },
  cropCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  cropCardDone: { opacity: 0.5 },
  cropName: { fontSize: 15, fontWeight: '700', color: '#1b1b1b' },
  cropDates: { fontSize: 12, color: '#666', marginTop: 2 },
  smallAction: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },
  deleteAction: { color: '#c62828' },
  taskTypeRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  taskTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1.5,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  taskTypeChipActive: { borderColor: '#2e7d32', backgroundColor: '#e8f5e9' },
  taskTypeEmoji: { fontSize: 14 },
  taskTypeLabel: { fontSize: 12, color: '#666', fontWeight: '600' },
  taskTypeLabelActive: { color: '#2e7d32' },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f9f9f9',
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
  },
  taskEmoji: { fontSize: 20 },
  taskType: { fontSize: 15, fontWeight: '700', color: '#1b1b1b' },
  taskDate: { fontSize: 12, color: '#666', marginTop: 2 },
  doneSummary: { fontSize: 12, color: '#999', marginTop: 10, textAlign: 'center' },
  deleteFieldButton: { alignItems: 'center', paddingVertical: 14, marginTop: 8 },
  deleteFieldText: { color: '#c62828', fontWeight: '600' },
});
