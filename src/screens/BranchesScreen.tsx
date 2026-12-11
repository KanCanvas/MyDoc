import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getBranches } from '../api/resources';
import type { Branch } from '../api/types';
import { Banner, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { MoreStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

export function BranchesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MoreStackParamList>>();
  const [items, setItems] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (fresh: boolean) => {
    const page = await getBranches({ limit: 50 }, fresh);
    setItems(page.items);
    setError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false)
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить филиалы.'))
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
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось обновить филиалы.'))
                .finally(() => setRefreshing(false));
            }}
          />
        }
        ListHeaderComponent={error ? <Banner text={error} /> : loading ? <LoadingBlock /> : null}
        ListEmptyComponent={!loading && !error ? <EmptyState title="Филиалов нет" text="Список пуст." /> : null}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('BranchDetail', { branch: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.short_name} · {item.director || 'директор не указан'}</Text>
            <Text style={styles.meta}>БИН {item.bin || '—'}</Text>
          </Pressable>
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
    gap: 4,
  },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  pressed: { opacity: 0.84 },
});
