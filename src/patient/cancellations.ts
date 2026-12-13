import AsyncStorage from '@react-native-async-storage/async-storage';

import { patientPhone } from '../auth/clientAccount';

const STORAGE_KEY = 'mydoc.cancellations';

export type CancelRequest = {
  appointmentId: number;
  patientId: number;
  phone: string;
  patientName: string;
  branchId: number;
  branchName: string;
  when: string;
  status: 'pending' | 'cancelled';
  requestedAt: string;
};

async function readAll(): Promise<CancelRequest[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw) as CancelRequest[];
  return Array.isArray(parsed) ? parsed : [];
}

async function writeAll(items: CancelRequest[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export async function listCancelRequests(): Promise<CancelRequest[]> {
  const items = await readAll();
  return items.sort((left, right) => (left.requestedAt < right.requestedAt ? 1 : -1));
}

export async function pendingCancelIds(phone: string): Promise<Set<number>> {
  const normalized = patientPhone(phone);
  const items = await readAll();
  return new Set(items.filter((item) => item.phone === normalized && item.status === 'pending').map((item) => item.appointmentId));
}

export async function saveCancelRequest(next: CancelRequest): Promise<void> {
  const phone = patientPhone(next.phone);
  const items = await readAll();
  const rest = items.filter((item) => item.appointmentId !== next.appointmentId);
  await writeAll([{ ...next, phone }, ...rest]);
}

export async function removeCancelRequest(appointmentId: number): Promise<void> {
  const items = await readAll();
  await writeAll(items.filter((item) => item.appointmentId !== appointmentId));
}
