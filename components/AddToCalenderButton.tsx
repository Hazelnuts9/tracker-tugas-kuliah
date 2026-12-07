import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";
import { tambahDeadlineKeKalender } from "../services/kalender";

type Props = {
  judul: string;
  deadline: Date | string | number;
  catatan?: string;
  // Dipanggil saat event berhasil dibuat di kalender HP (membawa ID event)
  onBerhasil?: (eventId: string) => void;
};

// Alert.alert tidak jalan di web, jadi pakai window.alert di sana
function tampilkanPesan(judul: string, pesan: string) {
  if (Platform.OS === "web") {
    window.alert(`${judul}\n${pesan}`);
  } else {
    Alert.alert(judul, pesan);
  }
}

export default function AddToCalendarButton({
  judul,
  deadline,
  catatan,
  onBerhasil,
}: Props) {
  const [loading, setLoading] = useState(false);

  async function onPress() {
    setLoading(true);
    try {
      const hasil = await tambahDeadlineKeKalender({
        judul,
        deadline,
        catatan,
      });
      if (hasil.ok && hasil.eventId) {
        onBerhasil?.(hasil.eventId);
      }
      tampilkanPesan(hasil.ok ? "Berhasil" : "Gagal", hasil.pesan);
    } catch (error) {
      const pesan =
        error instanceof Error ? error.message : "Terjadi kesalahan";
      tampilkanPesan("Gagal", pesan);
    } finally {
      setLoading(false); // selalu jalan, berhasil atau gagal
    }
  }

  return (
    <Pressable style={styles.button} onPress={onPress} disabled={loading}>
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.text}>📅 Tambah ke Kalender</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#0a7cff",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 8,
  },
  text: { color: "#fff", fontWeight: "600" },
});