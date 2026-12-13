export type OffsetPagination = {
  TotalCount: number;
  Page: number;
  Limit: number;
  TotalPages: number;
};

export type CursorPagination = {
  Limit: number;
  TotalCount: number;
  NextCursor: string | null;
  HasMore: boolean;
};

export type Pagination = OffsetPagination | CursorPagination | null;

export type ApiEnvelope<T> = {
  IsSuccess: boolean;
  Error: string | null;
  Data: T | null;
  Pagination: Pagination;
};

export type Branch = {
  id: number;
  name: string;
  short_name: string;
  director: string;
  bin: string;
};

export type Patient = {
  id: number;
  branch_id: number;
  fio: string;
  is_teen: number;
  description: string | null;
  dob: string;
  sex: number;
  phone: string;
  iin: string;
  resident: number;
  passport: string | null;
  address: string | null;
  flat_num: string | null;
  createdate: number;
  pac_city: string | null;
  online_access: number;
  send_notice: number;
  reg_from: number;
  last_update_time: string;
};

export type PatientSource = {
  id: number;
  name: string;
};

export type Country = {
  id: number;
  name: string;
  prefix?: string | number | null;
  phone_prefix?: string | number | null;
  country_phone_mask?: string | null;
};

export type ServiceCategory = {
  id: number;
  branch_id: number;
  name: string;
};

export type ClinicService = {
  id: number;
  branch_id: number;
  cat_id: number;
  is_set: number;
  name: string;
  is_action: number;
  cost: string | number;
  solary_cost: string | number;
  duration: number;
  isonline: number;
  onlinename: string | null;
  description: string | null;
  iflimittime: number;
  period_from: number;
  period_to: number;
  daysaccess: number;
  time_aval_from: number;
  time_aval_to: number;
  show_onsite: number;
  show_mydoc: number;
  use_in_analitycs: number;
  agree_id: number;
  send_notice: number;
  status: number;
};

export type SeeingDetail = {
  detail_id: number;
  group_num: number;
  group_name: string;
  data: string;
};

export type PatientSeeing = {
  id: number;
  patient_id: number;
  user_id: number;
  create_date: number;
  status: number;
  token: string;
  branch_id: number;
  last_update_time: string;
  details: SeeingDetail[];
};

export type JournalDetail = {
  detail_id: number;
  service_id: number;
  cost: number;
  serv_cost: number;
  sal_value: number;
  duration: number;
  detail_status: number;
};

export type JournalRecord = {
  id: number;
  patient_id: number;
  dateadd: number;
  day: number | string;
  timefrom: number;
  timeto: number;
  send_notice: number;
  comment: string | null;
  master_id: number;
  status: number;
  rec_status: number;
  token: string;
  branch_id: number;
  reg_from?: number;
  last_update_time: string;
  details: JournalDetail[];
};

export type CreatePatientPayload = {
  branch_id: number;
  source: number;
  country_id: number;
  cl_name: string;
  cl_dob: string;
  cl_sex: '0' | '1';
  cl_phone: string;
  cl_resident: 0 | 1;
  cl_iin?: string;
  cl_passport?: string;
  rec_address?: string;
  rec_client_flat?: string;
};

export type CreatedPatient = {
  id: number;
};

export type BookingService = {
  id: number;
  cat_id: number;
  branch_id: number;
  name: string;
  cost: number;
  minCost: number;
  maxCost: number;
  duration: number;
  isonline: number;
  status: number;
  slots_count: number;
  max_window: number;
  first_date: string;
};

export type BookingServicesPayload = {
  categories: ServiceCategory[];
  services: BookingService[];
};

export type BookingStaff = {
  id: number;
  fullname: string;
  position: string;
  photo: string | null;
  reviews_count: number;
  rating: number | null;
  duration: number | null;
  cost: number | null;
  sort: string | null;
};

export type BookingSlot = {
  from: number;
  to: number;
  from_time: string;
  to_time: string;
};

export type BookingAvailability = {
  date: string | null;
  date_ts: number | null;
  master_id: number;
  service_ids: number[];
  min_duration: number | null;
  slots: BookingSlot[];
  available_dates: string[];
};

export type CreateAppointmentPayload = {
  branch_id: number;
  master_id: number;
  service_ids: string;
  day: string;
  time_from: string;
  country_id: number;
  source: number;
  cl_id: number;
};

export type CancelledAppointment = {
  id: number;
  status: number;
  calling_res: string | number | null;
  comment: string | null;
  cancelled_at: string;
};

export type CreatedAppointment = {
  id: number;
  token: string;
  day: string;
  time_from: string;
  time_to: string;
  master_id: number;
  patient_id: number;
  is_new_patient: boolean;
  total_cost: number;
  duration: number;
};

export function isCursorPagination(value: Pagination): value is CursorPagination {
  return value != null && 'HasMore' in value;
}

export function isOffsetPagination(value: Pagination): value is OffsetPagination {
  return value != null && 'TotalPages' in value;
}
