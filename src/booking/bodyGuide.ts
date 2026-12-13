export type PatientSex = '0' | '1';

export type BodyConcern = {
  id: string;
  title: string;
  forSex?: PatientSex;
  doctors?: 'pregnancy';
};

export type BodyArea = {
  id: string;
  title: string;
  concerns: BodyConcern[];
};

export const bodyAreas: BodyArea[] = [
  {
    id: 'head',
    title: 'Голова',
    concerns: [
      { id: 'head-pain', title: 'Головная боль' },
      { id: 'head-vision', title: 'Зрение' },
      { id: 'head-ent', title: 'Ухо и горло' },
    ],
  },
  {
    id: 'chest',
    title: 'Грудь',
    concerns: [
      { id: 'chest-heart', title: 'Сердце' },
      { id: 'chest-breath', title: 'Дыхание' },
      { id: 'chest-skin', title: 'Кожа груди' },
    ],
  },
  {
    id: 'belly',
    title: 'Живот',
    concerns: [
      { id: 'belly-stomach', title: 'Желудок' },
      { id: 'belly-skin', title: 'Кожа живота' },
      { id: 'pregnancy', title: 'Беременность', forSex: '0' },
    ],
  },
  {
    id: 'back',
    title: 'Спина',
    concerns: [
      { id: 'back-pain', title: 'Боль в спине' },
      { id: 'back-low', title: 'Поясница' },
    ],
  },
  {
    id: 'pelvis',
    title: 'Таз',
    concerns: [
      { id: 'pelvis-urine', title: 'Мочеиспускание' },
      { id: 'pelvis-gyn', title: 'Гинекология', forSex: '0' },
    ],
  },
  {
    id: 'limbs',
    title: 'Руки и ноги',
    concerns: [
      { id: 'limb-joint', title: 'Сустав' },
      { id: 'limb-injury', title: 'Травма' },
      { id: 'limb-skin', title: 'Кожа' },
    ],
  },
];

export function areaById(areaId: string): BodyArea | undefined {
  return bodyAreas.find((area) => area.id === areaId);
}

export function concernsFor(areaId: string, sex: PatientSex): BodyConcern[] {
  const area = areaById(areaId);
  if (!area) return [];
  return area.concerns.filter((concern) => !concern.forSex || concern.forSex === sex);
}

const PREGNANCY_DOCTOR = /гинеколог|акушер/i;
const DIAGNOSTIC = /узи|узд|ультразвук|скрининг|эхо|диагност|анализ/i;

const Y_MIN = -0.949;
const Y_MAX = 0.948;

type SpecialtyRule = {
  primary: RegExp;
  hint: string;
};

const concernRules: Record<string, SpecialtyRule> = {
  'head-pain': { primary: /невролог/i, hint: 'Консультация невролога' },
  'head-vision': { primary: /офтальмолог|окулист/i, hint: 'Консультация офтальмолога' },
  'head-ent': { primary: /лор|отоларинголог/i, hint: 'Консультация ЛОРа' },
  'chest-heart': { primary: /кардиолог/i, hint: 'Консультация кардиолога' },
  'chest-breath': { primary: /пульмонолог/i, hint: 'Консультация пульмонолога' },
  'chest-skin': { primary: /дерматолог/i, hint: 'Консультация дерматолога' },
  'belly-stomach': { primary: /гастроэнтеролог/i, hint: 'Консультация гастроэнтеролога' },
  'belly-skin': { primary: /дерматолог/i, hint: 'Консультация дерматолога' },
  pregnancy: { primary: PREGNANCY_DOCTOR, hint: 'Консультация гинеколога' },
  'back-pain': { primary: /невролог|ортопед/i, hint: 'Консультация невролога или ортопеда' },
  'back-low': { primary: /ортопед|невролог/i, hint: 'Консультация ортопеда' },
  'pelvis-urine': { primary: /уролог/i, hint: 'Консультация уролога' },
  'pelvis-gyn': { primary: /гинеколог/i, hint: 'Консультация гинеколога' },
  'limb-joint': { primary: /ортопед|ревматолог|травматолог/i, hint: 'Консультация ортопеда или травматолога' },
  'limb-injury': { primary: /травматолог/i, hint: 'Консультация травматолога' },
  'limb-skin': { primary: /дерматолог/i, hint: 'Консультация дерматолога' },
};

export function concernById(areaId: string, concernId: string): BodyConcern | undefined {
  return areaById(areaId)?.concerns.find((concern) => concern.id === concernId);
}

export function areaFromPoint(x: number, y: number, z: number): string {
  const height = Y_MAX - Y_MIN;
  const t = (y - Y_MIN) / height;
  if (Math.abs(x) > 0.26 && t > 0.32 && t < 0.64) return 'limbs';
  if (t >= 0.8) return 'head';
  const back = z < -0.015;
  if (t >= 0.66) return back ? 'back' : 'chest';
  if (t >= 0.54) return back ? 'back' : 'belly';
  if (t >= 0.4) return back ? 'back' : 'pelvis';
  return 'limbs';
}

export function areaHint(areaId: string, concernId?: string | null): string {
  if (concernId && concernRules[concernId]) return concernRules[concernId].hint;
  return 'Врачи по этой жалобе';
}

function ruleFor(_areaId: string, concernId?: string | null): SpecialtyRule | null {
  if (!concernId) return null;
  return concernRules[concernId] ?? null;
}

export function isDiagnosticTitle(value: string): boolean {
  return DIAGNOSTIC.test(value);
}

export function isConcernConsultation(name: string, concernId?: string | null): boolean {
  const rule = ruleFor('', concernId);
  if (!rule) return false;
  if (isDiagnosticTitle(name)) return false;
  if (!/консультац|при[её]м/i.test(name)) return false;
  return rule.primary.test(name);
}

export function consultationServices<T extends { name: string }>(services: T[], concernId?: string | null): T[] {
  return services.filter((service) => isConcernConsultation(service.name, concernId));
}

export function doctorsForConcern<T extends { position: string }>(staff: T[], concernId?: string | null): T[] {
  const rule = ruleFor('', concernId);
  if (!rule) return [];
  return staff.filter((item) => {
    const position = item.position || '';
    return !isDiagnosticTitle(position) && rule.primary.test(position);
  });
}

export function isPregnancyService(name: string): boolean {
  return isConcernConsultation(name, 'pregnancy');
}

export function isPregnancyDoctor(position: string): boolean {
  return PREGNANCY_DOCTOR.test(position);
}
