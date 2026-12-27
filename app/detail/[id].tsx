import AddToCalendarButton from "@/components/AddToCalenderButton";
import { styles } from "@/constants/styles";
import { useTugas } from "@/context/TugasContext";
import type { Lampiran } from "@/types/lampiran";
import {
  getDeadlineColor,
  getStatusColor,
  getStatusLabel,
} from "@/utils/status";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

function formatUkuran(size?: number) {
  if (!size) return "Ukuran tidak diketahui";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function adalahGambar(file: Lampiran) {
  return file.mimeType?.startsWith("image/") ?? false;
}

function tampilkanPesan(judul: string, pesan: string) {
  if (Platform.OS === "web") {
    window.alert(`${judul}\n${pesan}`);
  } else {
    Alert.alert(judul, pesan);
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
  // State: gambar lampiran yang sedang diperbesar (null = tertutup)
  const [gambarTerbuka, setGambarTerbuka] = useState<string | null>(null);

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

  // Gambar: pratinjau di dalam aplikasi. File lain: menu buka/bagikan bawaan HP
  async function bukaLampiran(file: Lampiran) {
    if (adalahGambar(file)) {
      setGambarTerbuka(file.uri);
      return;
    }
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: file.mimeType,
          dialogTitle: file.name,
        });
      } else {
        // Web: alamat file berupa blob, bisa dibuka langsung di tab baru
        await Linking.openURL(file.uri);
      }
    } catch (error) {
      // Tampilkan penyebab asli supaya mudah dilacak
      const detail = error instanceof Error ? error.message : String(error);
      console.log("Gagal membuka lampiran:", file.uri, error);
      tampilkanPesan(
        "Gagal membuka",
        `File ini tidak bisa dibuka.\n\n${detail}`,
      );
    }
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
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

        {/* Daftar lampiran: gambar tampil sebagai pratinjau, ketuk untuk membuka */}
        {tugas.lampiran && tugas.lampiran.length > 0 ? (
          <View style={{ marginTop: 12 }}>
            <Text style={styles.subJudul}>
              📎 Lampiran ({tugas.lampiran.length})
            </Text>
            {tugas.lampiran.map((file, index) => (
              <Pressable
                key={`${file.uri}-${index}`}
                onPress={() => bukaLampiran(file)}
                style={({ pressed }) => ({
                  backgroundColor: "#eef2ff",
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 8,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                {adalahGambar(file) ? (
                  <Image
                    source={{ uri: file.uri }}
                    style={{
                      width: "100%",
                      height: 140,
                      borderRadius: 8,
                      marginBottom: 8,
                    }}
                    resizeMode="cover"
                  />
                ) : null}
                <Text
                  style={{ fontWeight: "600", color: "#1d2b64" }}
                  numberOfLines={1}
                >
                  {file.name}
                </Text>
                <Text style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {formatUkuran(file.size)} ·{" "}
                  {adalahGambar(file)
                    ? "ketuk untuk memperbesar"
                    : "ketuk untuk membuka"}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Tombol kalender disembunyikan kalau tugas sudah selesai */}
        {tugas.status !== "selesai" && !tugas.eventKalenderId ? (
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

      {/* Pratinjau gambar layar penuh: ketuk di mana saja untuk menutup */}
      <Modal
        visible={gambarTerbuka !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setGambarTerbuka(null)}
      >
        <Pressable
          onPress={() => setGambarTerbuka(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.9)",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          {gambarTerbuka ? (
            <Image
              source={{ uri: gambarTerbuka }}
              style={{ width: "100%", height: "80%" }}
              resizeMode="contain"
            />
          ) : null}
          <Text style={{ color: "#fff", marginTop: 12 }}>
            Ketuk untuk menutup
          </Text>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}
