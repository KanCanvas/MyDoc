import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { patientPhone } from '../auth/clientAccount';
import { createPatient, getCountries, getPatientSources, getPatients } from '../api/resources';
import type { Country } from '../api/types';
import { Banner, Button, EmptyState, LoadingBlock, Screen } from '../components/ui';
import { listAttachments, saveAttachment, type ClinicAttachment } from '../patient/attachments';
import { colors, radius } from '../theme/colors';

function countryIdOf(countries: Country[]): number {
  const kazakhstan = countries.find((country) => country.name.toLowerCase().includes('казах'));
  return kazakhstan?.id ?? countries[0]?.id ?? 1;
}

export function AttachmentRequestsScreen() {
  const [items, setItems] = useState<ClinicAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyPhone, setBusyPhone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const all = await listAttachments();
    setItems(all.filter((item) => item.status === 'pending'));
    setError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load()
        .catch(() => setError('Не удалось открыть заявки.'))
        .finally(() => setLoading(false));
    }, [load]),
  );

  async function attach(request: ClinicAttachment) {
    setBusyPhone(request.phone);
    setError(null);
    try {
      const existing = await getPatients({ iin: request.iin, limit: 20 }, true);
      const matches = existing.items.filter((item) => item.iin === request.iin);
      let patientId = (matches.find((item) => item.branch_id === request.branchId) ?? matches[0])?.id;
      if (!patientId) {
        const sources = await getPatientSources(true);
        const sourceId = sources[0]?.id;
        if (!sourceId) throw new Error('В справочнике нет источника пациента.');
        const countries = await getCountries(true).catch(() => [] as Country[]);
        const created = await createPatient({
          branch_id: request.branchId,
          source: sourceId,
          country_id: countryIdOf(countries),
          cl_name: request.fullName,
          cl_dob: request.dob,
          cl_sex: request.sex,
          cl_phone: patientPhone(request.phone),
          cl_resident: 1,
          cl_iin: request.iin,
        });
        patientId = created.id;
      }
      await saveAttachment({ ...request, phone: patientPhone(request.phone), status: 'attached', patientId });
      setItems((current) => current.filter((item) => item.phone !== request.phone));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось прикрепить пациента.');
    } finally {
      setBusyPhone(null);
    }
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => item.phone}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {error ? <Banner text={error} /> : null}
            {loading ? <LoadingBlock label="Открываем заявки" /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? <EmptyState title="Заявок нет" text="Пациенты ещё не просили прикрепление к клинике." /> : undefined
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.name}>{item.fullName}</Text>
            <Text style={styles.meta}>{item.phone}</Text>
            <Text style={styles.meta}>ИИН {item.iin}</Text>
            <Text style={styles.meta}>{item.branchName}</Text>
            <Button label="Прикрепить" onPress={() => attach(item)} loading={busyPhone === item.phone} disabled={busyPhone !== null} />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, gap: 10, paddingBottom: 32 },
  header: { gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 14 },
});
