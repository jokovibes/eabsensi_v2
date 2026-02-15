
import { StudentAttendance, AttendanceStatus } from "../types";
import { GOOGLE_SHEET_ID } from "../constants";

export async function fetchSheetData(): Promise<StudentAttendance[]> {
  const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/export?format=csv`;
  
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Gagal mengambil data: ${response.statusText}`);
    
    const csvText = await response.text();
    const rows = parseCSV(csvText);

    if (rows.length < 2) return [];

    // Detect header indices dynamically with more variants
    const headers = rows[0].map(h => h.toLowerCase().trim());
    const idx = {
      no: headers.findIndex(h => h === "no" || h === "nomor"),
      nis: headers.findIndex(h => h === "nis" || h === "id" || h === "stambuk"),
      nama: headers.findIndex(h => h.includes("nama") || h.includes("siswa") || h.includes("peserta")),
      lp: headers.findIndex(h => h === "l/p" || h === "lp" || h === "gender" || h === "kelamin"),
      kelas: headers.findIndex(h => h === "kelas" || h === "rombel"),
      tanggal: headers.findIndex(h => h === "tanggal" || h === "tgl" || h === "date"),
      status: headers.findIndex(h => h === "status" || h === "hadir" || h === "kehadiran"),
      keterangan: headers.findIndex(h => h.includes("keterangan") || h.includes("catatan") || h.includes("alasan"))
    };

    const dataRows = rows.slice(1);
    
    return dataRows
      .filter(row => row.length >= 4 && (row[idx.nis !== -1 ? idx.nis : 1] || "").trim() !== "")
      .map((row, i) => {
        const getVal = (index: number, fallbackIdx: number) => {
          const targetIdx = index !== -1 ? index : fallbackIdx;
          return (row[targetIdx] || "").trim();
        };

        return {
          no: parseInt(getVal(idx.no, 0)) || i + 1,
          nis: getVal(idx.nis, 1),
          namaSiswa: getVal(idx.nama, 2),
          lp: (getVal(idx.lp, 3).toUpperCase().charAt(0) as 'L' | 'P') || 'L',
          kelas: getVal(idx.kelas, 4),
          tanggal: getVal(idx.tanggal, 5),
          status: mapStringToStatus(getVal(idx.status, 6)),
          keterangan: getVal(idx.keterangan, 7)
        };
      });
  } catch (error) {
    console.error("Sheet Service Error:", error);
    throw error;
  }
}

function parseCSV(text: string): string[][] {
  const result: string[][] = [];
  let row: string[] = [];
  let col = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (char === '"' && inQuotes && nextChar === '"') {
      col += '"';
      i++;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      row.push(col.trim());
      col = "";
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (col !== "" || row.length > 0) {
        row.push(col.trim());
        result.push(row);
      }
      row = [];
      col = "";
      if (char === '\r' && nextChar === '\n') i++;
    } else {
      col += char;
    }
  }
  if (col !== "" || row.length > 0) {
    row.push(col.trim());
    result.push(row);
  }
  return result;
}

function mapStringToStatus(statusStr: string): AttendanceStatus {
  if (!statusStr) return AttendanceStatus.HADIR;

  const raw = statusStr.toLowerCase().trim();
  
  // High-priority exact matches for common abbreviations
  if (raw === 'h') return AttendanceStatus.HADIR;
  if (raw === 't') return AttendanceStatus.TERLAMBAT;
  if (raw === 's') return AttendanceStatus.SAKIT;
  if (raw === 'i') return AttendanceStatus.IZIN;
  if (raw === 'a') return AttendanceStatus.ALPA;

  // Keyword searches
  if (raw.includes('hadir')) return AttendanceStatus.HADIR;
  if (raw.includes('lambat') || raw.includes('telat')) return AttendanceStatus.TERLAMBAT;
  if (raw.includes('sakit')) return AttendanceStatus.SAKIT;
  if (raw.includes('izin')) return AttendanceStatus.IZIN;
  if (raw.includes('alpa') || raw.includes('mangkir') || raw.includes('tanpa')) return AttendanceStatus.ALPA;
  
  return AttendanceStatus.HADIR;
}
