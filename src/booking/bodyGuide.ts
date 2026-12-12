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
  { id: 'head', title: 'Голова', concerns: [] },
  { id: 'chest', title: 'Грудь', concerns: [] },
  { id: 'belly', title: 'Живот', concerns: [
    { id: 'belly-pain', title: 'Боль в животе' },
    { id: 'belly-digestion', title: 'Пищеварение' },
    { id: 'belly-skin', title: 'Кожа живота' },
    { id: 'pregnancy', title: 'Беременность', forSex: '0', doctors: 'pregnancy' },
  ] },
  { id: 'back', title: 'Спина', concerns: [] },
  { id: 'pelvis', title: 'Таз', concerns: [] },
  { id: 'limbs', title: 'Руки и ноги', concerns: [] },
];

export function areaById(areaId: string): BodyArea | undefined {
  return bodyAreas.find((area) => area.id === areaId);
}

export function concernsFor(areaId: string, sex: PatientSex): BodyConcern[] {
  const area = areaById(areaId);
  if (!area) return [];
  return area.concerns.filter((concern) => !concern.forSex || concern.forSex === sex);
}

export function isPregnancyService(name: string): boolean {
  return /беремен|акушер|гинеколог|пренатал|послеродов/i.test(name);
}

export function isPregnancyDoctor(position: string): boolean {
  return /гинеколог|акушер|репродуктолог/i.test(position);
}
