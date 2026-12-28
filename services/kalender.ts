import * as Calendar from "expo-calendar/legacy";
import { Linking, Platform } from "react-native";

type Hasil = { ok: boolean; pesan: string; eventId?: string };

type Params = {
  judul: string;
  deadline: Date | string | number;
  catatan?: string;
  durasiMenit?: number;
};

// "YYYY-MM-DD" dibaca sebagai tanggal LOKAL jam 09:00 (bukan UTC tengah malam)
function ubahKeDate(nilai: Date | string | number): Date {
  if (typeof nilai === "string" && /^\d{4}-\d{2}-\d{2}$/.test(nilai)) {
    const [tahun, bulan, hari] = nilai.split("-").map(Number);
    return new Date(tahun, bulan - 1, hari, 9, 0, 0);
  }
  return new Date(nilai);
}

// Format tanggal untuk link Google Calendar: 20261210T020000Z
function formatGoogle(tanggal: Date): string {
  return tanggal.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

// Versi web: kalender perangkat tidak tersedia, jadi buka Google Calendar
async function tambahLewatGoogleCalendar(
  judul: string,
  mulai: Date,
  selesai: Date,
  catatan?: string,
): Promise<Hasil> {
  const url =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent("Deadline: " + judul)}` +
    `&dates=${formatGoogle(mulai)}/${formatGoogle(selesai)}` +
    `&details=${encodeURIComponent(catatan ?? "")}`;

  try {
    await Linking.openURL(url);
    return { ok: true, pesan: "Google Calendar dibuka. Tekan Simpan di sana." };
  } catch {
    return { ok: false, pesan: "Gagal membuka Google Calendar." };
  }
}

// Mencari kalender yang boleh ditulisi
async function cariKalenderTulis(): Promise<string | null> {
  if (Platform.OS === "ios") {
    try {
      const bawaan = await Calendar.getDefaultCalendarAsync();
      if (bawaan?.allowsModifications) return bawaan.id;
    } catch {
      // lanjut ke pencarian manual di bawah
    }
  }

  const semua = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const bisaTulis = semua.filter((c) => c.allowsModifications);
  const utama = bisaTulis.find((c) => c.isPrimary);
  return (utama ?? bisaTulis[0])?.id ?? null;
}
// Modul 5 - Calendar: menyimpan deadline ke kalender HP
export async function tambahDeadlineKeKalender({
  judul,
  deadline,
  catatan,
  durasiMenit = 60,
}: Params): Promise<Hasil> {
  const mulai = ubahKeDate(deadline);
  if (isNaN(mulai.getTime())) {
    return { ok: false, pesan: "Tanggal deadline tidak valid." };
  }
  const selesai = new Date(mulai.getTime() + durasiMenit * 60 * 1000);

  // Web: tidak ada kalender perangkat
  if (Platform.OS === "web") {
    return tambahLewatGoogleCalendar(judul, mulai, selesai, catatan);
  }

  try {
    // 1. Minta izin
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    if (status !== "granted") {
      return {
        ok: false,
        pesan:
          "Izin kalender ditolak. Aktifkan izin kalender di pengaturan HP.",
      };
    }

    // 2. Cari kalender tujuan
    const calendarId = await cariKalenderTulis();
    if (!calendarId) {
      return {
        ok: false,
        pesan: "Tidak ada kalender yang bisa ditulisi di HP ini.",
      };
    }

    // 3. Buat event, simpan ID-nya supaya bisa dihapus nanti
    const eventId = await Calendar.createEventAsync(calendarId, {
      title: `Deadline: ${judul}`,
      notes: catatan,
      startDate: mulai,
      endDate: selesai,
      timeZone:
        Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta",
      alarms: [{ relativeOffset: -60 }, { relativeOffset: -1440 }], // 1 jam dan 1 hari sebelumnya
    });

    return {
      ok: true,
      pesan: "Deadline berhasil ditambahkan ke kalender.",
      eventId,
    };
  } catch {
    return { ok: false, pesan: "Gagal menambahkan event ke kalender." };
  }
}

// Hapus event dari kalender HP (dipanggil saat tugas selesai)
export async function hapusEventKalender(eventId: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const { status } = await Calendar.getCalendarPermissionsAsync();
    if (status !== "granted") return;
    await Calendar.deleteEventAsync(eventId);
  } catch {
    // event sudah dihapus manual, abaikan
  }
}
