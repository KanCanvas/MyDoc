import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '../auth/session';
import { Banner, Button, Screen, TextField } from '../components/ui';
import { API_TOKEN } from '../config/api';
import { colors, radius } from '../theme/colors';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { loginClient, loginSubscriber } = useSession();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(API_TOKEN);
  const [error, setError] = useState<string | null>(null);
  const [subscriberError, setSubscriberError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [subscriberOpen, setSubscriberOpen] = useState(false);

  async function submitClient() {
    setLoading(true);
    setError(null);
    try {
      await loginClient(phone, password);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось войти.');
    } finally {
      setLoading(false);
    }
  }

  async function submitSubscriber() {
    setLoading(true);
    setSubscriberError(null);
    try {
      await loginSubscriber(token);
      setSubscriberOpen(false);
    } catch (cause) {
      setSubscriberError(cause instanceof Error ? cause.message : 'Не удалось войти.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen insetTop>
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.form}>
          <Text style={styles.title}>Авторизация</Text>
          <Text style={styles.subtitle}>Вход для пациента клиники</Text>
          <TextField
            label="Номер телефона"
            value={phone}
            onChangeText={setPhone}
            placeholder="77009582989"
            keyboardType="phone-pad"
          />
          <TextField
            label="Пароль"
            value={password}
            onChangeText={setPassword}
            placeholder="Пароль"
            secureTextEntry
          />
          {error ? <Banner text={error} /> : null}
          <Button label="Войти" onPress={submitClient} loading={loading && !subscriberOpen} />
        </View>
        <Button label="Я подписчик" variant="secondary" onPress={() => setSubscriberOpen(true)} />
      </View>

      <Modal visible={subscriberOpen} animationType="slide" transparent onRequestClose={() => setSubscriberOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSubscriberOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Вход подписчика</Text>
            <Text style={styles.sheetText}>Токен кабинета клиники</Text>
            <TextInput
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.tokenInput}
            />
            {subscriberError ? <Banner text={subscriberError} /> : null}
            <Button label="Войти" onPress={submitSubscriber} loading={loading && subscriberOpen} />
            <Button label="Закрыть" variant="secondary" onPress={() => setSubscriberOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 48,
  },
  form: {
    gap: 16,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 8,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(22, 32, 51, 0.35)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 12,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 99,
    backgroundColor: colors.border,
    marginBottom: 8,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  sheetText: {
    color: colors.muted,
    fontSize: 15,
  },
  tokenInput: {
    minHeight: 56,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 16,
  },
});
