import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, View } from 'react-native';

import { BranchDetailScreen } from '../screens/BranchDetailScreen';
import { BranchesScreen } from '../screens/BranchesScreen';
import { ExaminationDetailScreen } from '../screens/ExaminationDetailScreen';
import { ExaminationsScreen } from '../screens/ExaminationsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { JournalDetailScreen } from '../screens/JournalDetailScreen';
import { JournalScreen } from '../screens/JournalScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { PatientCreateScreen } from '../screens/PatientCreateScreen';
import { PatientDetailScreen } from '../screens/PatientDetailScreen';
import { PatientsScreen } from '../screens/PatientsScreen';
import { ServiceDetailScreen } from '../screens/ServiceDetailScreen';
import { ServicesScreen } from '../screens/ServicesScreen';
import { AttachmentRequestsScreen } from '../screens/AttachmentRequestsScreen';
import { CancelRequestsScreen } from '../screens/CancelRequestsScreen';
import { SourcesScreen } from '../screens/SourcesScreen';
import { colors } from '../theme/colors';
import type {
  HomeStackParamList,
  JournalStackParamList,
  MoreStackParamList,
  PatientsStackParamList,
  RootTabParamList,
  ServicesStackParamList,
} from './types';

const stackScreenOptions = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.text, fontWeight: '600' as const },
  headerBackTitle: 'Назад',
  contentStyle: { backgroundColor: colors.background },
};

function TabMark({ color, kind }: { color: string; kind: 'home' | 'people' | 'calendar' | 'list' | 'more' }) {
  if (kind === 'people') {
    return (
      <View style={styles.markRow}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>
    );
  }
  if (kind === 'calendar') {
    return (
      <View style={[styles.calendar, { borderColor: color }]}>
        <View style={[styles.calendarBar, { backgroundColor: color }]} />
      </View>
    );
  }
  if (kind === 'list') {
    return (
      <View style={styles.list}>
        <View style={[styles.listLine, { backgroundColor: color }]} />
        <View style={[styles.listLine, { backgroundColor: color }]} />
        <View style={[styles.listLineShort, { backgroundColor: color }]} />
      </View>
    );
  }
  if (kind === 'more') {
    return (
      <View style={styles.list}>
        <View style={[styles.listLine, { backgroundColor: color }]} />
        <View style={[styles.listLine, { backgroundColor: color }]} />
        <View style={[styles.listLine, { backgroundColor: color }]} />
      </View>
    );
  }
  return <View style={[styles.home, { borderColor: color }]} />;
}

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const PatientsStack = createNativeStackNavigator<PatientsStackParamList>();
const JournalStack = createNativeStackNavigator<JournalStackParamList>();
const ServicesStack = createNativeStackNavigator<ServicesStackParamList>();
const MoreStack = createNativeStackNavigator<MoreStackParamList>();
const Tabs = createBottomTabNavigator<RootTabParamList>();

function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={stackScreenOptions}>
      <HomeStack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
    </HomeStack.Navigator>
  );
}

function PatientsNavigator() {
  return (
    <PatientsStack.Navigator screenOptions={stackScreenOptions}>
      <PatientsStack.Screen name="PatientList" component={PatientsScreen} options={{ headerShown: false }} />
      <PatientsStack.Screen name="PatientDetail" component={PatientDetailScreen} options={{ title: 'Пациент' }} />
      <PatientsStack.Screen name="PatientCreate" component={PatientCreateScreen} options={{ title: 'Новый пациент' }} />
    </PatientsStack.Navigator>
  );
}

function JournalNavigator() {
  return (
    <JournalStack.Navigator screenOptions={stackScreenOptions}>
      <JournalStack.Screen name="JournalList" component={JournalScreen} options={{ headerShown: false }} />
      <JournalStack.Screen name="JournalDetail" component={JournalDetailScreen} options={{ title: 'Запись' }} />
    </JournalStack.Navigator>
  );
}

function ServicesNavigator() {
  return (
    <ServicesStack.Navigator screenOptions={stackScreenOptions}>
      <ServicesStack.Screen name="ServiceList" component={ServicesScreen} options={{ headerShown: false }} />
      <ServicesStack.Screen name="ServiceDetail" component={ServiceDetailScreen} options={{ title: 'Услуга' }} />
    </ServicesStack.Navigator>
  );
}

function MoreNavigator() {
  return (
    <MoreStack.Navigator screenOptions={stackScreenOptions}>
      <MoreStack.Screen name="MoreHome" component={MoreScreen} options={{ headerShown: false }} />
      <MoreStack.Screen name="Branches" component={BranchesScreen} options={{ title: 'Филиалы' }} />
      <MoreStack.Screen name="BranchDetail" component={BranchDetailScreen} options={{ title: 'Филиал' }} />
      <MoreStack.Screen name="Examinations" component={ExaminationsScreen} options={{ title: 'Осмотры' }} />
      <MoreStack.Screen name="ExaminationDetail" component={ExaminationDetailScreen} options={{ title: 'Осмотр' }} />
      <MoreStack.Screen name="Sources" component={SourcesScreen} options={{ title: 'Источники' }} />
      <MoreStack.Screen name="AttachmentRequests" component={AttachmentRequestsScreen} options={{ title: 'Заявки' }} />
      <MoreStack.Screen name="CancelRequests" component={CancelRequestsScreen} options={{ title: 'Отмены' }} />
    </MoreStack.Navigator>
  );
}

export function RootNavigator() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="HomeTab"
        component={HomeNavigator}
        options={{
          title: 'Главная',
          tabBarIcon: ({ color }) => <TabMark color={color} kind="home" />,
        }}
      />
      <Tabs.Screen
        name="PatientsTab"
        component={PatientsNavigator}
        options={{
          title: 'Пациенты',
          tabBarIcon: ({ color }) => <TabMark color={color} kind="people" />,
        }}
      />
      <Tabs.Screen
        name="JournalTab"
        component={JournalNavigator}
        options={{
          title: 'Записи',
          tabBarIcon: ({ color }) => <TabMark color={color} kind="calendar" />,
        }}
      />
      <Tabs.Screen
        name="ServicesTab"
        component={ServicesNavigator}
        options={{
          title: 'Услуги',
          tabBarIcon: ({ color }) => <TabMark color={color} kind="list" />,
        }}
      />
      <Tabs.Screen
        name="MoreTab"
        component={MoreNavigator}
        options={{
          title: 'Ещё',
          tabBarIcon: ({ color }) => <TabMark color={color} kind="more" />,
        }}
      />
    </Tabs.Navigator>
  );
}

const styles = StyleSheet.create({
  home: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  markRow: {
    flexDirection: 'row',
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  calendar: {
    width: 16,
    height: 16,
    borderRadius: 3,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  calendarBar: {
    height: 4,
  },
  list: {
    width: 16,
    gap: 3,
  },
  listLine: {
    height: 2,
    borderRadius: 1,
  },
  listLineShort: {
    height: 2,
    width: 10,
    borderRadius: 1,
  },
});
