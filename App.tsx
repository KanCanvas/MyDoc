import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SessionProvider, useSession } from './src/auth/session';
import { ClientNavigator } from './src/navigation/ClientNavigator';
import { RootNavigator } from './src/navigation/RootNavigator';
import { DoctorHomeScreen } from './src/screens/DoctorHomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { colors } from './src/theme/colors';

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.background,
    primary: colors.primary,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
};

function Gate() {
  const { role } = useSession();
  if (role === 'subscriber') {
    return (
      <NavigationContainer theme={navigationTheme}>
        <RootNavigator />
      </NavigationContainer>
    );
  }
  if (role === 'doctor') {
    return (
      <NavigationContainer theme={navigationTheme}>
        <DoctorHomeScreen />
      </NavigationContainer>
    );
  }
  if (role === 'client') {
    return (
      <NavigationContainer theme={navigationTheme}>
        <ClientNavigator />
      </NavigationContainer>
    );
  }
  return <LoginScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SessionProvider>
        <Gate />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
