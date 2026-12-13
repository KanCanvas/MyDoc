import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import {
  createAppointment,
  getBookingAvailability,
  getBookingServices,
  getCountries,
  getPatientSources,
} from '../api/resources';
import type { BookingAvailability, BookingService, BookingSlot, Country, CreatedAppointment } from '../api/types';
import { consultationServices } from '../booking/bodyGuide';
import { Banner, Button, Card, InfoRow, LoadingBlock, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';
import { formatDuration, formatIsoDay, formatMoney } from '../utils/format';

function padTime(value: string): string {
  const [hour, minute] = value.split(':');
  return `${hour.padStart(2, '0')}:${(minute ?? '00').padStart(2, '0')}`;
}

function slotKey(slot: BookingSlot): string {
  return `${slot.from}-${slot.to}`;
}

function servicePrice(service: BookingService): string {
  if (service.minCost !== service.maxCost) {
    return `${formatMoney(service.minCost)} – ${formatMoney(service.maxCost)}`;
  }
  return formatMoney(service.cost);
}

function countryIdOf(countries: Country[]): number {
  const kazakhstan = countries.find((country) => country.name.toLowerCase().includes('казах'));
  return kazakhstan?.id ?? countries[0]?.id ?? 1;
}

export function BookTimeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'BookTime'>>();
  const { branchId, patientId, doctor, concernId } = route.params;
  const [services, setServices] = useState<BookingService[]>([]);
  const [serviceId, setServiceId] = useState<number | null>(null);
  const [sourceId, setSourceId] = useState<number | null>(null);
  const [countryId, setCountryId] = useState(1);
  const [availability, setAvailability] = useState<BookingAvailability | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedAppointment | null>(null);
  const dayRequest = useRef(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [catalog, sources, countries] = await Promise.all([
          getBookingServices(branchId, doctor.id),
          getPatientSources(true).catch(() => []),
          getCountries(true).catch(() => [] as Country[]),
        ]);
        if (!active) return;
        const offered = concernId ? consultationServices(catalog.services, concernId) : catalog.services;
        setServices(offered);
        if (offered.length === 1) {
          setServiceId(offered[0].id);
          loadDay(offered[0].id, offered[0].first_date || undefined);
        }
        setSourceId(sources[0]?.id ?? null);
        setCountryId(countryIdOf(countries));
        setError(null);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Не удалось загрузить услуги.');
      } finally {
        if (active) setPreparing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [branchId, concernId, doctor.id]);

  async function loadDay(nextServiceId: number, datetime?: string) {
    const request = ++dayRequest.current;
    setSlotsLoading(true);
    setSelectedSlot(null);
    setError(null);
    try {
      const data = await getBookingAvailability({
        branchId,
        serviceIds: String(nextServiceId),
        staffId: doctor.id,
        datetime,
      });
      if (request !== dayRequest.current) return;
      setAvailability(data);
      setSelectedDay(data.date);
    } catch (cause) {
      if (request !== dayRequest.current) return;
      setError(cause instanceof Error ? cause.message : 'Не удалось загрузить свободное время.');
    } finally {
      if (request === dayRequest.current) setSlotsLoading(false);
    }
  }

  function chooseService(service: BookingService) {
    setServiceId(service.id);
    setAvailability(null);
    loadDay(service.id, service.first_date || undefined);
  }

  async function submit() {
    const service = services.find((item) => item.id === serviceId);
    const slot = availability?.slots.find((item) => slotKey(item) === selectedSlot);
    const day = selectedDay ?? availability?.date;
    if (!service || !slot || !day) return;
    if (!sourceId) {
      setError('В справочнике клиники нет источника пациента.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await createAppointment({
        branch_id: branchId,
        master_id: doctor.id,
        service_ids: String(service.id),
        day,
        time_from: padTime(slot.from_time),
        country_id: countryId,
        source: sourceId,
        cl_id: patientId,
      });
      setResult(created);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось создать запись.');
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <Screen>
        <View style={styles.done}>
          <Text style={styles.doneTitle}>Вы записаны</Text>
          <Card>
            <InfoRow label="Врач" value={doctor.fullname} />
            <InfoRow label="День" value={formatIsoDay(result.day)} />
            <InfoRow label="Время" value={`${result.time_from}–${result.time_to}`} />
            <InfoRow label="Стоимость" value={formatMoney(result.total_cost)} />
          </Card>
          <Button label="На главную" onPress={() => navigation.popToTop()} />
        </View>
      </Screen>
    );
  }

  const dates = availability?.available_dates ?? [];
  const slots = availability?.slots ?? [];

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.doctor}>
          <Text style={styles.doctorName}>{doctor.fullname}</Text>
          <Text style={styles.doctorMeta}>{doctor.position || 'Врач'}</Text>
        </View>
        {error ? <Banner text={error} /> : null}
        {preparing ? <LoadingBlock label="Запрашиваем услуги" /> : null}
        {!preparing && services.length === 0 ? (
          <Text style={styles.empty}>У этого врача сейчас нет услуг со свободным окном.</Text>
        ) : null}
        {services.length > 0 ? <Text style={styles.section}>Услуга</Text> : null}
        {services.map((service) => {
          const active = service.id === serviceId;
          return (
            <Pressable
              key={service.id}
              onPress={() => chooseService(service)}
              style={[styles.service, active && styles.serviceActive]}
            >
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceMeta}>
                {formatDuration(service.duration)} · {servicePrice(service)}
              </Text>
            </Pressable>
          );
        })}
        {slotsLoading ? <LoadingBlock label="Ищем свободное время" /> : null}
        {serviceId && !slotsLoading && dates.length > 0 ? <Text style={styles.section}>День</Text> : null}
        {serviceId && !slotsLoading && dates.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dates}>
            {dates.map((date) => {
              const active = date === selectedDay;
              return (
                <Pressable
                  key={date}
                  onPress={() => {
                    if (!serviceId || date === selectedDay) return;
                    loadDay(serviceId, date);
                  }}
                  style={[styles.date, active && styles.dateActive]}
                >
                  <Text style={[styles.dateText, active && styles.dateTextActive]}>{formatIsoDay(date)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        {serviceId && !slotsLoading && availability && slots.length === 0 ? (
          <Text style={styles.empty}>В этот день нет свободного времени.</Text>
        ) : null}
        {slots.length > 0 && !slotsLoading ? <Text style={styles.section}>Время</Text> : null}
        {slots.length > 0 && !slotsLoading ? (
          <View style={styles.slots}>
            {slots.map((slot) => {
              const key = slotKey(slot);
              const active = key === selectedSlot;
              return (
                <Pressable key={key} onPress={() => setSelectedSlot(key)} style={[styles.slot, active && styles.slotActive]}>
                  <Text style={[styles.slotText, active && styles.slotTextActive]}>{padTime(slot.from_time)}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {serviceId ? (
          <Button label="Записаться" onPress={submit} loading={submitting} disabled={!selectedSlot || slotsLoading} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, paddingBottom: 32 },
  doctor: { gap: 2, marginBottom: 6 },
  doctorName: { color: colors.text, fontSize: 22, fontWeight: '700' },
  doctorMeta: { color: colors.muted, fontSize: 15 },
  section: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 8 },
  service: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  serviceActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  serviceName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  serviceMeta: { color: colors.muted, fontSize: 14 },
  dates: { gap: 8, paddingVertical: 2 },
  date: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  dateText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  dateTextActive: { color: colors.primaryDark },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slot: {
    minWidth: 76,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 10,
    alignItems: 'center',
  },
  slotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  slotText: { color: colors.text, fontSize: 15, fontWeight: '700' },
  slotTextActive: { color: '#FFFFFF' },
  empty: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  done: { padding: 20, gap: 16 },
  doneTitle: { color: colors.text, fontSize: 28, fontWeight: '700' },
});
