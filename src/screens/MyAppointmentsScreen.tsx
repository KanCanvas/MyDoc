import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { getPatientAppointments } from '../api/resources';
import type { JournalRecord } from '../api/types';
import { useSession } from '../auth/session';
import { clientFullName } from '../auth/clientAccount';
import { Banner, Button, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { pendingCancelIds, removeCancelRequest, saveCancelRequest } from '../patient/cancellations';
import { colors, radius } from '../theme/colors';
import { formatDay, formatTime } from '../utils/format';

export function MyAppointmentsScreen() {
  const { patientId, branchId, branchName } = useRoute<RouteProp<ClientStackParamList, 'MyAppointments'>>().params;
  const { client } = useSession();
  const [items, setItems] = useState<JournalRecord[]>([]);
  const [pending, setPending] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [visits, requested] = await Promise.all([
      getPatientAppointments(patientId),
      client ? pendingCancelIds(client.phone) : Promise.resolve(new Set<number>()),
    ]);
    setItems(visits);
    setPending(requested);
    setError(null);
  }, [client, patientId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось открыть записи.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  async function askCancel(visit: JournalRecord) {
    if (!client) return;
    setBusyId(visit.id);
    setError(null);
    try {
      await saveCancelRequest({
        appointmentId: visit.id,
        patientId,
        phone: client.phone,
        patientName: clientFullName(client),
        branchId,
        branchName,
        when: `${formatDay(visit.day)}, ${formatTime(visit.timefrom)}–${formatTime(visit.timeto)}`,
        status: 'pending',
        requestedAt: new Date().toISOString(),
      });
      setPending((current) => new Set(current).add(visit.id));
    } catch {
      setError('Не удалось отправить запрос на отмену.');
    } finally {
      setBusyId(null);
    }
  }

  async function withdraw(appointmentId: number) {
    setBusyId(appointmentId);
    setError(null);
    try {
      await removeCancelRequest(appointmentId);
      setPending((current) => {
        const next = new Set(current);
        next.delete(appointmentId);
        return next;
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.lead}>Отмена уходит подписчику клиники. Запись снимется, когда он подтвердит запрос.</Text>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Запрашиваем записи" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? <EmptyState title="Записей нет" text="Активных приёмов для этого пациента пока нет." /> : undefined
        }
        renderItem={({ item }) => {
          const waiting = pending.has(item.id);
          return (
            <View style={styles.card}>
              <Text style={styles.when}>
                {formatDay(item.day)}, {formatTime(item.timefrom)}–{formatTime(item.timeto)}
              </Text>
              <Text style={styles.meta}>Запись №{item.id}</Text>
              {waiting ? <Text style={styles.wait}>Запрос на отмену отправлен</Text> : null}
              {waiting ? (
                <Button label="Отозвать запрос" variant="secondary" onPress={() => withdraw(item.id)} loading={busyId === item.id} />
              ) : (
                <Button label="Попросить отмену" variant="secondary" onPress={() => askCancel(item)} loading={busyId === item.id} disabled={busyId !== null} />
              )}
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  header: { gap: 12, marginBottom: 4 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  when: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  wait: { color: colors.warning, fontSize: 14, fontWeight: '600' },
});
