import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { clientFullName } from '../auth/clientAccount';
import { useSession } from '../auth/session';
import { getClinicBranches } from '../api/resources';
import type { Branch } from '../api/types';
import { Banner, EmptyState, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { saveAttachment } from '../patient/attachments';
import { colors, radius } from '../theme/colors';

export function ClinicPickScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const { client } = useSession();
  const [items, setItems] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const page = await getClinicBranches();
    setItems(page.items);
    setError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось загрузить клиники.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  async function send(branch: Branch) {
    if (!client || sendingId) return;
    setSendingId(branch.id);
    setError(null);
    try {
      await saveAttachment({
        phone: client.phone,
        fullName: clientFullName(client),
        iin: client.iin,
        dob: client.dob,
        sex: client.sex,
        branchId: branch.id,
        branchName: branch.name,
        status: 'pending',
        patientId: null,
        requestedAt: new Date().toISOString(),
      });
      navigation.goBack();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось отправить заявку.');
    } finally {
      setSendingId(null);
    }
  }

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
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Не удалось обновить клиники.'))
                .finally(() => setRefreshing(false));
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.lead}>Выберите филиал. Заявку подтверждает подписчик клиники.</Text>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Запрашиваем филиалы" /> : null}
          </View>
        }
        ListEmptyComponent={!loading && !error ? <EmptyState title="Филиалов нет" text="Для этого токена нет доступных клиник." /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            disabled={sendingId !== null}
            onPress={() => send(item)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed, sendingId === item.id && styles.sending]}
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.meta}>{item.short_name}</Text>
            <Text style={styles.action}>{sendingId === item.id ? 'Отправляем заявку' : 'Отправить заявку'}</Text>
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
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
  action: { color: colors.primary, fontSize: 14, fontWeight: '700', marginTop: 6 },
  sending: { opacity: 0.7 },
  pressed: { opacity: 0.84 },
});
