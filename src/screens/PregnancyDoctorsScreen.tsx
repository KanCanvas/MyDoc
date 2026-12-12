import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getBookingServices, getBookingStaff } from '../api/resources';
import type { BookingStaff } from '../api/types';
import { isPregnancyDoctor, isPregnancyService } from '../booking/bodyGuide';
import { Banner, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

function initials(fullname: string): string {
  const parts = fullname.split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase();
}

export function PregnancyDoctorsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'PregnancyDoctors'>>();
  const { branchId, patientId } = route.params;
  const [items, setItems] = useState<BookingStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const catalog = await getBookingServices(branchId);
    const serviceIds = catalog.services.filter((service) => isPregnancyService(service.name)).map((service) => service.id);
    const staff = serviceIds.length
      ? await getBookingStaff(branchId, serviceIds.join(','))
      : (await getBookingStaff(branchId)).filter((doctor) => isPregnancyDoctor(doctor.position));
    setItems(staff);
    setError(null);
  }, [branchId]);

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
            <Text style={styles.lead}>Врачи клиники, к которым можно обратиться по беременности.</Text>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Подбираем врачей" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <EmptyState title="Подходящих врачей нет" text="Сейчас в онлайн-записи нет гинеколога или акушера со свободным окном." />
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
