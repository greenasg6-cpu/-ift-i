import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Crop, Field, FieldTask, TASK_TYPE_EMOJI, TASK_TYPE_LABELS } from '../../lib/types';
import { getUpcomingHarvests, getUpcomingTasks } from '../../lib/storage';

type AgendaItem =
  | { kind: 'harvest'; date: string; field: Field; crop: Crop }
  | { kind: 'task'; date: string; field: Field; task: FieldTask };

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export default function TakvimScreen() {
  const [harvests, setHarvests] = useState<{ field: Field; crop: Crop }[]>([]);
  const [tasks, setTasks] = useState<{ field: Field; task: FieldTask }[]>([]);

  const load = useCallback(() => {
    getUpcomingHarvests().then(setHarvests);
    getUpcomingTasks().then(setTasks);
  }, []);

  useFocusEffect(load);

  const items = useMemo<AgendaItem[]>(() => {
    const harvestItems: AgendaItem[] = harvests.map((h) => ({
      kind: 'harvest',
      date: h.crop.expectedHarvestDate,
      field: h.field,
      crop: h.crop,
    }));
    const taskItems: AgendaItem[] = tasks.map((t) => ({
      kind: 'task',
      date: t.task.date,
      field: t.field,
      task: t.task,
    }));
    return [...harvestItems, ...taskItems].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [harvests, tasks]);

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'harvest' ? `h-${i.crop.id}` : `t-${i.task.id}`)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Yaklaşan bir şey yok.</Text>
            <Text style={styles.emptySubtext}>Tarlalarına ürün ve işlem ekleyince burada görünecek.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const days = daysUntil(item.date);
          const overdue = days < 0;
          if (item.kind === 'harvest') {
            return (
              <View style={[styles.card, overdue && styles.cardOverdue]}>
                <Text style={styles.cardIcon}>🌾</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{item.crop.name} — Hasat</Text>
                  <Text style={styles.fieldName}>{item.field.name}</Text>
                </View>
                <Text style={[styles.days, overdue && styles.daysOverdue]}>{formatDays(days)}</Text>
              </View>
            );
          }
          return (
            <View style={[styles.card, overdue && styles.cardOverdue]}>
              <Text style={styles.cardIcon}>{TASK_TYPE_EMOJI[item.task.type]}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{TASK_TYPE_LABELS[item.task.type]}</Text>
                <Text style={styles.fieldName}>
                  {item.field.name}
                  {item.task.notes ? ` · ${item.task.notes}` : ''}
                </Text>
              </View>
              <Text style={[styles.days, overdue && styles.daysOverdue]}>{formatDays(days)}</Text>
            </View>
          );
        }}
      />
    </View>
  );
}

function formatDays(days: number): string {
  if (days < 0) return `${Math.abs(days)} gün gecikti`;
  if (days === 0) return 'Bugün';
  return `${days} gün kaldı`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  empty: { alignItems: 'center', marginTop: 80, gap: 6 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#777' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#2e7d32',
  },
  cardOverdue: { borderLeftColor: '#c62828' },
  cardIcon: { fontSize: 22 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#1b1b1b' },
  fieldName: { fontSize: 13, color: '#666', marginTop: 2 },
  days: { fontSize: 12, color: '#2e7d32', fontWeight: '700' },
  daysOverdue: { color: '#c62828' },
});
