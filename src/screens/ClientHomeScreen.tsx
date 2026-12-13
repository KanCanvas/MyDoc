import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { clientFullName } from '../auth/clientAccount';
import { useSession } from '../auth/session';
import { Banner, Button, Card, InfoRow, Screen, ScreenHeader } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { getAttachment, removeAttachment, type ClinicAttachment } from '../patient/attachments';
import { colors } from '../theme/colors';

export function ClientHomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const { client, logout } = useSession();
  const [attachment, setAttachment] = useState<ClinicAttachment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const name = client ? `${client.firstName} ${client.lastName}` : 'Пациент';

  const load = useCallback(async () => {
    if (!client) return;
    setAttachment(await getAttachment(client.phone));
  }, [client]);

  useFocusEffect(
    useCallback(() => {
      load().catch(() => setError('Не удалось открыть заявку на прикрепление.'));
    }, [load]),
  );

  async function cancelRequest() {
    if (!client) return;
    await removeAttachment(client.phone);
    setAttachment(null);
  }

  const attached = attachment?.status === 'attached' && attachment.patientId;

  return (
    <Screen insetTop>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader eyebrow="Пациент" title={name} subtitle="Онлайн-запись в клинику" />
        <View style={styles.body}>
          {client ? (
            <Card>
              <InfoRow label="ФИО" value={clientFullName(client)} />
              <InfoRow label="Телефон" value={client.phone} />
              <InfoRow label="ИИН" value={client.iin} />
            </Card>
          ) : null}
          {error ? <Banner text={error} /> : null}
          {attachment?.status === 'pending' ? (
            <Card>
              <Text style={styles.clinic}>{attachment.branchName}</Text>
              <Text style={styles.note}>Заявка отправлена. Запись откроется после того, как подписчик клиники прикрепит вас.</Text>
              <Button label="Отменить заявку" variant="secondary" onPress={cancelRequest} />
            </Card>
          ) : null}
          {attached ? (
            <Card>
              <Text style={styles.clinic}>{attachment.branchName}</Text>
              <Text style={styles.note}>Вы прикреплены к этой клинике и можете выбрать врача.</Text>
              <Button
                label="Записаться к врачу"
                onPress={() =>
                  navigation.navigate('Doctors', {
                    branchId: attachment.branchId,
                    branchName: attachment.branchName,
                    patientId: attachment.patientId as number,
                  })
                }
              />
              <Button
                label="Мои записи"
                variant="secondary"
                onPress={() =>
                  navigation.navigate('MyAppointments', {
                    patientId: attachment.patientId as number,
                    branchId: attachment.branchId,
                    branchName: attachment.branchName,
                  })
                }
              />
            </Card>
          ) : null}
          {!attachment ? <Button label="Выбрать клинику" onPress={() => navigation.navigate('ClinicPick')} /> : null}
          <Button label="Выйти" variant="secondary" onPress={logout} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 28,
  },
  body: {
    paddingHorizontal: 20,
    gap: 16,
  },
  clinic: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  note: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
  },
});
