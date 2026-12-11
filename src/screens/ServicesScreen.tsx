import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getServiceCategories, getServices } from '../api/resources';
import type { ClinicService, ServiceCategory } from '../api/types';
import { isOffsetPagination } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Screen, ScreenHeader } from '../components/ui';
import type { ServicesStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatMoney } from '../utils/format';

export function ServicesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ServicesStackParamList>>();
  const [draft, setDraft] = useState('');
  const [name, setName] = useState('');
  const [categories, setCategories] = useState<Record<number, string>>({});
  const categoriesLoaded = useRef(false);
  const [items, setItems] = useState<ClinicService[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (fresh: boolean, nextPage = 1) => {
      if (nextPage === 1 && !categoriesLoaded.current) {
        const categoryList = await getServiceCategories({}, fresh);
        categoriesLoaded.current = true;
        setCategories(Object.fromEntries(categoryList.map((category: ServiceCategory) => [category.id, category.name])));
      }
      const result = await getServices({ page: nextPage, limit: 30, name, status: 1 }, fresh);
      const pagination = result.pagination;
      setHasMore(isOffsetPagination(pagination) ? nextPage < pagination.TotalPages : false);
      setPage(nextPage);
      setItems((current) => (nextPage > 1 ? [...current, ...result.items] : result.items));
      setError(null);
    },
    [name],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false)
        .catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : 'Не удалось загрузить услуги.');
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
                  setError(cause instanceof Error ? cause.message : 'Не удалось обновить услуги.');
                })
                .finally(() => setRefreshing(false));
            }}
          />
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader eyebrow="Прайс" title="Услуги" subtitle="Активные услуги филиалов." />
            <View style={styles.search}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Название услуги"
                placeholderTextColor={colors.faint}
                style={styles.input}
              />
              <Button label="Найти" onPress={() => setName(draft.trim())} />
            </View>
            {error ? <Banner text={error} /> : null}
            {loading && items.length === 0 ? <LoadingBlock label="Запрашиваем услуги" /> : null}
          </View>
        }
        ListEmptyComponent={!loading && !error ? <EmptyState title="Услуг нет" text="По этому названию ничего не найдено." /> : null}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('ServiceDetail', { service: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{categories[item.cat_id] ?? `Категория ${item.cat_id}`}</Text>
            <View style={styles.rowBottom}>
              <Text style={styles.price}>{formatMoney(item.cost)}</Text>
              <Text style={styles.meta}>{item.isonline === 1 ? 'Онлайн' : 'В клинике'} · {item.duration} мин</Text>
            </View>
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
                  setLoadingMore(true);
                  load(false, page + 1)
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
  list: { paddingBottom: 28, gap: 10 },
  headerBlock: { gap: 12, marginBottom: 6 },
  search: { paddingHorizontal: 20, gap: 10 },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 16,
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
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  price: { color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  more: { paddingHorizontal: 20, paddingTop: 8 },
  pressed: { opacity: 0.84 },
});
