import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "default";
const ID_ALARM_HARIAN = "alarm-harian";

type DataTugas = { id: string; judul: string; matkul: string; deadline: string };
export type HasilToken = { token: string | null; pesan: string };

// ---------------------------------------------------------------
// 1. SETUP: channel Android (wajib Android 8.0+) & cek perangkat
// ---------------------------------------------------------------
export async function siapkanChannelAndroid(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Pengingat Tugas",
    importance: Notifications.AndroidImportance.MAX, // banner + suara + getar
    vibrationPattern: [0, 250, 250, 250],
    lightColor: "#2563eb",
    sound: "default",
  });
}

// Cek perangkat fisik + siapkan channel. Push token butuh perangkat asli.
export async function setupDeviceAndChannel(): Promise<boolean> {
  if (!Device.isDevice) return false;
  await siapkanChannelAndroid();
  return true;
}

// ---------------------------------------------------------------
// 2. IZIN (penjaga pintu OS)
// ---------------------------------------------------------------
export async function pastikanIzin(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  // Android 13+: channel harus ada SEBELUM dialog izin muncul
  await siapkanChannelAndroid();

  const { status: statusLama } = await Notifications.getPermissionsAsync();
  let statusAkhir = statusLama;
  if (statusLama !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    statusAkhir = status;
  }
  return statusAkhir === "granted";
}

// ---------------------------------------------------------------
// 3. PUSH TOKEN (ExponentPushToken) -> dipakai layar app/push.tsx
// ---------------------------------------------------------------
export async function fetchDevicePushToken(): Promise<HasilToken> {
  const perangkatOk = await setupDeviceAndChannel();
  if (!perangkatOk) {
    return {
      token: null,
      pesan: "Harus perangkat fisik. Emulator tidak punya token push yang valid.",
    };
  }

  const diizinkan = await pastikanIzin();
  if (!diizinkan) {
    return {
      token: null,
      pesan: "Izin notifikasi ditolak. Aktifkan lewat Pengaturan HP.",
    };
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    if (!projectId) {
      return {
        token: null,
        pesan: "projectId EAS tidak ditemukan. Jalankan `eas init` dulu.",
      };
    }

    const data = await Notifications.getExpoPushTokenAsync({ projectId });
    console.log("Push token perangkat:", data.data);
    return { token: data.data, pesan: "Token berhasil didapat." };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.log("Gagal ambil push token:", error);
    return { token: null, pesan: `Gagal mengambil token: ${detail}` };
  }
}

// ---------------------------------------------------------------
// 4. NOTIFIKASI LOKAL: pengingat deadline tugas
// ---------------------------------------------------------------

// "YYYY-MM-DD" dibaca sebagai tanggal LOKAL jam 09:00 (sama seperti services/kalender.ts)
function ubahKeDate(deadline: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(deadline)) {
    const [tahun, bulan, hari] = deadline.split("-").map(Number);
    return new Date(tahun, bulan - 1, hari, 9, 0, 0);
  }
  return new Date(deadline);
}

// ID tetap (deterministik): tetap bisa dibatalkan walau state aplikasi sudah reset
function idPengingat(tugasId: string): { h1: string; satuJam: string } {
  return { h1: `tugas-${tugasId}-h1`, satuJam: `tugas-${tugasId}-1jam` };
}

// Jadwalkan 2 pengingat: 1 hari & 1 jam sebelum deadline. Return daftar ID-nya.
export async function jadwalkanPengingatTugas(tugas: DataTugas): Promise<string[]> {
  if (Platform.OS === "web") return [];

  try {
    if (!(await pastikanIzin())) return [];

    const deadline = ubahKeDate(tugas.deadline);
    if (isNaN(deadline.getTime())) return [];

    const id = idPengingat(tugas.id);
    const daftar = [
      {
        identifier: id.h1,
        waktu: new Date(deadline.getTime() - 24 * 60 * 60 * 1000),
        title: "Besok deadline! ⏰",
        body: `${tugas.judul} (${tugas.matkul}) dikumpulkan besok.`,
      },
      {
        identifier: id.satuJam,
        waktu: new Date(deadline.getTime() - 60 * 60 * 1000),
        title: "1 jam lagi deadline! 🚨",
        body: `${tugas.judul} (${tugas.matkul}) segera dikumpulkan.`,
      },
    ];

    const hasil: string[] = [];
    for (const item of daftar) {
      // Lewati yang waktunya sudah lewat (data awal bertanggal lampau)
      if (item.waktu.getTime() <= Date.now() + 5000) continue;

      const notificationId = await Notifications.scheduleNotificationAsync({
        identifier: item.identifier,
        content: {
          title: item.title,
          body: item.body,
          sound: true,
          data: { screen: `/detail/${tugas.id}`, tugasId: tugas.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: item.waktu,
          channelId: CHANNEL_ID,
        },
      });
      hasil.push(notificationId);
    }
    return hasil;
  } catch (error) {
    console.log("Gagal menjadwalkan pengingat:", error);
    return [];
  }
}

// Batalkan pengingat satu tugas (hanya miliknya, bukan semua antrean)
export async function batalkanPengingatTugas(
  tugasId: string,
  ids?: string[],
): Promise<void> {
  if (Platform.OS === "web") return;
  const id = idPengingat(tugasId);
  const target = new Set<string>([...(ids ?? []), id.h1, id.satuJam]);
  for (const notificationId of target) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch {
      // sudah terpicu / tidak ada, abaikan
    }
  }
}

// ---------------------------------------------------------------
// 5. ALARM HARIAN (trigger DAILY) & notifikasi uji
// ---------------------------------------------------------------
export async function jadwalkanAlarmHarian(
  jam = 19,
  menit = 0,
): Promise<string | null> {
  if (Platform.OS === "web") return null;
  if (!(await pastikanIzin())) return null;

  // Batalkan yang lama dulu supaya tidak dobel
  await batalkanAlarmHarian();

  return Notifications.scheduleNotificationAsync({
    identifier: ID_ALARM_HARIAN,
    content: {
      title: "Cek tugasmu hari ini 📚",
      body: "Buka Si Tenggat dan lihat deadline yang mendekat.",
      sound: true,
      data: { screen: "/" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: jam,
      minute: menit,
      channelId: CHANNEL_ID,
    },
  });
}
// Modul 6 - Notifikasi lokal: pengingat H-1 dan 1 jam sebelum deadline
export async function batalkanAlarmHarian(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    await Notifications.cancelScheduledNotificationAsync(ID_ALARM_HARIAN);
  } catch {
    // belum pernah dijadwalkan
  }
}

// Notifikasi uji N detik lagi: ketuk -> routing ke detail tugas id "1"
export async function kirimNotifikasiUji(detik = 5): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (!(await pastikanIzin())) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Notifikasi uji 🔔",
      body: "Ketuk untuk membuka detail tugas.",
      sound: true,
      data: { screen: "/detail/1", tugasId: "1" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: detik,
      channelId: CHANNEL_ID,
    },
  });
  return true;
}

export async function hitungTerjadwal(): Promise<number> {
  if (Platform.OS === "web") return 0;
  const semua = await Notifications.getAllScheduledNotificationsAsync();
  return semua.length;
}

export async function hapusSemuaNotifikasi(): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}