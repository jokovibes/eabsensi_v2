
import { StudentAttendance, AttendanceStatus } from './types';

export const GOOGLE_SHEET_ID = '1XxgcomD1a_iQE6Nk6tFNAXS_RDAlUD7g7Y6TswiwDWw';

export const INITIAL_DATA: StudentAttendance[] = [
  { no: 1, nis: "2025001", namaSiswa: "Adinda Lutfi Amelia", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 2, nis: "2025002", namaSiswa: "Ahmad Rifki", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.TERLAMBAT, keterangan: "Telat 10 menit karena macet" },
  { no: 3, nis: "2025003", namaSiswa: "Arjun Satria Pratama", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 4, nis: "2025004", namaSiswa: "Bagas Dwi Saputra", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 5, nis: "2025005", namaSiswa: "Balqis Shafa Azzahra", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.SAKIT, keterangan: "Sakit demam" },
  { no: 6, nis: "2025006", namaSiswa: "Desta Pratama", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 7, nis: "2025007", namaSiswa: "Dini Rifanny", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.IZIN, keterangan: "Izin keluar kota" },
  { no: 8, nis: "2025008", namaSiswa: "Disa Erdin Rahmawati", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.TERLAMBAT, keterangan: "Telat 7 menit karena kesiangan" },
  { no: 9, nis: "2025009", namaSiswa: "Egista Marga Kola", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 10, nis: "2025010", namaSiswa: "Muhammad Khoirul Fazri", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 11, nis: "2025011", namaSiswa: "Nayla Aura Ramadhani", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.ALPA, keterangan: "Alpa" },
  { no: 12, nis: "2025012", namaSiswa: "Randi Firmansyah", lp: "L", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.SAKIT, keterangan: "Sakit DBD" },
  { no: 13, nis: "2025013", namaSiswa: "Sesilia Febrianti", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 14, nis: "2025014", namaSiswa: "Siti Fatimah", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.HADIR, keterangan: "" },
  { no: 15, nis: "2025015", namaSiswa: "Susi Irawati Dewi", lp: "P", kelas: "VIIA", tanggal: "15/02/2026", status: AttendanceStatus.TERLAMBAT, keterangan: "Telat 5 menit karena macet" },
];
