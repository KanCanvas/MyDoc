import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import { invalidateCache, setApiToken } from '../api/client';
import { getBranches } from '../api/resources';

type SessionContextValue = {
  token: string | null;
  login: (token: string) => Promise<void>;
  logout: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);

  const value = useMemo<SessionContextValue>(
    () => ({
      token,
      async login(nextToken: string) {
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
        setToken(trimmed);
      },
      logout() {
        setApiToken('');
        invalidateCache();
        setToken(null);
      },
    }),
    [token],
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
