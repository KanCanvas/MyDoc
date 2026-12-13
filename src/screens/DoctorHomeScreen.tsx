import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { getBookingServices, getJournal } from '../api/resources';
import type { BookingService, JournalRecord } from '../api/types';
import { isCursorPagination } from '../api/types';
import { useSession } from '../auth/session';
import { Banner, Button, Card, EmptyState, InfoRow, LoadingBlock, Pill, Screen, ScreenHeader } from '../components/ui';
import { colors } from '../theme/colors';
import { formatDay, formatMoney, formatTime, journalStatusLabel, journalStatusTone } from '../utils/format';

export function DoctorHomeScreen() {
  const { doctor, logout } = useSession();
  const [visits, setVisits] = useState<JournalRecord[]>([]);
  const [services, setServices] = useState<BookingService[]>([]);
  const [serviceNames, setServiceNames] = useState<Map<number, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!doctor) return;
    const names = new Map<number, string>();
    const catalog = await getBookingServices(doctor.branchId, doctor.id);
    catalog.services.forEach((service) => names.set(service.id, service.name));
    setServiceNames(names);
    setServices(catalog.services.filter((service) => service.status !== 0));

    const mine: JournalRecord[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 3; page += 1) {
      const result = await getJournal({ branch_id: doctor.branchId, limit: 50, cursor, rec_status: 1 }, true);
      mine.push(...result.items.filter((item) => item.master_id === doctor.id));
      const pagination = result.pagination;
      const next = isCursorPagination(pagination) ? pagination.NextCursor : null;
      if (!next || !isCursorPagination(pagination) || !pagination.HasMore) break;
      cursor = next;
    }
    mine.sort((left, right) => visitStamp(left) - visitStamp(right));
    setVisits(mine);
    setError(null);
  }, [doctor]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : 'Не удалось открыть кабинет врача.');
        })
        .finally(() => setLoading(false));
    }, [load]),
  );

  return (
    <Screen insetTop>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          eyebrow="Врач"
          title={doctor?.fullname || 'Кабинет врача'}
          subtitle={doctor ? `${doctor.position} · ${doctor.branchName}` : 'Записи и услуги'}
        />
        <View style={styles.body}>
          {error ? <Banner text={error} /> : null}
          {loading ? <LoadingBlock label="Собираем записи врача" /> : null}
          {!loading ? (
            <>
              <Text style={styles.section}>Записи</Text>
              {visits.length === 0 ? (
                <EmptyState title="Записей нет" text="На этого врача пока нет активных приёмов в журнале клиники." />
              ) : (
                visits.map((visit) => (
                  <Card key={visit.id}>
                    <View style={styles.visitHead}>
                      <Text style={styles.when}>
                        {formatDay(visit.day)}, {formatTime(visit.timefrom)}–{formatTime(visit.timeto)}
                      </Text>
                      <Pill
                        label={journalStatusLabel[visit.status] ?? `Статус ${visit.status}`}
                        tone={journalStatusTone(visit.status)}
                      />
                    </View>
                    <InfoRow label="Пациент" value={`№${visit.patient_id}`} />
                    <InfoRow label="Услуги" value={serviceLine(visit, serviceNames) || '—'} />
                  </Card>
                ))
              )}
              <Text style={styles.section}>Услуги</Text>
              {services.length === 0 ? (
                <EmptyState title="Услуг нет" text="Для этого врача онлайн-услуги не вернулись." />
              ) : (
                services.map((service) => (
                  <Card key={service.id}>
                    <Text style={styles.service}>{service.name}</Text>
                    <Text style={styles.meta}>
                      {formatMoney(service.cost)} · {service.duration ? `${Math.round(service.duration / 60)} мин` : 'без длительности'}
                    </Text>
                  </Card>
                ))
              )}
            </>
          ) : null}
          <Button label="Выйти" variant="secondary" onPress={logout} />
        </View>
      </ScrollView>
    </Screen>
  );
}

function visitStamp(visit: JournalRecord): number {
  const day = typeof visit.day === 'number' ? visit.day : Number(visit.day);
  return (Number.isFinite(day) ? day : 0) * 100000 + (visit.timefrom || 0);
}

function serviceLine(visit: JournalRecord, names: Map<number, string>): string {
  const titles = visit.details
    .filter((detail) => detail.detail_status !== 0)
    .map((detail) => names.get(detail.service_id) || `Услуга №${detail.service_id}`);
  return [...new Set(titles)].join(', ');
}

const styles = StyleSheet.create({
  content: { paddingBottom: 28 },
  body: { paddingHorizontal: 20, gap: 12 },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 4 },
  visitHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  when: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  service: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.muted, fontSize: 14 },
});
