export type ClientProfile = {
  firstName: string;
  lastName: string;
  middleName: string;
  phone: string;
  iin: string;
  dob: string;
  sex: '0' | '1';
};

const CLIENT_PHONE = '77009582989';
const LEGACY_PHONE = '870009582989';
const CLIENT_PASSWORD = 'Bio$$123';

export const demoClient: ClientProfile = {
  firstName: 'Канат',
  lastName: 'Букеев',
  middleName: 'Кайратович',
  phone: CLIENT_PHONE,
  iin: '020228551206',
  dob: '28.02.2002',
  sex: '1',
};

export function clientFullName(profile: Pick<ClientProfile, 'lastName' | 'firstName' | 'middleName'>): string {
  return [profile.lastName, profile.firstName, profile.middleName].filter(Boolean).join(' ');
}

export function patientPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits === CLIENT_PHONE || digits === LEGACY_PHONE) return CLIENT_PHONE;
  return digits;
}

export function matchClientAccount(phone: string, password: string): ClientProfile | null {
  const normalized = patientPhone(phone);
  if (normalized !== CLIENT_PHONE || password !== CLIENT_PASSWORD) {
    return null;
  }
  return demoClient;
}
