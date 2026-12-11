import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { getPatientSources } from '../api/resources';
import type { PatientSource } from '../api/types';
import { Banner, EmptyState, LoadingBlock, Screen } from '../components/ui';
import { colors, radius } from '../theme/colors';

export function SourcesScreen() {
  const [items, setItems] = useState<PatientSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (fresh: boolean) => {
    const list = await getPatientSources(fresh);
    setItems(list);
    setError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false)
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить источники.'))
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
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось обновить источники.'))
                .finally(() => setRefreshing(false));
            }}
          />
        }
        ListHeaderComponent={error ? <Banner text={error} /> : loading ? <LoadingBlock /> : null}
        ListEmptyComponent={!loading && !error ? <EmptyState title="Источников нет" text="Справочник пуст." /> : null}
        renderItem={({ item }) => (
          <Text style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            {'\n'}
            <Text style={styles.meta}>№{item.id}</Text>
          </Text>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    overflow: 'hidden',
  },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13 },
});
