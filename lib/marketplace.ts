import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';
import { ListingStatus } from './types';

export type Listing = {
  id: string;
  sellerId: string;
  sellerUsername: string;
  sellerPhone?: string;
  product: string;
  price: number;
  unit: string;
  quantity?: number;
  city?: string;
  description?: string;
  imageUrl?: string;
  status: ListingStatus;
  createdAt: number;
};

function mapDoc(d: any): Listing {
  const data = d.data();
  const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
  return {
    id: d.id,
    sellerId: data.sellerId,
    sellerUsername: data.sellerUsername,
    sellerPhone: data.sellerPhone,
    product: data.product,
    price: data.price,
    unit: data.unit,
    quantity: data.quantity,
    city: data.city,
    description: data.description,
    imageUrl: data.imageUrl,
    status: data.status ?? 'approved',
    createdAt,
  };
}

export function subscribeListings(onData: (listings: Listing[]) => void): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'listings'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map(mapDoc).filter((l) => l.status === 'approved'));
  });
}

export function subscribeAllListingsForAdmin(onData: (listings: Listing[]) => void): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'listings'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    onData(snap.docs.map(mapDoc));
  });
}

export async function createListing(input: Omit<Listing, 'id' | 'createdAt'>): Promise<string> {
  if (!db) throw new Error('Firebase yapılandırılmadı');
  const ref = await addDoc(collection(db, 'listings'), { ...input, createdAt: serverTimestamp() });
  return ref.id;
}

export async function deleteListing(id: string): Promise<void> {
  if (!db) throw new Error('Firebase yapılandırılmadı');
  await deleteDoc(doc(db, 'listings', id));
}

export async function setListingStatus(id: string, status: ListingStatus): Promise<void> {
  if (!db) throw new Error('Firebase yapılandırılmadı');
  await updateDoc(doc(db, 'listings', id), { status });
}

export async function fetchAllUsersOnce(): Promise<any[]> {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}
