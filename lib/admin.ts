import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function setUserBanned(uid: string, banned: boolean): Promise<void> {
  if (!db) throw new Error('Firebase yapılandırılmadı');
  await updateDoc(doc(db, 'users', uid), { banned });
}
