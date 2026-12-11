import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { createPatient, getBranches, getCountries, getPatientSources } from '../api/resources';
import type { Branch, Country, CreatePatientPayload, PatientSource } from '../api/types';
import { Banner, Button, ChoiceField, LoadingBlock, Screen, TextField } from '../components/ui';
import type { PatientsStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

export function PatientCreateScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<PatientsStackParamList>>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sources, setSources] = useState<PatientSource[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [preparing, setPreparing] = useState(true);
  const [prepareError, setPrepareError] = useState<string | null>(null);

  const [branchId, setBranchId] = useState<number | null>(null);
  const [sourceId, setSourceId] = useState<number | null>(null);
  const [countryId, setCountryId] = useState<number | null>(1);
  const [countryDraft, setCountryDraft] = useState('1');
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState<'0' | '1'>('1');
  const [phone, setPhone] = useState('');
  const [resident, setResident] = useState<0 | 1>(1);
  const [iin, setIin] = useState('');
  const [passport, setPassport] = useState('');
  const [address, setAddress] = useState('');
  const [flat, setFlat] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [branchPage, sourceList, countryList] = await Promise.all([
          getBranches({ limit: 50 }),
          getPatientSources(),
          getCountries().catch(() => [] as Country[]),
        ]);
        if (!active) return;
        setBranches(branchPage.items);
        setSources(sourceList);
        setCountries(countryList);
        setBranchId(branchPage.items[0]?.id ?? null);
        setSourceId(sourceList[0]?.id ?? null);
        const kazakhstan = countryList.find((country) => country.id === 1) ?? countryList[0];
        if (kazakhstan) {
          setCountryId(kazakhstan.id);
          setCountryDraft(String(kazakhstan.id));
        }
      } catch (cause) {
        if (active) setPrepareError(cause instanceof Error ? cause.message : 'Не удалось загрузить справочники.');
      } finally {
        if (active) setPreparing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function submit() {
    const nextError = validate();
    if (nextError) {
      setError(nextError);
      setSuccess(null);
      return;
    }
    const payload: CreatePatientPayload = {
      branch_id: branchId as number,
      source: sourceId as number,
      country_id: countryId as number,
      cl_name: name.trim(),
      cl_dob: dob.trim(),
      cl_sex: sex,
      cl_phone: phone.replace(/\D/g, ''),
      cl_resident: resident,
    };
    if (resident === 1) payload.cl_iin = iin.replace(/\D/g, '');
    else payload.cl_passport = passport.trim();
    if (address.trim()) payload.rec_address = address.trim();
    if (flat.trim()) payload.rec_client_flat = flat.trim();

    setSubmitting(true);
    setError(null);
    try {
      const created = await createPatient(payload);
      setSuccess(`Пациент сохранён. Номер карты ${created.id}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось сохранить пациента.');
    } finally {
      setSubmitting(false);
    }
  }

  function validate(): string | null {
    if (!branchId) return 'Выберите филиал.';
    if (!sourceId) return 'Выберите источник пациента.';
    if (!countryId) return 'Укажите страну.';
    if (!name.trim() || name.trim().length > 200) return 'Укажите ФИО, не длиннее 200 символов.';
    if (!/^\d{2}\.\d{2}\.\d{4}$/.test(dob.trim())) return 'Дата рождения нужна в формате дд.мм.гггг.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 11) return 'Телефон нужен целиком, только цифры, вместе с префиксом страны.';
    if (resident === 1 && !/^\d{12}$/.test(iin.replace(/\D/g, ''))) return 'ИИН резидента — 12 цифр.';
    if (resident === 0 && !passport.trim()) return 'Для нерезидента нужен паспорт.';
    return null;
  }

  if (preparing) {
    return (
      <Screen>
        <LoadingBlock label="Загружаем филиалы и источники" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {prepareError ? <Banner text={prepareError} /> : null}
        <Text style={styles.lead}>
          Если пациент с таким ИИН уже есть, сервер вернёт его карту и не создаст дубль.
        </Text>
        <ChoiceField
          label="Филиал"
          value={branchId}
          options={branches.map((branch) => ({ value: branch.id, label: branch.name, hint: branch.short_name }))}
          onChange={setBranchId}
        />
        <ChoiceField
          label="Источник"
          value={sourceId}
          options={sources.map((source) => ({ value: source.id, label: source.name }))}
          onChange={setSourceId}
        />
        {countries.length > 0 ? (
          <ChoiceField
            label="Страна"
            value={countryId}
            options={countries.map((country) => ({
              value: country.id,
              label: country.name,
              hint: country.prefix ? `Префикс ${country.prefix}` : undefined,
            }))}
            onChange={(value) => {
              setCountryId(value);
              setCountryDraft(String(value));
            }}
          />
        ) : (
          <TextField
            label="Страна, ID"
            value={countryDraft}
            onChangeText={(value) => {
              setCountryDraft(value.replace(/\D/g, ''));
              setCountryId(Number(value.replace(/\D/g, '')) || null);
            }}
            keyboardType="number-pad"
            hint="Справочник стран сейчас недоступен. Для Казахстана обычно 1."
          />
        )}
        <TextField label="ФИО" value={name} onChangeText={setName} placeholder="Иванов Иван Иванович" maxLength={200} />
        <TextField label="Дата рождения" value={dob} onChangeText={setDob} placeholder="15.05.1990" keyboardType="number-pad" />
        <Text style={styles.fieldLabel}>Пол</Text>
        <View style={styles.segment}>
          <SegmentButton label="Мужской" active={sex === '1'} onPress={() => setSex('1')} />
          <SegmentButton label="Женский" active={sex === '0'} onPress={() => setSex('0')} />
        </View>
        <TextField
          label="Телефон"
          value={phone}
          onChangeText={setPhone}
          placeholder="77771234567"
          keyboardType="phone-pad"
          hint="Только цифры, с префиксом страны. Для Казахстана 11 цифр."
        />
        <Text style={styles.fieldLabel}>Резидентство</Text>
        <View style={styles.segment}>
          <SegmentButton label="Резидент РК" active={resident === 1} onPress={() => setResident(1)} />
          <SegmentButton label="Нерезидент" active={resident === 0} onPress={() => setResident(0)} />
        </View>
        {resident === 1 ? (
          <TextField label="ИИН" value={iin} onChangeText={setIin} keyboardType="number-pad" maxLength={12} />
        ) : (
          <TextField label="Паспорт" value={passport} onChangeText={setPassport} />
        )}
        <TextField label="Адрес" value={address} onChangeText={setAddress} placeholder="Необязательно" />
        <TextField label="Квартира" value={flat} onChangeText={setFlat} placeholder="Необязательно" />
        {error ? <Banner text={error} /> : null}
        {success ? <Banner text={success} tone="info" /> : null}
        <Button label="Сохранить пациента" onPress={submit} loading={submitting} disabled={Boolean(success)} />
        {success ? <Button label="К списку" variant="secondary" onPress={() => navigation.goBack()} /> : null}
      </ScrollView>
    </Screen>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Text onPress={onPress} style={[styles.segmentItem, active && styles.segmentItemActive]}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 12,
    paddingBottom: 40,
  },
  lead: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  segment: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -4,
  },
  segmentItem: {
    flex: 1,
    textAlign: 'center',
    overflow: 'hidden',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.muted,
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 14,
  },
  segmentItemActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft,
    color: colors.primaryDark,
  },
});
