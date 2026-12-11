import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getPatients } from '../api/resources';
import type { Patient } from '../api/types';
import { isCursorPagination } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Pill, Screen, ScreenHeader } from '../components/ui';
import type { PatientsStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatDob } from '../utils/format';

type SearchMode = 'fio' | 'phone' | 'iin';

const modes: Array<{ id: SearchMode; label: string }> = [
  { id: 'fio', label: 'ФИО' },
  { id: 'phone', label: 'Телефон' },
  { id: 'iin', label: 'ИИН' },
];

export function PatientsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<PatientsStackParamList>>();
  const [mode, setMode] = useState<SearchMode>('fio');
  const [draft, setDraft] = useState('');
  const [applied, setApplied] = useState('');
  const [items, setItems] = useState<Patient[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (fresh: boolean, nextCursor?: string) => {
      const params = {
        cursor: nextCursor,
        limit: 20,
        fio: mode === 'fio' ? applied : undefined,
        phone: mode === 'phone' ? applied : undefined,
        iin: mode === 'iin' ? applied : undefined,
      };
      const page = await getPatients(params, fresh);
      const pagination = page.pagination;
      const more = isCursorPagination(pagination) ? pagination.HasMore : false;
      const next = isCursorPagination(pagination) ? pagination.NextCursor : null;
      setHasMore(Boolean(more && next));
      setCursor(next);
      setItems((current) => (nextCursor ? [...current, ...page.items] : page.items));
      setError(null);
    },
    [applied, mode],
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false).catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Не удалось загрузить пациентов.');
      }).finally(() => setLoading(false));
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
              load(true).catch((cause: unknown) => {
                setError(cause instanceof Error ? cause.message : 'Не удалось обновить список.');
              }).finally(() => setRefreshing(false));
            }}
          />
        }
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader
              eyebrow="Картотека"
              title="Пациенты"
              subtitle="Поиск по базе клиники."
              action={
                <Pressable
                  onPress={() => navigation.navigate('PatientCreate')}
                  style={({ pressed }) => [styles.add, pressed && styles.pressed]}
                >
                  <Text style={styles.addText}>Новый</Text>
                </Pressable>
              }
            />
            <View style={styles.filters}>
              <View style={styles.modes}>
                {modes.map((item) => {
                  const active = item.id === mode;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setMode(item.id)}
                      style={[styles.mode, active && styles.modeActive]}
                    >
                      <Text style={[styles.modeText, active && styles.modeTextActive]}>{item.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={mode === 'fio' ? 'Иванов Иван' : mode === 'phone' ? '77771234567' : '12 цифр'}
                placeholderTextColor={colors.faint}
                style={styles.input}
                keyboardType={mode === 'fio' ? 'default' : 'number-pad'}
              />
              <Button
                label="Найти"
                onPress={() => {
                  setApplied(draft.trim());
                }}
              />
            </View>
            {error ? <Banner text={error} /> : null}
            {loading && items.length === 0 ? <LoadingBlock label="Запрашиваем пациентов" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Никого не нашли" text="Измените запрос или добавьте пациента." />
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('PatientDetail', { patient: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.rowTop}>
              <Text style={styles.name}>{item.fio}</Text>
              <Pill label={item.resident === 1 ? 'Резидент' : 'Нерезидент'} tone="neutral" />
            </View>
            <Text style={styles.meta}>
              {formatDob(item.dob)} · {item.phone || 'телефон не указан'}
            </Text>
            <Text style={styles.meta}>ИИН {item.iin || '—'}</Text>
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
                  load(false, cursor).catch((cause: unknown) => {
                    setError(cause instanceof Error ? cause.message : 'Не удалось загрузить следующую страницу.');
                  }).finally(() => setLoadingMore(false));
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
  filters: {
    paddingHorizontal: 20,
    gap: 10,
  },
  modes: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    gap: 4,
  },
  mode: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 8,
  },
  modeActive: {
    backgroundColor: colors.primarySoft,
  },
  modeText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  modeTextActive: {
    color: colors.primaryDark,
  },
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
  add: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addText: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    alignItems: 'flex-start',
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: colors.muted,
    fontSize: 14,
  },
  more: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  pressed: {
    opacity: 0.84,
  },
});
