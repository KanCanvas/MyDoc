import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { cancelAppointment } from '../api/resources';
import { Banner, Button, EmptyState, LoadingBlock, Screen } from '../components/ui';
import { listCancelRequests, removeCancelRequest, type CancelRequest } from '../patient/cancellations';
import { colors, radius } from '../theme/colors';

export function CancelRequestsScreen() {
  const [items, setItems] = useState<CancelRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const all = await listCancelRequests();
    setItems(all.filter((item) => item.status === 'pending'));
    setError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(() => setError('Не удалось открыть запросы на отмену.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  async function confirm(request: CancelRequest) {
    setBusyId(request.appointmentId);
    setError(null);
    try {
      await cancelAppointment(request.appointmentId, request.branchId, 'Пациент просит отменить запись');
      await removeCancelRequest(request.appointmentId);
      setItems((current) => current.filter((item) => item.appointmentId !== request.appointmentId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось отменить запись.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.appointmentId)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Открываем запросы" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Запросов нет" text="Пациенты ещё не просили отменить запись." />
          ) : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.patientName}</Text>
            <Text style={styles.meta}>{item.when}</Text>
            <Text style={styles.meta}>{item.branchName}</Text>
            <Text style={styles.meta}>Запись №{item.appointmentId}</Text>
            <Button
              label="Отменить запись"
              onPress={() => confirm(item)}
              loading={busyId === item.appointmentId}
              disabled={busyId !== null}
            />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  header: { gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
});
