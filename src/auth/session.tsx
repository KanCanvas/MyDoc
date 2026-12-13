import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import { invalidateCache, setApiToken } from '../api/client';
import { getBranches } from '../api/resources';
import { matchClientAccount, type ClientProfile } from './clientAccount';
import { matchDoctorPassword, type DoctorProfile } from './doctorAccount';

type Role = 'subscriber' | 'client' | 'doctor';

type SessionContextValue = {
  role: Role | null;
  token: string | null;
  client: ClientProfile | null;
  doctor: DoctorProfile | null;
  loginSubscriber: (token: string) => Promise<void>;
  loginClient: (phone: string, password: string) => Promise<void>;
  loginDoctor: (profile: DoctorProfile, password: string) => Promise<void>;
  logout: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [client, setClient] = useState<ClientProfile | null>(null);
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);

  const value = useMemo<SessionContextValue>(
    () => ({
      role,
      token,
      client,
      doctor,
      async loginSubscriber(nextToken: string) {
        const trimmed = nextToken.trim();
        if (!trimmed) {
          throw new Error('Введите токен подписчика.');
        }
        setApiToken(trimmed);
        try {
          await getBranches({ limit: 1 }, true);
        } catch (cause) {
          setApiToken('');
          throw cause;
        }
        setClient(null);
        setDoctor(null);
        setToken(trimmed);
        setRole('subscriber');
      },
      async loginClient(phone: string, password: string) {
        const profile = matchClientAccount(phone, password);
        if (!profile) {
          throw new Error('Неверный номер телефона или пароль.');
        }
        setApiToken('');
        invalidateCache();
        setToken(null);
        setDoctor(null);
        setClient(profile);
        setRole('client');
      },
      async loginDoctor(profile: DoctorProfile, password: string) {
        if (!matchDoctorPassword(password)) {
          throw new Error('Неверный пароль врача.');
        }
        setApiToken('');
        invalidateCache();
        setToken(null);
        setClient(null);
        setDoctor(profile);
        setRole('doctor');
      },
      logout() {
        setApiToken('');
        invalidateCache();
        setToken(null);
        setClient(null);
        setDoctor(null);
        setRole(null);
      },
    }),
    [role, token, client, doctor],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error('Сессия не подключена.');
  }
  return value;
}
