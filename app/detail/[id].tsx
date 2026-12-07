import { styles } from "@/app/constants/styles";
import AddToCalendarButton from "@/components/AddToCalenderButton";
import { useTugas } from "@/context/TugasContext";
import {
  getDeadlineColor,
  getStatusColor,
  getStatusLabel,
} from "@/utils/status";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, Text, View } from "react-native";

function formatUkuran(size?: number) {
  if (!size) return "Ukuran tidak diketahui";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

// Buka file lampiran dengan aplikasi bawaan perangkat (atau tab baru di web)
async function bukaLampiran(uri: string) {
  try {
    await Linking.openURL(uri);
  } catch {
    const pesan = "File ini tidak bisa dibuka langsung dari aplikasi.";
    if (Platform.OS === "web") {
      window.alert(pesan);
    } else {
      Alert.alert("Gagal membuka", pesan);
    }
  }
}

export default function DetailTugas() {
  const router = useRouter();
  // Ambil id dari URL, contoh: /detail/3 -> id = "3"
  const { id } = useLocalSearchParams<{ id: string }>();
  const { daftarTugas, ubahStatus, hapusTugas, simpanEventKalender } =
    useTugas();

  // State: apakah tombol hapus sudah ditekan sekali (minta konfirmasi)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  const tugas = daftarTugas.find((t) => t.id === id);

  // useEffect dengan [id] : jalan setiap id berubah
  useEffect(() => {
    console.log("Membuka detail tugas dengan id:", id);
  }, [id]);

  // canGoBack: cek dulu apakah ada halaman sebelumnya
  function kembali() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  function hapus() {
    hapusTugas(id);
    kembali();
  }

  if (!tugas) {
    return (
      <View style={styles.container}>
        <Text style={styles.detailBaris}>Tugas tidak ditemukan</Text>
        <Pressable
          style={[styles.tombol, styles.tombolSekunder]}
          onPress={kembali}
        >
          <Text style={styles.tombolText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.detailJudul}>{tugas.judul}</Text>
        <Text style={styles.detailBaris}>Mata kuliah: {tugas.matkul}</Text>
        <Text
          style={[
            styles.detailBaris,
            { color: getDeadlineColor(tugas.status) },
          ]}
        >
          Deadline: {tugas.deadline}
        </Text>
        <View
          style={{
            alignSelf: "flex-start",
            backgroundColor: getStatusColor(tugas.status),
            borderRadius: 8,
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <Text style={{ color: "white", fontSize: 13 }}>
            {getStatusLabel(tugas.status)}
          </Text>
        </View>

        {/* Daftar lampiran: ketuk untuk membuka */}
        {tugas.lampiran && tugas.lampiran.length > 0 ? (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.subJudul}>
              📎 Lampiran ({tugas.lampiran.length})
            </Text>
            {tugas.lampiran.map((file, index) => (
              <Pressable
                key={`${file.uri}-${index}`}
                onPress={() => bukaLampiran(file.uri)}
                style={({ pressed }) => ({
                  backgroundColor: "#eef2ff",
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 8,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                <Text
                  style={{ fontWeight: "600", color: "#3730a3" }}
                  numberOfLines={1}
                >
                  {file.name}
                </Text>
                <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {formatUkuran(file.size)} · ketuk untuk membuka
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Tombol kalender disembunyikan kalau tugas sudah selesai */}
        {tugas.status !== "selesai" ? (
          <AddToCalendarButton
            judul={tugas.judul}
            deadline={tugas.deadline}
            catatan={tugas.matkul}
            onBerhasil={(eventId) => simpanEventKalender(tugas.id, eventId)}
          />
        ) : null}
      </View>

      <Pressable style={styles.tombol} onPress={() => ubahStatus(tugas.id)}>
        <Text style={styles.tombolText}>Ubah Status</Text>
      </Pressable>

      {konfirmasiHapus ? (
        <Pressable style={[styles.tombol, styles.tombolBahaya]} onPress={hapus}>
          <Text style={styles.tombolText}>Yakin hapus? Tekan lagi</Text>
        </Pressable>
      ) : (
        <Pressable
          style={[styles.tombol, styles.tombolBahaya]}
          onPress={() => setKonfirmasiHapus(true)}
        >
          <Text style={styles.tombolText}>Hapus Tugas</Text>
        </Pressable>
      )}

      <Pressable
        style={[styles.tombol, styles.tombolSekunder]}
        onPress={kembali}
      >
        <Text style={styles.tombolText}>Kembali</Text>
      </Pressable>
    </View>
  );
}
