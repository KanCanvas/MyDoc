export type DoctorProfile = {
  id: number;
  fullname: string;
  position: string;
  branchId: number;
  branchName: string;
};

export const DOCTOR_PASSWORD = 'doctor';

export function matchDoctorPassword(password: string): boolean {
  return password === DOCTOR_PASSWORD;
}
