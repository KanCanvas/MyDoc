import { API_TOKEN } from '../config/api';
import { apiDelete, apiGet, apiPost, ensureApiToken, invalidateCache } from './client';
import type {
  BookingAvailability,
  BookingServicesPayload,
  BookingStaff,
  Branch,
  CancelledAppointment,
  ClinicService,
  Country,
  CreateAppointmentPayload,
  CreatePatientPayload,
  CreatedAppointment,
  CreatedPatient,
  JournalRecord,
  Pagination,
  Patient,
  PatientSeeing,
  PatientSource,
  ServiceCategory,
} from './types';

export type Page<T> = {
  items: T[];
  pagination: Pagination;
};

function asList<T>(data: T[] | T | null): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : [data];
}

export async function getBranches(
  params: { page?: number; limit?: number; name?: string; id?: number } = {},
  fresh = false,
): Promise<Page<Branch>> {
  const response = await apiGet<Branch[]>('branches', { limit: 50, ...params }, fresh);
  return { items: asList(response.Data), pagination: response.Pagination };
}

export async function getPatients(
  params: {
    cursor?: string;
    limit?: number;
    fio?: string;
    phone?: string;
    iin?: string;
    branch_id?: number;
  } = {},
  fresh = false,
): Promise<Page<Patient>> {
  const response = await apiGet<Patient[]>('patients', { limit: 20, ...params }, fresh);
  return { items: asList(response.Data), pagination: response.Pagination };
}

export async function getPatientSources(fresh = false): Promise<PatientSource[]> {
  const response = await apiGet<PatientSource[]>('patientsources', { limit: 100 }, fresh);
  return asList(response.Data);
}

export async function getCountries(fresh = false): Promise<Country[]> {
  const response = await apiGet<Array<Country | Record<string, unknown>>>(
    'countries',
    { limit: 100 },
    fresh,
  );
  return asList(response.Data).map(normalizeCountry).filter((country) => Number.isFinite(country.id));
}

export async function getServices(
  params: { page?: number; limit?: number; name?: string; branch_id?: number; cat_id?: number; status?: number } = {},
  fresh = false,
): Promise<Page<ClinicService>> {
  const response = await apiGet<ClinicService[]>('services', { limit: 30, status: 1, ...params }, fresh);
  return { items: asList(response.Data), pagination: response.Pagination };
}

export async function getServiceCategories(
  params: { branch_id?: number; limit?: number } = {},
  fresh = false,
): Promise<ServiceCategory[]> {
  const response = await apiGet<ServiceCategory[]>(
    'servicecategories',
    { limit: 100, ...params },
    fresh,
  );
  return asList(response.Data);
}

export async function getJournal(
  params: {
    cursor?: string;
    limit?: number;
    patient_id?: number;
    branch_id?: number;
    status?: number;
    rec_status?: number;
  } = {},
  fresh = false,
): Promise<Page<JournalRecord>> {
  const response = await apiGet<Array<JournalRecord & { 'reg_from '?: number }>>(
    'journal',
    { limit: 20, rec_status: 1, ...params },
    fresh,
  );
  return {
    items: asList(response.Data).map(normalizeJournal),
    pagination: response.Pagination,
  };
}

export async function getExaminations(
  params: { cursor?: string; limit?: number; patient_id?: number; branch_id?: number } = {},
  fresh = false,
): Promise<Page<PatientSeeing>> {
  const response = await apiGet<PatientSeeing[]>(
    'patient-seeing',
    { limit: 20, ...params },
    fresh,
  );
  return { items: asList(response.Data), pagination: response.Pagination };
}

export async function createPatient(payload: CreatePatientPayload): Promise<CreatedPatient> {
  invalidateCache('patients');
  const response = await apiPost<CreatedPatient>('patients', payload);
  if (!response.Data?.id) {
    throw new Error('Сервер не вернул номер пациента.');
  }
  return response.Data;
}

function normalizeJournal(raw: JournalRecord & { 'reg_from '?: number }): JournalRecord {
  return {
    ...raw,
    reg_from: raw.reg_from ?? raw['reg_from '],
    details: raw.details ?? [],
  };
}

