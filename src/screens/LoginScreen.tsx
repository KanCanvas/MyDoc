import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useSession } from '../auth/session';
import { Banner, Button, Screen } from '../components/ui';
import { API_TOKEN } from '../config/api';
import { colors, radius } from '../theme/colors';

export function LoginScreen() {
  const { login } = useSession();
  const [token, setToken] = useState(API_TOKEN);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      await login(token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось войти.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen insetTop>
      <View style={styles.content}>
        <Text style={styles.title}>Авторизация</Text>
        <TextInput
          value={token}
          onChangeText={setToken}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        {error ? <Banner text={error} /> : null}
        <Button label="Войти" onPress={submit} loading={loading} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 80,
    gap: 16,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  input: {
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 16,
  },
});
