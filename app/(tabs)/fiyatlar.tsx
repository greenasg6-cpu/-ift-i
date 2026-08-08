import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { PriceEntry } from '../../lib/types';
import { addPrice, deletePrice, getPrices } from '../../lib/storage';

export default function FiyatlarScreen() {
  const [prices, setPrices] = useState<PriceEntry[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [product, setProduct] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');

  const load = useCallback(() => {
    getPrices().then(setPrices);
  }, []);

  useFocusEffect(load);

  const grouped = useMemo(() => {
    const byProduct = new Map<string, PriceEntry[]>();
    for (const p of prices) {
      const list = byProduct.get(p.product) ?? [];
      list.push(p);
      byProduct.set(p.product, list);
    }
    return Array.from(byProduct.entries()).map(([name, entries]) => ({ name, entries }));
  }, [prices]);

  async function handleAdd() {
    const value = Number(price.replace(',', '.'));
    if (!product.trim() || !price || Number.isNaN(value)) {
      Alert.alert('Eksik bilgi', 'Ürün adı ve geçerli bir fiyat gir.');
      return;
    }
    await addPrice({
      product: product.trim(),
      price: value,
      unit: unit.trim() || 'kg',
      date: new Date().toISOString(),
    });
    setProduct('');
    setPrice('');
    setShowForm(false);
    load();
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={grouped}
        keyExtractor={(g) => g.name}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Henüz fiyat kaydı yok.</Text>
            <Text style={styles.emptySubtext}>Sattığın/aldığın ürün fiyatlarını buradan takip et.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const latest = item.entries[0];
          const previous = item.entries[1];
          const trend =
            previous && latest.price !== previous.price
              ? latest.price > previous.price
                ? '📈'
                : '📉'
              : '';
          return (
            <View style={styles.groupCard}>
              <View style={styles.groupHeader}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.latestPrice}>
                  {latest.price.toLocaleString('tr-TR')} ₺/{latest.unit} {trend}
                </Text>
              </View>
              {item.entries.map((e) => (
                <View key={e.id} style={styles.entryRow}>
                  <Text style={styles.entryDate}>{new Date(e.date).toLocaleDateString('tr-TR')}</Text>
                  <Text style={styles.entryPrice}>
                    {e.price.toLocaleString('tr-TR')} ₺/{e.unit}
                  </Text>
                  <Pressable onPress={() => deletePrice(e.id).then(load)}>
                    <Text style={styles.deleteText}>Sil</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          );
        }}
        ListHeaderComponent={
          showForm ? (
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Ürün adı (Örn. Buğday)"
                value={product}
                onChangeText={setProduct}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.input, { flex: 2 }]}
                  placeholder="Fiyat (₺)"
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Birim (kg)" value={unit} onChangeText={setUnit} />
              </View>
              <Pressable style={styles.saveButton} onPress={handleAdd}>
                <Text style={styles.saveButtonText}>Kaydet</Text>
              </Pressable>
            </View>
          ) : null
        }
      />
      <Pressable style={styles.fab} onPress={() => setShowForm((v) => !v)}>
        <Text style={styles.fabText}>{showForm ? '✕' : '+'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  empty: { alignItems: 'center', marginTop: 60, gap: 6 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#777', textAlign: 'center', paddingHorizontal: 24 },
  form: { backgroundColor: '#fff', borderRadius: 12, padding: 16, gap: 10, marginBottom: 14 },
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
  groupCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  productName: { fontSize: 16, fontWeight: '700', color: '#1b1b1b' },
  latestPrice: { fontSize: 15, fontWeight: '700', color: '#2e7d32' },
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  entryDate: { fontSize: 12, color: '#777', flex: 1 },
  entryPrice: { fontSize: 13, color: '#333', flex: 1, textAlign: 'right' },
  deleteText: { fontSize: 12, color: '#c62828', marginLeft: 12 },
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
  fabText: { color: '#fff', fontSize: 24, lineHeight: 26 },
});