function openClinicAccess(): void {
  ensureApiToken(API_TOKEN);
}

export async function getClinicBranches(): Promise<Page<Branch>> {
  openClinicAccess();
  return getBranches({ limit: 50 }, true);
}

export async function getClinicDoctors(): Promise<
  Array<{ id: number; fullname: string; position: string; branchId: number; branchName: string }>
> {
  const branches = await getClinicBranches();
  const doctors: Array<{ id: number; fullname: string; position: string; branchId: number; branchName: string }> = [];
  const seen = new Set<string>();
  for (const branch of branches.items) {
    const staff = await getBookingStaff(branch.id);
    for (const person of staff) {
      const key = `${branch.id}:${person.id}`;
      if (seen.has(key) || !person.fullname.trim()) continue;
      seen.add(key);
      doctors.push({
        id: person.id,
        fullname: person.fullname.trim(),
        position: person.position?.trim() || 'Врач',
        branchId: branch.id,
        branchName: branch.name,
      });
    }
  }
  return doctors.sort((left, right) => left.fullname.localeCompare(right.fullname, 'ru'));
}

export async function getBookingStaff(branchId: number, serviceIds?: string): Promise<BookingStaff[]> {
  openClinicAccess();
  const response = await apiGet<BookingStaff[]>(
    'bookingstaff',
    { branch_id: branchId, service_ids: serviceIds },
    true,
  );
  return asList(response.Data);
}

export async function getBookingServices(branchId: number, staffId?: number): Promise<BookingServicesPayload> {
  openClinicAccess();
  const response = await apiGet<BookingServicesPayload>(
    'bookingservices',
    { branch_id: branchId, staff_id: staffId },
    true,
  );
  const data = response.Data;
  if (!data || !Array.isArray(data.services)) {
    return { categories: [], services: [] };
  }
  return {
    categories: data.categories ?? [],
    services: data.services,
  };
}

export async function getBookingAvailability(params: {
  branchId: number;
  serviceIds: string;
  staffId: number;
  datetime?: string;
}): Promise<BookingAvailability> {
  openClinicAccess();
  const response = await apiGet<BookingAvailability>(
    'bookingavailability',
    {
      branch_id: params.branchId,
      service_ids: params.serviceIds,
      staff_id: params.staffId,
      datetime: params.datetime,
    },
    true,
  );
  if (!response.Data) {
    throw new Error('Сервер не вернул свободное время.');
  }
  return {
    ...response.Data,
    slots: response.Data.slots ?? [],
    available_dates: response.Data.available_dates ?? [],
  };
}

export async function getPatientAppointments(patientId: number): Promise<JournalRecord[]> {
  openClinicAccess();
  const page = await getJournal({ patient_id: patientId, limit: 50, rec_status: 1 }, true);
  return page.items;
}

export async function cancelAppointment(id: number, branchId: number, comment: string): Promise<CancelledAppointment> {
  openClinicAccess();
  const response = await apiDelete<CancelledAppointment>(`appointments/${id}`, {
    branch_id: branchId,
    comment,
  });
  if (!response.Data?.id) {
    throw new Error('Сервер не подтвердил отмену записи.');
  }
  return response.Data;
}

export async function createAppointment(payload: CreateAppointmentPayload): Promise<CreatedAppointment> {
  openClinicAccess();
  invalidateCache('journal');
  const response = await apiPost<CreatedAppointment>('appointments', payload);
  if (!response.Data?.id) {
    throw new Error('Сервер не вернул номер записи.');
  }
  return response.Data;
}

function normalizeCountry(raw: Country | Record<string, unknown>): Country {
  const item = raw as Record<string, unknown>;
  const name = item.name ?? item.title ?? item.country_name ?? item.country;
  return {
    id: Number(item.id),
    name: name ? String(name) : `Страна ${item.id}`,
    prefix: (item.prefix ?? item.phone_prefix ?? item.phonecode ?? null) as Country['prefix'],
    country_phone_mask: (item.country_phone_mask ?? item.mask ?? null) as string | null,
  };
}
