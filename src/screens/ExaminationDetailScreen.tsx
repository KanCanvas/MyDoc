import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { Card, InfoRow, Screen } from '../components/ui';
import type { MoreStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { formatDate, formatStamp } from '../utils/format';

type Route = RouteProp<MoreStackParamList, 'ExaminationDetail'>;

export function ExaminationDetailScreen() {
  const { seeing } = useRoute<Route>().params;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <InfoRow label="Осмотр" value={`№${seeing.id}`} />
          <InfoRow label="Пациент" value={`№${seeing.patient_id}`} />
          <InfoRow label="Врач" value={`№${seeing.user_id}`} />
          <InfoRow label="Филиал" value={`№${seeing.branch_id}`} />
          <InfoRow label="Статус" value={seeing.status} />
          <InfoRow label="Дата" value={formatDate(seeing.create_date)} />
          <InfoRow label="Обновлён" value={formatStamp(seeing.last_update_time)} />
        </Card>
        <Text style={styles.section}>Детали</Text>
        {seeing.details?.length ? (
          seeing.details.map((detail) => (
            <Card key={detail.detail_id}>
              <InfoRow label="Группа" value={detail.group_name || `№${detail.group_num}`} />
              <InfoRow label="Данные" value={detail.data} />
            </Card>
          ))
        ) : (
          <Text style={styles.empty}>В осмотре нет заполненных блоков.</Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  section: { color: colors.text, fontSize: 18, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: 15 },
});
