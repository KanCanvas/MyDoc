import type { NavigatorScreenParams } from '@react-navigation/native';

import type { Branch, ClinicService, JournalRecord, Patient, PatientSeeing } from '../api/types';

export type HomeStackParamList = {
  Home: undefined;
};

export type PatientsStackParamList = {
  PatientList: undefined;
  PatientDetail: { patient: Patient };
  PatientCreate: undefined;
};

export type JournalStackParamList = {
  JournalList: { patientId?: number } | undefined;
  JournalDetail: { record: JournalRecord };
};

export type ServicesStackParamList = {
  ServiceList: undefined;
  ServiceDetail: { service: ClinicService };
};

export type MoreStackParamList = {
  MoreHome: undefined;
  Branches: undefined;
  BranchDetail: { branch: Branch };
  Examinations: { patientId?: number } | undefined;
  ExaminationDetail: { seeing: PatientSeeing };
  Sources: undefined;
};

export type RootTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined;
  PatientsTab: NavigatorScreenParams<PatientsStackParamList> | undefined;
  JournalTab: NavigatorScreenParams<JournalStackParamList> | undefined;
  ServicesTab: NavigatorScreenParams<ServicesStackParamList> | undefined;
  MoreTab: NavigatorScreenParams<MoreStackParamList> | undefined;
};
