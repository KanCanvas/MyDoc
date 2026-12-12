import { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getBookingStaff } from '../api/resources';
import type { BookingStaff } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

function initials(fullname: string): string {
  const parts = fullname.split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function DoctorsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'Doctors'>>();
  const { branchId, branchName, patientId } = route.params;
  const [items, setItems] = useState<BookingStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: branchName });
  }, [branchName, navigation]);

  const load = useCallback(async () => {
    const staff = await getBookingStaff(branchId);
    setItems(staff);
    setError(null);
  }, [branchId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить врачей.'))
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
              load()
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось обновить врачей.'))
                .finally(() => setRefreshing(false));
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.lead}>Врачи со свободными окнами</Text>
            <Button
              label="Помощь записи?"
              variant="secondary"
              onPress={() => navigation.navigate('BookingHelp', { branchId, branchName, patientId })}
            />
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Запрашиваем врачей" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Врачей нет" text="В этой клинике сейчас нет свободных окон для онлайн-записи." />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('BookTime', { branchId, patientId, doctor: item })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(item.fullname)}</Text>
            </View>
            <View style={styles.text}>
              <Text style={styles.name}>{item.fullname}</Text>
              <Text style={styles.meta}>{item.position || 'Врач'}</Text>
              {item.rating ? <Text style={styles.meta}>{item.rating} из 5</Text> : null}
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  header: { gap: 12, marginBottom: 4 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primaryDark, fontSize: 15, fontWeight: '700' },
  text: { flex: 1, gap: 2 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  chevron: { color: colors.primary, fontSize: 22 },
  pressed: { opacity: 0.84 },
});
