import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { Card, InfoRow, Pill, Screen } from '../components/ui';
import type { JournalStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { formatDay, formatMoney, formatStamp, formatTime, journalStatusLabel, journalStatusTone, yesNo } from '../utils/format';

type Route = RouteProp<JournalStackParamList, 'JournalDetail'>;

export function JournalDetailScreen() {
  const { record } = useRoute<Route>().params;
  const activeDetails = record.details.filter((detail) => detail.detail_status !== 0);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Pill label={journalStatusLabel[record.status] ?? `Статус ${record.status}`} tone={journalStatusTone(record.status)} />
        <Text style={styles.title}>{formatDay(record.day)}</Text>
        <Text style={styles.time}>
          {formatTime(record.timefrom)} – {formatTime(record.timeto)}
        </Text>
        <Card>
          <InfoRow label="Запись" value={`№${record.id}`} />
          <InfoRow label="Пациент" value={`№${record.patient_id}`} />
          <InfoRow label="Врач" value={`№${record.master_id}`} />
          <InfoRow label="Филиал" value={`№${record.branch_id}`} />
          <InfoRow label="Комментарий" value={record.comment} />
          <InfoRow label="СМС" value={yesNo(record.send_notice)} />
          <InfoRow label="Источник записи" value={record.reg_from} />
          <InfoRow label="Обновлена" value={formatStamp(record.last_update_time)} />
        </Card>
        <Text style={styles.section}>Услуги</Text>
        {activeDetails.length === 0 ? (
          <Text style={styles.empty}>В записи нет активных услуг.</Text>
        ) : (
          activeDetails.map((detail) => (
            <Card key={detail.detail_id}>
              <InfoRow label="Услуга" value={`№${detail.service_id}`} />
              <InfoRow label="К оплате" value={formatMoney(detail.cost)} />
              <InfoRow label="Цена услуги" value={formatMoney(detail.serv_cost)} />
              <InfoRow label="Длительность, сек" value={detail.duration} />
            </Card>
          ))
        )}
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
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
  },
  time: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '600',
    marginTop: -6,
  },
  section: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  empty: {
    color: colors.muted,
    fontSize: 15,
  },
});
