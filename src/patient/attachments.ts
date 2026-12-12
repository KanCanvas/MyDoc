import AsyncStorage from '@react-native-async-storage/async-storage';

import { patientPhone } from '../auth/clientAccount';

const STORAGE_KEY = 'mydoc.attachments';

export type ClinicAttachment = {
  phone: string;
  fullName: string;
  iin: string;
  dob: string;
  sex: '0' | '1';
  branchId: number;
  branchName: string;
  status: 'pending' | 'attached';
  patientId: number | null;
  requestedAt: string;
};

async function readAll(): Promise<ClinicAttachment[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw) as ClinicAttachment[];
  if (!Array.isArray(parsed)) return [];
  let changed = false;
  const items = parsed.map((item) => {
    const phone = patientPhone(item.phone);
    if (phone === item.phone) return item;
    changed = true;
    return { ...item, phone };
  });
  if (changed) await writeAll(items);
  return items;
}

async function writeAll(items: ClinicAttachment[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export async function getAttachment(phone: string): Promise<ClinicAttachment | null> {
  const items = await readAll();
  const normalized = patientPhone(phone);
  return items.find((item) => item.phone === normalized) ?? null;
}

export async function listAttachments(): Promise<ClinicAttachment[]> {
  const items = await readAll();
  return items.sort((left, right) => (left.requestedAt < right.requestedAt ? 1 : -1));
}

export async function saveAttachment(next: ClinicAttachment): Promise<void> {
  const phone = patientPhone(next.phone);
  const items = await readAll();
  const rest = items.filter((item) => item.phone !== phone);
  await writeAll([{ ...next, phone }, ...rest]);
}

export async function removeAttachment(phone: string): Promise<void> {
  const normalized = patientPhone(phone);
  const items = await readAll();
  await writeAll(items.filter((item) => item.phone !== normalized));
}
