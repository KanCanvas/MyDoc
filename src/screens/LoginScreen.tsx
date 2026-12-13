import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getClinicDoctors } from '../api/resources';
import type { DoctorProfile } from '../auth/doctorAccount';
import { useSession } from '../auth/session';
import { Banner, Button, LoadingBlock, Screen, TextField } from '../components/ui';
import { API_TOKEN } from '../config/api';
import { colors, radius } from '../theme/colors';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { loginClient, loginSubscriber, loginDoctor } = useSession();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(API_TOKEN);
  const [error, setError] = useState<string | null>(null);
  const [subscriberError, setSubscriberError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [subscriberOpen, setSubscriberOpen] = useState(false);
  const [doctorOpen, setDoctorOpen] = useState(false);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [doctorPassword, setDoctorPassword] = useState('');
  const [doctorError, setDoctorError] = useState<string | null>(null);
  const [doctorsLoading, setDoctorsLoading] = useState(false);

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

  async function openDoctors() {
    setDoctorOpen(true);
    setDoctorError(null);
    setDoctorsLoading(true);
    try {
      const list = await getClinicDoctors();
      setDoctors(list);
      setDoctorId(list[0] ? doctorKey(list[0]) : null);
    } catch (cause) {
      setDoctorError(cause instanceof Error ? cause.message : 'Не удалось загрузить врачей.');
    } finally {
      setDoctorsLoading(false);
    }
  }

  async function submitDoctor() {
    const profile = doctors.find((item) => doctorKey(item) === doctorId);
    if (!profile) {
      setDoctorError('Выберите врача.');
      return;
    }
    setLoading(true);
    setDoctorError(null);
    try {
      await loginDoctor(profile, doctorPassword);
      setDoctorOpen(false);
    } catch (cause) {
      setDoctorError(cause instanceof Error ? cause.message : 'Не удалось войти.');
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
        <View style={styles.alt}>
          <Button label="Я врач" variant="secondary" onPress={openDoctors} />
          <Button label="Я подписчик" variant="secondary" onPress={() => setSubscriberOpen(true)} />
        </View>
      </View>

      <Modal visible={doctorOpen} animationType="slide" transparent onRequestClose={() => setDoctorOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setDoctorOpen(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]} onPress={() => undefined}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Вход врача</Text>
            <Text style={styles.sheetText}>Врачи онлайн-записи этой клиники. Пароль у всех один.</Text>
            {doctorsLoading ? <LoadingBlock label="Запрашиваем врачей" /> : null}
            {doctorError ? <Banner text={doctorError} /> : null}
            <ScrollView style={styles.doctorList} keyboardShouldPersistTaps="handled">
              {doctors.map((item) => {
                const key = doctorKey(item);
                const active = key === doctorId;
                return (
                  <Pressable key={key} onPress={() => setDoctorId(key)} style={[styles.doctorRow, active && styles.doctorRowActive]}>
                    <Text style={[styles.doctorName, active && styles.doctorNameActive]}>{item.fullname}</Text>
                    <Text style={styles.doctorMeta}>
                      {item.position} · {item.branchName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <TextField
              label="Пароль"
              value={doctorPassword}
              onChangeText={setDoctorPassword}
              placeholder="doctor"
              secureTextEntry
            />
            <Button label="Войти" onPress={submitDoctor} loading={loading && doctorOpen} disabled={doctorsLoading || doctors.length === 0} />
            <Button label="Закрыть" variant="secondary" onPress={() => setDoctorOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>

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

function doctorKey(doctor: DoctorProfile): string {
  return `${doctor.branchId}:${doctor.id}`;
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
  alt: { gap: 10 },
  doctorList: { maxHeight: 240 },
  doctorRow: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 8,
  },
  doctorRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  doctorName: { color: colors.text, fontSize: 16, fontWeight: '600' },
  doctorNameActive: { color: colors.primaryDark },
  doctorMeta: { color: colors.muted, fontSize: 13, marginTop: 2 },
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
