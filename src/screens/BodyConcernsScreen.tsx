import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useSession } from '../auth/session';
import { areaById, concernsFor, type PatientSex } from '../booking/bodyGuide';
import { Banner, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

export function BodyConcernsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'BodyConcerns'>>();
  const { client } = useSession();
  const { branchId, patientId, areaId } = route.params;
  const [notice, setNotice] = useState<string | null>(null);
  const sex: PatientSex = client?.sex === '0' ? '0' : '1';
  const area = areaById(areaId);
  const concerns = concernsFor(areaId, sex);

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.lead}>
          {area ? area.title : 'Область'}
          {sex === '1' ? '. Для мужчины варианты, которые ему не подходят, скрыты.' : '.'}
        </Text>
        {notice ? <Banner text={notice} tone="info" /> : null}
        {concerns.length === 0 ? (
          <Text style={styles.empty}>Для этой области список врачей пока не настроен.</Text>
        ) : null}
        {concerns.map((concern) => (
          <Pressable
            key={concern.id}
            onPress={() => {
              if (concern.doctors !== 'pregnancy') {
                setNotice('Для этой жалобы подбор врача ещё не подключён.');
                return;
              }
              navigation.navigate('PregnancyDoctors', { branchId, patientId });
            }}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.name}>{concern.title}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10 },
  lead: { color: colors.muted, fontSize: 15, lineHeight: 21, marginBottom: 4 },
  empty: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  name: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  chevron: { color: colors.primary, fontSize: 22 },
  pressed: { opacity: 0.84 },
});
