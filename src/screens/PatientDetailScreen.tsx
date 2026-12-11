import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { Card, InfoRow, Screen } from '../components/ui';
import type { PatientsStackParamList, RootTabParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatDob, formatStamp, sexLabel, yesNo } from '../utils/format';

type Route = RouteProp<PatientsStackParamList, 'PatientDetail'>;
type Nav = CompositeNavigationProp<
  NativeStackNavigationProp<PatientsStackParamList, 'PatientDetail'>,
  BottomTabNavigationProp<RootTabParamList>
>;

export function PatientDetailScreen() {
  const route = useRoute<Route>();
  const navigation = useNavigation<Nav>();
  const patient = route.params.patient;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.name}>{patient.fio}</Text>
        <Text style={styles.meta}>Карта №{patient.id}</Text>
        <View style={styles.links}>
          <Pressable
            onPress={() =>
              navigation.navigate('JournalTab', {
                screen: 'JournalList',
                params: { patientId: patient.id },
              })
            }
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={styles.linkText}>Записи</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              navigation.navigate('MoreTab', {
                screen: 'Examinations',
                params: { patientId: patient.id },
              })
            }
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          >
            <Text style={styles.linkText}>Осмотры</Text>
          </Pressable>
        </View>
        <Card>
          <InfoRow label="Дата рождения" value={formatDob(patient.dob)} />
          <InfoRow label="Пол" value={sexLabel(patient.sex)} />
          <InfoRow label="Телефон" value={patient.phone} />
          <InfoRow label="ИИН" value={patient.iin} />
          <InfoRow label="Резидент РК" value={patient.resident === 1 ? 'Да' : 'Нет'} />
          <InfoRow label="Паспорт" value={patient.passport} />
        </Card>
        <Card>
          <InfoRow label="Филиал" value={patient.branch_id} />
          <InfoRow label="Адрес" value={patient.address} />
          <InfoRow label="Квартира" value={patient.flat_num} />
          <InfoRow label="Город" value={patient.pac_city} />
          <InfoRow label="Несовершеннолетний" value={yesNo(patient.is_teen)} />
          <InfoRow label="Онлайн-доступ" value={yesNo(patient.online_access)} />
          <InfoRow label="Уведомления" value={yesNo(patient.send_notice)} />
          <InfoRow label="Обновлён" value={formatStamp(patient.last_update_time)} />
          <InfoRow label="Комментарий" value={patient.description} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 12,
    paddingBottom: 32,
  },
  name: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  meta: {
    color: colors.muted,
    fontSize: 14,
    marginTop: -6,
  },
  links: {
    flexDirection: 'row',
    gap: 8,
  },
  link: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
  },
  linkText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
