import { ScrollView, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';

import { Card, InfoRow, Screen } from '../components/ui';
import type { MoreStackParamList } from '../navigation/types';

type Route = RouteProp<MoreStackParamList, 'BranchDetail'>;

export function BranchDetailScreen() {
  const { branch } = useRoute<Route>().params;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <InfoRow label="Название" value={branch.name} />
          <InfoRow label="Кратко" value={branch.short_name} />
          <InfoRow label="Директор" value={branch.director} />
          <InfoRow label="БИН" value={branch.bin} />
          <InfoRow label="Номер" value={branch.id} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20 },
});
