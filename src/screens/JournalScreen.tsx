import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getJournal } from '../api/resources';
import type { JournalRecord } from '../api/types';
import { isCursorPagination } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Pill, Screen, ScreenHeader } from '../components/ui';
import type { JournalStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatDay, formatTime, journalStatusLabel, journalStatusTone } from '../utils/format';

const statuses = [
  { id: undefined, label: 'Все' },
  { id: 1, label: 'Ожидание' },
  { id: 2, label: 'Пришёл' },
  { id: 4, label: 'Подтвердил' },
  { id: 5, label: 'Предоплата' },
  { id: 3, label: 'Не пришёл' },
] as const;

export function JournalScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<JournalStackParamList>>();
  const route = useRoute<RouteProp<JournalStackParamList, 'JournalList'>>();
  const patientId = route.params?.patientId;
  const [status, setStatus] = useState<number | undefined>(undefined);
  const [items, setItems] = useState<JournalRecord[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (fresh: boolean, nextCursor?: string) => {
      const page = await getJournal(
        { cursor: nextCursor, limit: 20, patient_id: patientId, status, rec_status: 1 },
        fresh,
      );
      const pagination = page.pagination;
      const next = isCursorPagination(pagination) ? pagination.NextCursor : null;
      setHasMore(Boolean(isCursorPagination(pagination) && pagination.HasMore && next));
      setCursor(next);
      setItems((current) => (nextCursor ? [...current, ...page.items] : page.items));
      setError(null);
    },
    [patientId, status],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false)
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : 'Не удалось загрузить журнал.');
        })
        .finally(() => setLoading(false));
    }, [load]),
  );

  return (
    <Screen insetTop>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.primary}
            onRefresh={() => {
              setRefreshing(true);
              load(true)
                .catch((cause: unknown) => {
                  setError(cause instanceof Error ? cause.message : 'Не удалось обновить журнал.');
                })
                .finally(() => setRefreshing(false));
            }}
          />
        }
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader
              eyebrow="Расписание"
              title="Записи"
              subtitle={patientId ? `Пациент №${patientId}` : 'Активные приёмы клиники.'}
            />
            {patientId ? (
              <View style={styles.clearWrap}>
                <Button label="Показать все записи" variant="secondary" onPress={() => navigation.setParams({ patientId: undefined })} />
              </View>
            ) : null}
            <View style={styles.chips}>
              {statuses.map((item) => {
                const active = item.id === status;
                return (
                  <Pressable key={item.label} onPress={() => setStatus(item.id)} style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {error ? <Banner text={error} /> : null}
            {loading && items.length === 0 ? <LoadingBlock label="Запрашиваем журнал" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? <EmptyState title="Записей нет" text="По этому фильтру приёмы не найдены." /> : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('JournalDetail', { record: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.rowTop}>
              <Text style={styles.when}>{formatDay(item.day)}</Text>
              <Pill label={journalStatusLabel[item.status] ?? `Статус ${item.status}`} tone={journalStatusTone(item.status)} />
            </View>
            <Text style={styles.time}>
              {formatTime(item.timefrom)} – {formatTime(item.timeto)}
            </Text>
            <Text style={styles.meta}>Пациент №{item.patient_id} · врач №{item.master_id}</Text>
            {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
          </Pressable>
        )}
        ListFooterComponent={
          hasMore ? (
            <View style={styles.more}>
              <Button
                label="Показать ещё"
                variant="secondary"
                loading={loadingMore}
                onPress={() => {
                  if (!cursor) return;
                  setLoadingMore(true);
                  load(false, cursor)
                    .catch((cause: unknown) => {
                      setError(cause instanceof Error ? cause.message : 'Не удалось загрузить следующую страницу.');
                    })
                    .finally(() => setLoadingMore(false));
                }}
              />
            </View>
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: 28,
    gap: 10,
  },
  headerBlock: {
    gap: 12,
    marginBottom: 6,
  },
  clearWrap: {
    paddingHorizontal: 20,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 20,
  },
  chip: {
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft,
  },
  chipText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.primaryDark,
  },
  row: {
    marginHorizontal: 20,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  rowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    alignItems: 'center',
  },
  when: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  time: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '600',
  },
  meta: {
    color: colors.muted,
    fontSize: 14,
  },
  comment: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  more: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  pressed: {
    opacity: 0.84,
  },
});
