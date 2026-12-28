import { useAuth } from "@/context/AuthContext";
import { useTugas } from "@/context/TugasContext";
import { supabase } from "@/lib/supabase";
import { daftarStatus, getStatusColor, getStatusLabel } from "@/utils/status";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function Profile() {
  const router = useRouter();
  const { user } = useAuth();
  const { daftarTugas } = useTugas();
  const [keluar, setKeluar] = useState(false);

  const nama =
    user?.user_metadata?.nama ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Pengguna";
  const email = user?.email ?? "-";
  const inisial = nama.charAt(0).toUpperCase();

  // Progres keseluruhan: tugas selesai / total tugas
  const total = daftarTugas.length;
  const selesai = daftarTugas.filter(
    (t) => getStatusLabel(t.status) === "Selesai",
  ).length;
  const persen = total === 0 ? 0 : Math.round((selesai / total) * 100);

  const pesanProgres =
    total === 0
      ? "Belum ada tugas"
      : persen === 100
        ? "Semua tugas selesai, kerja bagus! 🎉"
        : persen >= 50
          ? "Sudah lebih dari separuh, lanjutkan! 💪"
          : "Ayo mulai dicicil pelan-pelan 🚀";

 // Modul 5 - Image Picker: memilih foto profil dari galeri
  const [foto, setFoto] = useState<string | null>(null);
  const [pesanFoto, setPesanFoto] = useState("");
  const kunciFoto = `foto-profil:${user?.id ?? "tamu"}`;

  useEffect(() => {
    AsyncStorage.getItem(kunciFoto)
      .then(setFoto)
      .catch(() => setPesanFoto("Foto tersimpan gagal dimuat"));
  }, [kunciFoto]);

  async function ubahFoto() {
    setPesanFoto("");
    try {
      const hasil = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.3,
        base64: true,
      });
      if (hasil.canceled) return;
      const aset = hasil.assets[0];
      const uri = aset.base64
        ? `data:${aset.mimeType ?? "image/jpeg"};base64,${aset.base64}`
        : aset.uri;
      await AsyncStorage.setItem(kunciFoto, uri);
      setFoto(uri);
    } catch {
      setPesanFoto("Foto gagal disimpan. Coba foto yang lebih kecil.");
    }
  }

  async function hapusFoto() {
    await AsyncStorage.removeItem(kunciFoto);
    setFoto(null);
  }

async function handleLogout() {
  if (keluar) return;
  setKeluar(true);
  try {
    await supabase.auth.signOut();
    // Guard di app/_layout.tsx otomatis mengarahkan ke halaman login
  } finally {
    setKeluar(false);
  }
}

  return (
    <ScrollView style={s.layar} contentContainerStyle={s.isi}>
      {/* Kartu identitas ala kartu mahasiswa */}
      <View style={s.ktm}>
        <View style={s.ktmAtas}>
          <Pressable onPress={ubahFoto} accessibilityLabel="Ubah foto profil">
            <View style={s.foto}>
              {foto ? (
                <Image source={{ uri: foto }} style={s.gambar} />
              ) : (
                <Text style={s.inisial}>{inisial}</Text>
              )}
            </View>
            <Text style={s.ubah}>Ubah foto</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={s.nama} numberOfLines={2}>
              {nama}
            </Text>
            <Text style={s.email} numberOfLines={1}>
              {email}
            </Text>
          </View>
        </View>
        <View style={s.stabilo}>
          <Text style={s.pesan}>{pesanProgres}</Text>
        </View>
      </View>

      {pesanFoto !== "" ? <Text style={s.galat}>{pesanFoto}</Text> : null}
      {foto ? (
        <Pressable onPress={hapusFoto}>
          <Text style={s.kecil}>Hapus foto profil</Text>
        </Pressable>
      ) : null}

      <View style={s.kartu}>
        <View style={s.baris}>
          <Text style={s.judul}>Progres semua tugas</Text>
          <Text style={s.persen}>{persen}%</Text>
        </View>
        {/* Satu kotak mewakili 10% */}
        <View style={s.petak}>
          {Array.from({ length: 10 }, (_, i) => (
            <View
              key={i}
              style={[s.kotak, i < Math.floor(persen / 10) && s.kotakIsi]}
            />
          ))}
        </View>
        <Text style={s.kecil}>
          {selesai} dari {total} tugas selesai
        </Text>
      </View>

      <View style={[s.kartu, s.baris]}>
        {daftarStatus.map((st) => (
          <View key={st} style={s.kolom}>
            <Text style={[s.angka, { color: getStatusColor(st) }]}>
              {daftarTugas.filter((x) => x.status === st).length}
            </Text>
            <Text style={s.kecil}>{getStatusLabel(st)}</Text>
          </View>
        ))}
      </View>

      <Pressable
        style={({ pressed }) => [s.kartu, pressed && { opacity: 0.6 }]}
        onPress={() => router.push("/push")}
      >
        <View style={s.baris}>
          <View style={{ flex: 1 }}>
            <Text style={s.judul}>Notifikasi dan push token</Text>
            <Text style={s.kecil}>
              Ambil token, uji notifikasi, atur alarm harian
            </Text>
          </View>
          <Text style={s.panah}>›</Text>
        </View>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          s.logout,
          { opacity: pressed || keluar ? 0.6 : 1 },
        ]}
        onPress={handleLogout}
        disabled={keluar}
      >
        {keluar ? (
          <ActivityIndicator color="#dc2626" />
        ) : (
          <Text style={s.logoutText}>Keluar</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  layar: { flex: 1, backgroundColor: "#f3f4f8" },
  isi: { padding: 16, paddingBottom: 40, gap: 12 },
  ktm: { backgroundColor: "#1d2b64", borderRadius: 22, overflow: "hidden" },
  ktmAtas: { flexDirection: "row", gap: 16, padding: 20, alignItems: "center" },
  foto: {
    width: 72,
    height: 88,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  gambar: { width: "100%", height: "100%" },
  ubah: {
    color: "#ffd84d",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 6,
  },
  galat: { color: "#dc2626", fontSize: 13 },
  inisial: { fontSize: 38, fontWeight: "800", color: "#1d2b64" },
  nama: { fontSize: 22, fontWeight: "800", color: "#ffffff" },
  email: { fontSize: 13, color: "#cbd3ea", marginTop: 4 },
  stabilo: { backgroundColor: "#ffd84d", paddingVertical: 10, paddingHorizontal: 20 },
  pesan: { color: "#1d2b64", fontWeight: "700", fontSize: 13 },
  kartu: { backgroundColor: "#ffffff", borderRadius: 18, padding: 16 },
  baris: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  judul: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  persen: { fontSize: 28, fontWeight: "800", color: "#1d2b64" },
  petak: { flexDirection: "row", gap: 4, marginVertical: 10 },
  kotak: { flex: 1, height: 18, borderRadius: 5, backgroundColor: "#eceef4" },
  kotakIsi: { backgroundColor: "#1d2b64" },
  kecil: { fontSize: 13, color: "#64748b" },
  kolom: { flex: 1, alignItems: "center" },
  angka: { fontSize: 26, fontWeight: "800" },
  panah: { fontSize: 28, color: "#94a3b8" },
  logout: {
    borderWidth: 1.5,
    borderColor: "#dc2626",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  logoutText: { color: "#dc2626", fontSize: 15, fontWeight: "700" },
});