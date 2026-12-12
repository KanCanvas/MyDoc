export function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) return String(value);
  return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(amount)} ₸`;
}

export function formatIsoDay(value?: string | null): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Almaty',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatDuration(seconds?: number | null): string {
  if (!seconds) return '—';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} ч ${rest} мин` : `${hours} ч`;
}

export function formatDob(value?: string | null): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function formatStamp(value?: string | null): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(value);
  if (!match) return value;
  return `${match[3]}.${match[2]}.${match[1]}, ${match[4]}:${match[5]}`;
}

export function formatDate(unix?: number | null): string {
  if (!unix) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Almaty',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(unix * 1000));
}

export function formatTime(unix?: number | null): string {
  if (!unix) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(unix * 1000));
}

export function formatDay(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string' && value.includes('-')) return formatDob(value);
  const unix = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(unix) || unix <= 0) return '—';
  return formatDate(unix);
}

export function yesNo(value?: number | null): string {
  return value === 1 ? 'Да' : 'Нет';
}

export function sexLabel(value?: number | null): string {
  if (value === 1) return 'Мужской';
  if (value === 0) return 'Женский';
  return '—';
}

export const journalStatusLabel: Record<number, string> = {
  1: 'Ожидание',
  2: 'Пришёл',
  3: 'Не пришёл',
  4: 'Подтвердил',
  5: 'Предоплата',
};

export function journalStatusTone(status: number): 'info' | 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 2) return 'success';
  if (status === 3) return 'danger';
  if (status === 5) return 'warning';
  if (status === 1 || status === 4) return 'info';
  return 'neutral';
}
