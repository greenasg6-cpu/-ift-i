import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth, UserProfile } from '../../lib/authContext';
import { deleteListing, Listing, subscribeAllListingsForAdmin, fetchAllUsersOnce } from '../../lib/marketplace';
import { setUserBanned } from '../../lib/admin';

type Tab = 'users' | 'listings';

export default function AdminScreen() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);

  const loadUsers = useCallback(() => {
    fetchAllUsersOnce().then((u) => setUsers(u as UserProfile[]));
  }, []);

  useFocusEffect(loadUsers);

  useEffect(() => {
    const unsub = subscribeAllListingsForAdmin(setListings);
    return unsub;
  }, []);

  if (profile?.role !== 'admin') {
    return (
      <View style={styles.center}>
        <Text style={styles.deniedText}>Bu sayfaya erişim yetkin yok.</Text>
      </View>
    );
  }

  async function handleToggleBan(u: UserProfile) {
    const next = !u.banned;
    Alert.alert(
      next ? 'Kullanıcıyı engelle' : 'Engeli kaldır',
      `"${u.username}" kullanıcısını ${next ? 'engellemek' : 'engelini kaldırmak'} istediğine emin misin?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: next ? 'Engelle' : 'Kaldır',
          style: next ? 'destructive' : 'default',
          onPress: async () => {
            await setUserBanned(u.uid, next);
            loadUsers();
          },
        },
      ]
    );
  }

  function handleDeleteListing(listing: Listing) {
    Alert.alert('İlanı kaldır', `"${listing.product}" ilanını kaldırmak istiyor musun?`, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Kaldır', style: 'destructive', onPress: () => deleteListing(listing.id) },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabRow}>
        <Pressable style={[styles.tabChip, tab === 'users' && styles.tabChipActive]} onPress={() => setTab('users')}>
          <Text style={[styles.tabChipText, tab === 'users' && styles.tabChipTextActive]}>👥 Kullanıcılar</Text>
        </Pressable>
        <Pressable style={[styles.tabChip, tab === 'listings' && styles.tabChipActive]} onPress={() => setTab('listings')}>
          <Text style={[styles.tabChipText, tab === 'listings' && styles.tabChipTextActive]}>🛒 İlanlar</Text>
        </Pressable>
      </View>

      {tab === 'users' ? (
        <FlatList
          data={users}
          keyExtractor={(u) => u.uid}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => (
            <View style={[styles.card, item.banned && styles.cardBanned]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.username}>{item.username}</Text>
                <Text style={styles.meta}>
                  {item.role} {item.city ? `· ${item.city}` : ''} {item.banned ? '· ENGELLİ' : ''}
                </Text>
              </View>
              {item.role !== 'admin' && (
                <Pressable style={[styles.banButton, item.banned && styles.unbanButton]} onPress={() => handleToggleBan(item)}>
                  <Text style={styles.banButtonText}>{item.banned ? 'Kaldır' : 'Engelle'}</Text>
                </Pressable>
              )}
            </View>
          )}
        />
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(l) => l.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.username}>{item.product}</Text>
                <Text style={styles.meta}>
                  {item.sellerUsername} · {item.price.toLocaleString('tr-TR')} ₺/{item.unit}
                </Text>
              </View>
              <Pressable style={styles.banButton} onPress={() => handleDeleteListing(item)}>
                <Text style={styles.banButtonText}>Kaldır</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f4' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  deniedText: { color: '#c62828', fontWeight: '600' },
  tabRow: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4 },
  tabChip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  tabChipActive: { backgroundColor: '#2e7d32', borderColor: '#2e7d32' },
  tabChipText: { fontWeight: '700', color: '#333', fontSize: 13 },
  tabChipTextActive: { color: '#fff' },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 10 },
  cardBanned: { opacity: 0.6 },
  username: { fontSize: 15, fontWeight: '700', color: '#1b1b1b' },
  meta: { fontSize: 12, color: '#777', marginTop: 2 },
  banButton: { backgroundColor: '#c62828', borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 },
  unbanButton: { backgroundColor: '#2e7d32' },
  banButtonText: { color: '#fff', fontWeight: '700', fontSize: 12 },
});
