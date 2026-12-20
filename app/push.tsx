import { styles } from "@/constants/styles";
import {
  batalkanAlarmHarian,
  fetchDevicePushToken,
  hapusSemuaNotifikasi,
  hitungTerjadwal,
  jadwalkanAlarmHarian,
  kirimNotifikasiUji,
} from "@/services/notifikasi";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

export default function PushScreen() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [pesan, setPesan] = useState(
    "Tekan tombol untuk mengambil push token.",
  );
  const [memuat, setMemuat] = useState(false);
  const [terjadwal, setTerjadwal] = useState(0);

  async function segarkanJumlah() {
    setTerjadwal(await hitungTerjadwal());
  }

  useEffect(() => {
    segarkanJumlah();
  }, []);

  async function ambilToken() {
    setMemuat(true);
    const hasil = await fetchDevicePushToken();
    setToken(hasil.token);
    setPesan(hasil.pesan);
    setMemuat(false);
  }

  async function salinToken() {
    if (!token) return;
    await Clipboard.setStringAsync(token);
    setPesan("Token disalin ke clipboard.");
  }

  async function uji() {
    const ok = await kirimNotifikasiUji(5);
    setPesan(
      ok
        ? "Notifikasi uji dikirim. Tunggu 5 detik, lalu ketuk (coba juga saat app di background)."
        : "Gagal. Pastikan izin notifikasi diaktifkan.",
    );
    segarkanJumlah();
  }

  async function aktifkanAlarm() {
    const id = await jadwalkanAlarmHarian(19, 0);
    setPesan(
      id ? "Alarm harian aktif setiap pukul 19.00." : "Gagal. Izin ditolak?",
    );
    segarkanJumlah();
  }

  async function matikanAlarm() {
    await batalkanAlarmHarian();
    setPesan("Alarm harian dimatikan.");
    segarkanJumlah();
  }

  async function hapusSemua() {
    await hapusSemuaNotifikasi();
    setPesan("Semua notifikasi terjadwal dibatalkan.");
    segarkanJumlah();
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: 40, paddingBottom: 40 }}
    >
      <View style={styles.card}>
        <Text style={styles.detailJudul}>🔔 Push Token</Text>
        <Text style={styles.detailBaris}>{pesan}</Text>
        {token ? (
          <Text selectable style={[styles.detailBaris, { color: "#3730a3" }]}>
            {token}
          </Text>
        ) : null}
        <Text style={styles.detailBaris}>
          Notifikasi terjadwal: {terjadwal}
        </Text>
      </View>

      <Pressable style={styles.tombol} onPress={ambilToken} disabled={memuat}>
        {memuat ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.tombolText}>Ambil Push Token</Text>
        )}
      </Pressable>

      {token ? (
        <Pressable style={styles.tombol} onPress={salinToken}>
          <Text style={styles.tombolText}>Salin Token</Text>
        </Pressable>
      ) : null}

      <Text style={styles.subJudul}>Uji notifikasi lokal</Text>
      <Pressable style={styles.tombol} onPress={uji}>
        <Text style={styles.tombolText}>Kirim Notifikasi Uji (5 detik)</Text>
      </Pressable>
      <Pressable style={styles.tombol} onPress={aktifkanAlarm}>
        <Text style={styles.tombolText}>Aktifkan Alarm Harian 19.00</Text>
      </Pressable>
      <Pressable
        style={[styles.tombol, styles.tombolSekunder]}
        onPress={matikanAlarm}
      >
        <Text style={styles.tombolText}>Matikan Alarm Harian</Text>
      </Pressable>
      <Pressable
        style={[styles.tombol, styles.tombolBahaya]}
        onPress={hapusSemua}
      >
        <Text style={styles.tombolText}>
          Batalkan Semua Notifikasi Terjadwal
        </Text>
      </Pressable>

      <Pressable
        style={[styles.tombol, styles.tombolSekunder]}
        onPress={() => router.back()}
      >
        <Text style={styles.tombolText}>Kembali</Text>
      </Pressable>
    </ScrollView>
  );
}
