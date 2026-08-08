import AsyncStorage from '@react-native-async-storage/async-storage';
import { Field, Crop, PriceEntry, FieldTask, TaskType } from './types';

const FIELDS_KEY = 'ciftcitakip:fields';
const PRICES_KEY = 'ciftcitakip:prices';

export async function getFields(): Promise<Field[]> {
  const raw = await AsyncStorage.getItem(FIELDS_KEY);
  if (!raw) return [];
  return JSON.parse(raw) as Field[];
}

async function saveFields(fields: Field[]): Promise<void> {
  await AsyncStorage.setItem(FIELDS_KEY, JSON.stringify(fields));
}

export async function addField(input: {
  name: string;
  location?: string;
  sizeDecare?: number;
  latitude?: number;
  longitude?: number;
}): Promise<Field> {
  const fields = await getFields();
  const field: Field = {
    id: Date.now().toString(),
    name: input.name,
    location: input.location,
    sizeDecare: input.sizeDecare,
    latitude: input.latitude,
    longitude: input.longitude,
    crops: [],
    tasks: [],
    createdAt: new Date().toISOString(),
  };
  await saveFields([...fields, field]);
  return field;
}

export async function updateFieldLocation(
  fieldId: string,
  input: { location?: string; latitude: number; longitude: number }
): Promise<void> {
  const fields = await getFields();
  const updated = fields.map((f) =>
    f.id === fieldId ? { ...f, location: input.location ?? f.location, latitude: input.latitude, longitude: input.longitude } : f
  );
  await saveFields(updated);
}

export async function deleteField(fieldId: string): Promise<void> {
  const fields = await getFields();
  await saveFields(fields.filter((f) => f.id !== fieldId));
}

export async function getField(fieldId: string): Promise<Field | undefined> {
  const fields = await getFields();
  return fields.find((f) => f.id === fieldId);
}

export async function addCrop(
  fieldId: string,
  input: { name: string; plantedDate: string; expectedHarvestDate: string; notes?: string }
): Promise<void> {
  const fields = await getFields();
  const crop: Crop = {
    id: Date.now().toString(),
    name: input.name,
    plantedDate: input.plantedDate,
    expectedHarvestDate: input.expectedHarvestDate,
    notes: input.notes,
    harvested: false,
  };
  const updated = fields.map((f) => (f.id === fieldId ? { ...f, crops: [...f.crops, crop] } : f));
  await saveFields(updated);
}

export async function toggleCropHarvested(fieldId: string, cropId: string): Promise<void> {
  const fields = await getFields();
  const updated = fields.map((f) =>
    f.id === fieldId
      ? {
          ...f,
          crops: f.crops.map((c) => (c.id === cropId ? { ...c, harvested: !c.harvested } : c)),
        }
      : f
  );
  await saveFields(updated);
}

export async function deleteCrop(fieldId: string, cropId: string): Promise<void> {
  const fields = await getFields();
  const updated = fields.map((f) =>
    f.id === fieldId ? { ...f, crops: f.crops.filter((c) => c.id !== cropId) } : f
  );
  await saveFields(updated);
}

export async function addTask(
  fieldId: string,
  input: { type: TaskType; date: string; notes?: string }
): Promise<void> {
  const fields = await getFields();
  const task: FieldTask = {
    id: Date.now().toString(),
    type: input.type,
    date: input.date,
    notes: input.notes,
    done: false,
  };
  const updated = fields.map((f) => (f.id === fieldId ? { ...f, tasks: [...(f.tasks ?? []), task] } : f));
  await saveFields(updated);
}

export async function toggleTaskDone(fieldId: string, taskId: string): Promise<void> {
  const fields = await getFields();
  const updated = fields.map((f) =>
    f.id === fieldId
      ? { ...f, tasks: (f.tasks ?? []).map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) }
      : f
  );
  await saveFields(updated);
}

export async function deleteTask(fieldId: string, taskId: string): Promise<void> {
  const fields = await getFields();
  const updated = fields.map((f) =>
    f.id === fieldId ? { ...f, tasks: (f.tasks ?? []).filter((t) => t.id !== taskId) } : f
  );
  await saveFields(updated);
}

export async function getUpcomingTasks(): Promise<{ field: Field; task: FieldTask }[]> {
  const fields = await getFields();
  const items: { field: Field; task: FieldTask }[] = [];
  for (const field of fields) {
    for (const task of field.tasks ?? []) {
      if (!task.done) items.push({ field, task });
    }
  }
  return items.sort((a, b) => new Date(a.task.date).getTime() - new Date(b.task.date).getTime());
}

export async function getPrices(): Promise<PriceEntry[]> {
  const raw = await AsyncStorage.getItem(PRICES_KEY);
  if (!raw) return [];
  const prices = JSON.parse(raw) as PriceEntry[];
  return prices.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function addPrice(input: {
  product: string;
  price: number;
  unit: string;
  date: string;
  note?: string;
}): Promise<void> {
  const raw = await AsyncStorage.getItem(PRICES_KEY);
  const prices = raw ? (JSON.parse(raw) as PriceEntry[]) : [];
  const entry: PriceEntry = {
    id: Date.now().toString(),
    product: input.product,
    price: input.price,
    unit: input.unit,
    date: input.date,
    note: input.note,
  };
  await AsyncStorage.setItem(PRICES_KEY, JSON.stringify([...prices, entry]));
}

export async function deletePrice(id: string): Promise<void> {
  const raw = await AsyncStorage.getItem(PRICES_KEY);
  const prices = raw ? (JSON.parse(raw) as PriceEntry[]) : [];
  await AsyncStorage.setItem(PRICES_KEY, JSON.stringify(prices.filter((p) => p.id !== id)));
}

export async function getUpcomingHarvests(): Promise<{ field: Field; crop: Crop }[]> {
  const fields = await getFields();
  const items: { field: Field; crop: Crop }[] = [];
  for (const field of fields) {
    for (const crop of field.crops) {
      if (!crop.harvested) items.push({ field, crop });
    }
  }
  return items.sort(
    (a, b) => new Date(a.crop.expectedHarvestDate).getTime() - new Date(b.crop.expectedHarvestDate).getTime()
  );
}
