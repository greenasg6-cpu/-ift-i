import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import { Field } from '../../lib/types';
import { getFields } from '../../lib/storage';

export default function FieldsScreen() {
  const [fields, setFields] = useState<Field[]>([]);

  useFocusEffect(
    useCallback(() => {
      getFields().then(setFields);
    }, [])
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={fields}
        keyExtractor={(f) => f.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Henüz tarla eklemedin.</Text>
            <Text style={styles.emptySubtext}>Başlamak için aşağıdaki + butonuna dokun.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Link href={`/field/${item.id}`} asChild>
            <Pressable style={styles.card}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              {!!item.location && <Text style={styles.cardSubtitle}>{item.location}</Text>}
              <Text style={styles.cardMeta}>
                {item.sizeDecare ? `${item.sizeDecare} dekar · ` : ''}
                {item.crops.length} ürün
              </Text>
            </Pressable>
          </Link>
        )}
      />
      <Link href="/field/new" asChild>
        <Pressable style={styles.fab}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  empty: { alignItems: 'center', marginTop: 80, gap: 6 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#777' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: '#1b1b1b' },
  cardSubtitle: { fontSize: 14, color: '#666', marginTop: 2 },
  cardMeta: { fontSize: 13, color: '#2e7d32', marginTop: 6, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2e7d32',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
});
