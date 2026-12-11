import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getExaminations } from '../api/resources';
import type { PatientSeeing } from '../api/types';
import { isCursorPagination } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { MoreStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatDate, formatStamp } from '../utils/format';

export function ExaminationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MoreStackParamList>>();
  const route = useRoute<RouteProp<MoreStackParamList, 'Examinations'>>();
  const patientId = route.params?.patientId;
  const [items, setItems] = useState<PatientSeeing[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (fresh: boolean, nextCursor?: string) => {
      const page = await getExaminations({ cursor: nextCursor, limit: 20, patient_id: patientId }, fresh);
      const pagination = page.pagination;
      const next = isCursorPagination(pagination) ? pagination.NextCursor : null;
      setHasMore(Boolean(isCursorPagination(pagination) && pagination.HasMore && next));
      setCursor(next);
      setItems((current) => (nextCursor ? [...current, ...page.items] : page.items));
      setError(null);
    },
    [patientId],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false)
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить осмотры.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.primary}
            onRefresh={() => {
              setRefreshing(true);
              load(true)
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось обновить осмотры.'))
                .finally(() => setRefreshing(false));
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {patientId ? <Text style={styles.filter}>Пациент №{patientId}</Text> : null}
            {error ? <Banner text={error} /> : null}
            {loading && items.length === 0 ? <LoadingBlock label="Запрашиваем осмотры" /> : null}
          </View>
        }
        ListEmptyComponent={!loading && !error ? <EmptyState title="Осмотров нет" text="По этому фильтру карты не найдены." /> : null}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('ExaminationDetail', { seeing: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.title}>Осмотр №{item.id}</Text>
            <Text style={styles.meta}>Пациент №{item.patient_id} · врач №{item.user_id}</Text>
            <Text style={styles.meta}>{formatDate(item.create_date)} · обновлён {formatStamp(item.last_update_time)}</Text>
          </Pressable>
        )}
        ListFooterComponent={
          hasMore ? (
            <Button
              label="Показать ещё"
              variant="secondary"
              loading={loadingMore}
              onPress={() => {
                if (!cursor) return;
                setLoadingMore(true);
                load(false, cursor)
                  .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить следующую страницу.'))
                  .finally(() => setLoadingMore(false));
              }}
            />
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  header: { gap: 10 },
  filter: { color: colors.primaryDark, fontSize: 14, fontWeight: '700' },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  pressed: { opacity: 0.84 },
});
