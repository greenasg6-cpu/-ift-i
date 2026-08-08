import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { useAuth } from '../../lib/authContext';
import { createListing, deleteListing, Listing, subscribeListings } from '../../lib/marketplace';
import { moderateListingImage } from '../../lib/moderation';

export default function PazarScreen() {
  const { profile, configured } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [product, setProduct] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('kg');
  const [quantity, setQuantity] = useState('');
  const [city, setCity] = useState(profile?.city ?? '');
  const [description, setDescription] = useState('');
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoPreviewUri, setPhotoPreviewUri] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const unsub = subscribeListings(setListings);
    return unsub;
  }, [configured]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return listings;
    return listings.filter(
      (l) => l.product.toLowerCase().includes(term) || (l.city ?? '').toLowerCase().includes(term)
    );
  }, [listings, search]);

  async function handlePickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('İzin gerekli', 'Fotoğraf seçmek için galeri izni vermelisin.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (result.canceled || !result.assets[0]) return;

    const manipulated = await ImageManipulator.manipulateAsync(
      result.assets[0].uri,
      [{ resize: { width: 640 } }],
      { compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    setPhotoBase64(manipulated.base64 ?? null);
    setPhotoPreviewUri(manipulated.uri);
  }

  async function handlePublish() {
    const priceValue = Number(price.replace(',', '.'));
    if (!product.trim() || !price || Number.isNaN(priceValue)) {
      Alert.alert('Eksik bilgi', 'Ürün adı ve geçerli bir fiyat gir.');
      return;
    }
    if (!profile) return;

    setPublishing(true);
    try {
      let imageUrl: string | undefined;
      if (photoBase64) {
        const moderation = await moderateListingImage(photoBase64, product.trim());
        if (!moderation.approved) {
          Alert.alert('Fotoğraf reddedildi', moderation.reason || 'Bu fotoğraf ürün ilanı için uygun görünmüyor.');
          setPublishing(false);
          return;
        }
        imageUrl = `data:image/jpeg;base64,${photoBase64}`;
      }

      await createListing({
        sellerId: profile.uid,
        sellerUsername: profile.username,
        sellerPhone: profile.phone,
        product: product.trim(),
        price: priceValue,
        unit: unit.trim() || 'kg',
        quantity: quantity ? Number(quantity) : undefined,
        city: city.trim() || undefined,
        description: description.trim() || undefined,
        imageUrl,
        status: 'approved',
      });
      setProduct('');
      setPrice('');
      setQuantity('');
      setDescription('');
      setPhotoBase64(null);
      setPhotoPreviewUri(null);
      setShowForm(false);
    } catch (e: any) {
      Alert.alert('Hata', e?.message ?? 'İlan yayınlanamadı.');
    } finally {
      setPublishing(false);
    }
  }

  function handleContact(listing: Listing) {
    if (listing.sellerPhone) {
      Linking.openURL(`tel:${listing.sellerPhone}`);
    } else {
      Alert.alert('İletişim bilgisi yok', `${listing.sellerUsername} kullanıcısı telefon numarası paylaşmamış.`);
    }
  }

  function handleDelete(listing: Listing) {
    Alert.alert('İlanı kaldır', `"${listing.product}" ilanını kaldırmak istiyor musun?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: () => deleteListing(listing.id) },
    ]);
  }

  if (!configured) {
    return (
      <View style={styles.center}>
        <Text style={styles.configTitle}>Pazar Yeri henüz aktif değil</Text>
        <Text style={styles.configText}>
          Bu özellik Türkiye genelinde alıcı ve satıcıları buluşturmak için bulut bağlantısı gerektiriyor. Firebase
          yapılandırması tamamlanınca burada canlı ilanları göreceksin.
        </Text>
      </View>
    );
  }

  const canSell = Boolean(profile);

  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Ürün veya şehir ara..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10 }}
        ListHeaderComponent={
          canSell && showForm ? (
            <ScrollView style={styles.form} contentContainerStyle={{ gap: 10 }}>
              <TextInput style={styles.input} placeholder="Ürün adı (Örn. Domates)" value={product} onChangeText={setProduct} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[styles.input, { flex: 2 }]} placeholder="Fiyat (₺)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
                <TextInput style={[styles.input, { flex: 1 }]} placeholder="Birim" value={unit} onChangeText={setUnit} />
              </View>
              <TextInput style={styles.input} placeholder="Miktar (opsiyonel)" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
              <TextInput style={styles.input} placeholder="Şehir" value={city} onChangeText={setCity} />
              <TextInput style={styles.input} placeholder="Açıklama (opsiyonel)" value={description} onChangeText={setDescription} multiline />

              <Pressable style={styles.photoButton} onPress={handlePickPhoto}>
                <Text style={styles.photoButtonText}>{photoPreviewUri ? '📷 Fotoğrafı Değiştir' : '📷 Fotoğraf Ekle'}</Text>
              </Pressable>
              {photoPreviewUri && <Image source={{ uri: photoPreviewUri }} style={styles.photoPreview} />}
              <Text style={styles.moderationNote}>Yüklenen fotoğraf yayınlanmadan önce yapay zeka ile otomatik kontrol edilir.</Text>

              <Pressable style={styles.publishButton} onPress={handlePublish} disabled={publishing}>
                {publishing ? <ActivityIndicator color="#fff" /> : <Text style={styles.publishButtonText}>İlanı Yayınla</Text>}
              </Pressable>
            </ScrollView>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>Henüz ilan yok.</Text>
            <Text style={styles.emptySubtext}>
              {canSell ? 'İlk ilanı sen yayınla!' : 'Satıcılar ilan yayınladıkça burada görünecek.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            {!!item.imageUrl && <Image source={{ uri: item.imageUrl }} style={styles.cardImage} />}
            <View style={styles.cardHeader}>
              <Text style={styles.productName}>{item.product}</Text>
              <Text style={styles.price}>
                {item.price.toLocaleString('tr-TR')} ₺/{item.unit}
              </Text>
            </View>
            <Text style={styles.sellerLine}>
              👤 {item.sellerUsername}
              {item.city ? ` · 📍 ${item.city}` : ''}
              {item.quantity ? ` · ${item.quantity} ${item.unit} mevcut` : ''}
            </Text>
            {!!item.description && <Text style={styles.description}>{item.description}</Text>}
            <View style={styles.cardActions}>
              <Pressable style={styles.contactButton} onPress={() => handleContact(item)}>
                <Text style={styles.contactButtonText}>📞 İletişime Geç</Text>
              </Pressable>
              {(profile?.uid === item.sellerId || profile?.role === 'admin') && (
                <Pressable onPress={() => handleDelete(item)}>
                  <Text style={styles.deleteText}>Kaldır</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      />

      {canSell && (
        <Pressable style={styles.fab} onPress={() => setShowForm((v) => !v)}>
          <Text style={styles.fabText}>{showForm ? '✕' : '+'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  configTitle: { fontSize: 17, fontWeight: '700', color: '#333', textAlign: 'center' },
  configText: { fontSize: 14, color: '#777', textAlign: 'center', lineHeight: 20 },
  searchBar: { padding: 16, paddingBottom: 4, backgroundColor: '#f4f6f4' },
  searchInput: { backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, borderWidth: 1, borderColor: '#e0e0e0' },
  form: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 14, maxHeight: 560 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  photoButton: { borderWidth: 1.5, borderColor: '#2e7d32', borderStyle: 'dashed', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  photoButtonText: { color: '#2e7d32', fontWeight: '700', fontSize: 13 },
  photoPreview: { width: '100%', height: 160, borderRadius: 10 },
  moderationNote: { fontSize: 11, color: '#999', textAlign: 'center' },
  publishButton: { backgroundColor: '#2e7d32', borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  publishButtonText: { color: '#fff', fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 40, gap: 6 },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#333' },
  emptySubtext: { fontSize: 14, color: '#777' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 6 },
  cardImage: { width: '100%', height: 160, borderRadius: 10, marginBottom: 4 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productName: { fontSize: 17, fontWeight: '700', color: '#1b1b1b' },
  price: { fontSize: 16, fontWeight: '800', color: '#2e7d32' },
  sellerLine: { fontSize: 13, color: '#666' },
  description: { fontSize: 13, color: '#444', marginTop: 2 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
  contactButton: { backgroundColor: '#e8f5e9', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 14 },
  contactButtonText: { color: '#2e7d32', fontWeight: '700', fontSize: 13 },
  deleteText: { color: '#c62828', fontSize: 13, fontWeight: '600' },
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
