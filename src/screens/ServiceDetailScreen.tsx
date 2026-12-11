import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { Card, InfoRow, Pill, Screen } from '../components/ui';
import type { ServicesStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { formatMoney, yesNo } from '../utils/format';

type Route = RouteProp<ServicesStackParamList, 'ServiceDetail'>;

export function ServiceDetailScreen() {
  const { service } = useRoute<Route>().params;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Pill label={service.status === 1 ? 'Активна' : 'Неактивна'} tone={service.status === 1 ? 'success' : 'neutral'} />
        <Text style={styles.title}>{service.name}</Text>
        {service.isonline === 1 && service.onlinename ? <Text style={styles.online}>{service.onlinename}</Text> : null}
        <Card>
          <InfoRow label="Стоимость" value={formatMoney(service.cost)} />
          <InfoRow label="Длительность" value={`${service.duration} мин`} />
          <InfoRow label="Формат" value={service.isonline === 1 ? 'Онлайн' : 'В клинике'} />
          <InfoRow label="Категория" value={`№${service.cat_id}`} />
          <InfoRow label="Филиал" value={`№${service.branch_id}`} />
          <InfoRow label="Описание" value={service.description} />
          <InfoRow label="Показывать в MyDoc" value={yesNo(service.show_mydoc)} />
          <InfoRow label="Показывать на сайте" value={yesNo(service.show_onsite)} />
          <InfoRow label="Уведомление" value={yesNo(service.send_notice)} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12, paddingBottom: 32 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  online: { color: colors.muted, fontSize: 15, marginTop: -4 },
});
