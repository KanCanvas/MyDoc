import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { bodyAreas } from '../booking/bodyGuide';
import { Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

export function BookingHelpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'BookingHelp'>>();
  const { branchId, patientId } = route.params;

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={styles.lead}>Выберите область, которая беспокоит. Макет человека добавим отдельно.</Text>
        {bodyAreas.map((area) => (
          <Pressable
            key={area.id}
            onPress={() => navigation.navigate('BodyConcerns', { branchId, patientId, areaId: area.id })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.name}>{area.title}</Text>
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
