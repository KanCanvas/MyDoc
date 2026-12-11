import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getBranches } from '../api/resources';
import type { Branch } from '../api/types';
import { Banner, Card, EmptyState, LoadingBlock, Screen, ScreenHeader } from '../components/ui';
import type { HomeStackParamList, RootTabParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<HomeStackParamList, 'Home'>,
  BottomTabNavigationProp<RootTabParamList>
>;

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (fresh: boolean) => {
    try {
      const page = await getBranches({ limit: 50 }, fresh);
      setBranches(page.items);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось загрузить филиалы.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load(false).finally(() => setLoading(false));
    }, [load]),
  );

  return (
    <Screen insetTop>
      <FlatList
        data={branches}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.primary}
            onRefresh={() => {
              setRefreshing(true);
              load(true).finally(() => setRefreshing(false));
            }}
          />
        }
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader
              eyebrow="Кабинет сотрудника"
              title="Клиника"
              subtitle="Филиалы, пациенты, записи и услуги вашей подписки."
            />
            <View style={styles.summary}>
              <Text style={styles.summaryValue}>{loading && branches.length === 0 ? '—' : branches.length}</Text>
              <Text style={styles.summaryLabel}>доступных филиалов</Text>
            </View>
            {error ? <Banner text={error} /> : null}
            {loading && branches.length === 0 ? <LoadingBlock label="Запрашиваем филиалы" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Филиалов нет" text="Сервер не вернул доступные филиалы для этого токена." />
          ) : null
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('MoreTab', { screen: 'BranchDetail', params: { branch: item } })}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Card>
              <View style={styles.branchTop}>
                <View style={styles.branchMark}>
                  <Text style={styles.branchMarkText}>{item.short_name || 'Ф'}</Text>
                </View>
                <View style={styles.branchBody}>
                  <Text style={styles.branchName}>{item.name}</Text>
                  <Text style={styles.branchMeta}>{item.director || 'Директор не указан'}</Text>
                </View>
              </View>
              <Text style={styles.bin}>БИН {item.bin || '—'}</Text>
            </Card>
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={styles.gap} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingBottom: 28,
    paddingHorizontal: 20,
    gap: 12,
  },
  headerBlock: {
    marginHorizontal: -20,
    gap: 12,
    marginBottom: 8,
  },
  summary: {
    marginHorizontal: 20,
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 2,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  summaryLabel: {
    color: '#D6E6F7',
    fontSize: 15,
  },
  branchTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  branchMark: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchMarkText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  branchBody: {
    flex: 1,
    gap: 2,
  },
  branchName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  branchMeta: {
    color: colors.muted,
    fontSize: 14,
  },
  bin: {
    color: colors.faint,
    fontSize: 13,
  },
  gap: {
    height: 12,
  },
  pressed: {
    opacity: 0.84,
  },
});
