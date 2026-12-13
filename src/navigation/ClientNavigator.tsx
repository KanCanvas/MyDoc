import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BodyConcernsScreen } from '../screens/BodyConcernsScreen';
import { BookingHelpScreen } from '../screens/BookingHelpScreen';
import { BookTimeScreen } from '../screens/BookTimeScreen';
import { ClientHomeScreen } from '../screens/ClientHomeScreen';
import { ClinicPickScreen } from '../screens/ClinicPickScreen';
import { ConcernDoctorsScreen } from '../screens/ConcernDoctorsScreen';
import { DoctorsScreen } from '../screens/DoctorsScreen';
import { MyAppointmentsScreen } from '../screens/MyAppointmentsScreen';
import { PregnancyDoctorsScreen } from '../screens/PregnancyDoctorsScreen';
import { colors } from '../theme/colors';
import type { ClientStackParamList } from './types';

const Stack = createNativeStackNavigator<ClientStackParamList>();

export function ClientNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontWeight: '600' },
        headerBackTitle: 'Назад',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="ClientHome" component={ClientHomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ClinicPick" component={ClinicPickScreen} options={{ title: 'Клиника' }} />
      <Stack.Screen name="Doctors" component={DoctorsScreen} options={{ title: 'Врачи' }} />
      <Stack.Screen name="BookingHelp" component={BookingHelpScreen} options={{ title: 'Помощь записи' }} />
      <Stack.Screen name="BodyConcerns" component={BodyConcernsScreen} options={{ title: 'Что беспокоит' }} />
      <Stack.Screen name="PregnancyDoctors" component={PregnancyDoctorsScreen} options={{ title: 'Беременность' }} />
      <Stack.Screen name="ConcernDoctors" component={ConcernDoctorsScreen} options={{ title: 'Врачи' }} />
      <Stack.Screen name="BookTime" component={BookTimeScreen} options={{ title: 'Запись' }} />
      <Stack.Screen name="MyAppointments" component={MyAppointmentsScreen} options={{ title: 'Мои записи' }} />
    </Stack.Navigator>
  );
}
