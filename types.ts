
export enum AttendanceStatus {
  HADIR = 'Hadir',
  TERLAMBAT = 'Terlambat',
  SAKIT = 'Sakit',
  IZIN = 'Izin',
  ALPA = 'Alpa'
}

export interface StudentAttendance {
  no: number;
  nis: string;
  namaSiswa: string;
  lp: 'L' | 'P';
  kelas: string;
  tanggal: string;
  status: AttendanceStatus;
  keterangan: string;
}

export interface DashboardStats {
  total: number;
  hadir: number;
  terlambat: number;
  sakit: number;
  izin: number;
  alpa: number;
}
