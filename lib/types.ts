export type Crop = {
  id: string;
  name: string;
  plantedDate: string; // ISO date
  expectedHarvestDate: string; // ISO date
  notes?: string;
  harvested: boolean;
};

export type TaskType = 'gubreleme' | 'ilaclama' | 'sulama' | 'diger';

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  gubreleme: 'Gübreleme',
  ilaclama: 'İlaçlama',
  sulama: 'Sulama',
  diger: 'Diğer',
};

export const TASK_TYPE_EMOJI: Record<TaskType, string> = {
  gubreleme: '🌱',
  ilaclama: '🧪',
  sulama: '💧',
  diger: '📌',
};

export type FieldTask = {
  id: string;
  type: TaskType;
  date: string; // ISO date - planlanan tarih
  notes?: string;
  done: boolean;
};

export type Field = {
  id: string;
  name: string;
  location?: string;
  sizeDecare?: number;
  latitude?: number;
  longitude?: number;
  crops: Crop[];
  tasks: FieldTask[];
  createdAt: string;
};

export type PriceEntry = {
  id: string;
  product: string;
  price: number;
  unit: string; // Örn. "kg", "ton", "çuval"
  date: string; // ISO date
  note?: string;
};

export type ListingStatus = 'approved' | 'pending' | 'rejected';
