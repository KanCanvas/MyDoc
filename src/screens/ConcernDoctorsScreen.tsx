import { useCallback, useLayoutEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getBookingServices, getBookingStaff } from '../api/resources';
import type { BookingStaff } from '../api/types';
import { areaHint, concernById, consultationServices } from '../booking/bodyGuide';
import { Banner, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

function initials(fullname: string): string {
  const parts = fullname.split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function ConcernDoctorsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'ConcernDoctors'>>();
  const { branchId, patientId, areaId, concernId } = route.params;
  const concern = concernById(areaId, concernId);
  const [items, setItems] = useState<BookingStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({ title: concern?.title ?? 'Врачи' });
  }, [concern?.title, navigation]);

  const load = useCallback(async () => {
    const catalog = await getBookingServices(branchId);
    const services = consultationServices(catalog.services, concernId);
    const linked = services.length > 0 ? await getBookingStaff(branchId, services.map((service) => service.id).join(',')) : [];
    setItems(linked);
    setError(null);
  }, [areaId, branchId, concernId]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось подобрать врачей.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.lead}>{areaHint(areaId, concernId)}</Text>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Подбираем врачей" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Подходящих врачей нет" text="В онлайн-записи сейчас нет свободного врача по этому вопросу." />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => navigation.navigate('BookTime', { branchId, patientId, doctor: item, concernId })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(item.fullname)}</Text>
            </View>
            <View style={styles.text}>
              <Text style={styles.name}>{item.fullname}</Text>
              <Text style={styles.meta}>{item.position || 'Врач'}</Text>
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
