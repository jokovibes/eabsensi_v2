
import { GoogleGenAI } from "@google/genai";
import { StudentAttendance } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function analyzeAttendance(data: StudentAttendance[]): Promise<string> {
  const summary = data.map(s => `${s.namaSiswa} (${s.status}): ${s.keterangan}`).join('\n');
  const prompt = `Sebagai pakar pendidikan dan manajemen sekolah, analisis data kehadiran siswa berikut ini. Berikan ringkasan mengenai jumlah siswa yang terlambat, alasan umum keterlambatan, dan rekomendasi tindakan untuk wali kelas atau guru piket.

Data Kehadiran:
${summary}

Tolong berikan jawaban dalam Bahasa Indonesia yang profesional dan informatif.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Tidak dapat menghasilkan analisis saat ini.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Terjadi kesalahan saat menghubungi asisten AI.";
  }
}
