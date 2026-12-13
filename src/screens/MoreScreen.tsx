import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useSession } from '../auth/session';
import { Button, Screen, ScreenHeader } from '../components/ui';
import type { MoreStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

const links: Array<{ title: string; text: string; screen: 'Branches' | 'Examinations' | 'Sources' | 'AttachmentRequests' | 'CancelRequests' }> = [
  { title: 'Заявки', text: 'Прикрепление пациентов к клинике', screen: 'AttachmentRequests' },
  { title: 'Отмены', text: 'Пациент просит снять запись', screen: 'CancelRequests' },
  { title: 'Филиалы', text: 'Название, директор и БИН', screen: 'Branches' },
  { title: 'Осмотры', text: 'Карты осмотров пациентов', screen: 'Examinations' },
  { title: 'Источники', text: 'Откуда приходят пациенты', screen: 'Sources' },
];

export function MoreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MoreStackParamList>>();
  const { logout } = useSession();

  return (
    <Screen insetTop>
      <ScreenHeader eyebrow="Справочники" title="Ещё" subtitle="Разделы, которые нужны реже." />
      <View style={styles.list}>
        {links.map((link) => (
          <Pressable
            key={link.screen}
            onPress={() => navigation.navigate(link.screen)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.text}>
              <Text style={styles.title}>{link.title}</Text>
              <Text style={styles.caption}>{link.text}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
        <Button label="Выйти из кабинета" variant="secondary" onPress={logout} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 20,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  text: {
    flex: 1,
    gap: 3,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  caption: {
    color: colors.muted,
    fontSize: 14,
  },
  chevron: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.84,
  },
});
