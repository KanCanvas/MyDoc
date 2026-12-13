import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useSession } from '../auth/session';
import { areaById, concernsFor, type PatientSex } from '../booking/bodyGuide';
import { HumanStage } from '../components/HumanModel';
import { Banner, Screen } from '../components/ui';
import type { ClientStackParamList } from '../navigation/types';
import { colors, radius } from '../theme/colors';

export function BookingHelpScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ClientStackParamList>>();
  const route = useRoute<RouteProp<ClientStackParamList, 'BookingHelp'>>();
  const { branchId, patientId } = route.params;
  const { client } = useSession();
  const sex: PatientSex = client?.sex === '0' ? '0' : '1';
  const appear = useRef(new Animated.Value(0)).current;
  const sheet = useRef(new Animated.Value(48)).current;
  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const [areaId, setAreaId] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [modelReady, setModelReady] = useState(false);

  useEffect(() => {
    Animated.timing(appear, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [appear]);

  const openArea = useCallback((nextAreaId: string) => {
    setAreaId(nextAreaId);
    sheet.setValue(48);
    sheetOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(sheet, {
        toValue: 0,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sheetOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [sheet, sheetOpacity]);

  const area = areaId ? areaById(areaId) : undefined;
  const concerns = areaId ? concernsFor(areaId, sex) : [];

  return (
    <Screen>
      <View style={styles.stage}>
        <Animated.View
          style={[
            styles.model,
            {
              opacity: appear,
              transform: [
                { translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) },
                { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
              ],
            },
          ]}
        >
          {modelError ? (
            <View style={styles.errorBox}>
              <Banner text={modelError} />
            </View>
          ) : (
            <HumanStage onSelect={openArea} onReady={() => setModelReady(true)} onError={setModelError} />
          )}
          {!areaId && modelReady && !modelError ? (
            <Text style={styles.hint}>Поверните модель и нажмите на место, которое беспокоит</Text>
          ) : null}
        </Animated.View>

        {area && concerns.length > 0 ? (
          <Animated.View style={[styles.sheet, { opacity: sheetOpacity, transform: [{ translateY: sheet }] }]}>
            <Text style={styles.sheetTitle}>Что именно беспокоит?</Text>
            <View style={styles.questions}>
              {concerns.map((concern) => (
                <Pressable
                  key={concern.id}
                  onPress={() =>
                    navigation.navigate('ConcernDoctors', {
                      branchId,
                      patientId,
                      areaId: area.id,
                      concernId: concern.id,
                    })
                  }
                  style={({ pressed }) => [styles.question, pressed && styles.pressed]}
                >
                  <Text style={styles.questionText}>{concern.title}</Text>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  model: { flex: 1 },
  hint: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 22,
    textAlign: 'center',
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: { flex: 1, justifyContent: 'center', padding: 24 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    gap: 12,
  },
  sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  questions: { gap: 8 },
  question: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  questionText: { flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' },
  chevron: { color: colors.primary, fontSize: 22 },
  pressed: { opacity: 0.84 },
});
