import ErrorMessage from "@/components/ErrorMessage";
import Loading from "@/components/Loading";
import { useAuth } from "@/context/AuthContext";
import { useTugas } from "@/context/TugasContext";
import { StatusTugas, Tugas } from "@/types/tugas";
import { daftarStatus, getStatusColor, getStatusLabel } from "@/utils/status";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Modul 1 - Custom Function & Loop: menghitung jumlah tugas sesuai status
function hitungStatus(daftar: Tugas[], status: StatusTugas): number {
  let total = 0;
  for (let i = 0; i < daftar.length; i++) {
    if (daftar[i].status === status) {
      total = total + 1;
    }
  }
  return total;
}

// Custom function: dijalankan saat kotak ringkasan ditekan
function tampilkanHello() {
  console.log("Hello World");
}

// Custom function: selisih hari antara hari ini dan deadline (format "YYYY-MM-DD")
function hitungSisaHari(deadline: string): number {
  const tanggal = new Date(deadline + "T00:00:00");
  const hariIni = new Date();
  hariIni.setHours(0, 0, 0, 0);
  return Math.round(
    (tanggal.getTime() - hariIni.getTime()) / (1000 * 60 * 60 * 24),
  );
}

// Custom function: label + warna badge deadline
function getBadgeDeadline(sisa: number) {
  if (sisa < 0)
    return {
      teks: `Terlambat ${Math.abs(sisa)} hari`,
      warna: "#dc2626",
      latar: "#fee2e2",
    };
  if (sisa === 0)
    return { teks: "Hari ini", warna: "#c2410c", latar: "#ffedd5" };
  if (sisa === 1) return { teks: "Besok", warna: "#c2410c", latar: "#ffedd5" };
  if (sisa <= 3)
    return { teks: `${sisa} hari lagi`, warna: "#a16207", latar: "#fef9c3" };
  return { teks: `${sisa} hari lagi`, warna: "#475569", latar: "#f1f5f9" };
}

// Custom function: "2026-12-26" -> "Sab, 26 Des"
function formatTanggal(deadline: string): string {
  const d = new Date(deadline + "T00:00:00");
  if (isNaN(d.getTime())) return deadline;
  const hari = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const bulan = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${hari[d.getDay()]}, ${d.getDate()} ${bulan[d.getMonth()]}`;
}

function sudahSelesai(status: StatusTugas): boolean {
  return getStatusLabel(status) === "Selesai";
}

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();
  const { daftarTugas, sedangMemuat, pesanError, muatDariApi, siap } =
    useTugas();

  const namaUser =
    user?.user_metadata?.nama ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "";
// Modul 2 - useState & useEffect: menyimpan data layar dan menjalankan aksi otomatis
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState<StatusTugas | null>(null);

  useEffect(() => {
    console.log("Halaman daftar tugas dimuat");
    if (siap) muatDariApi();
  }, [siap]);

  useEffect(() => {
    console.log(`Kata kunci pencarian: "${kataKunci}"`);
  }, [kataKunci]);

  function tekanRingkasan(s: StatusTugas) {
    tampilkanHello();
    setFilterStatus(filterStatus === s ? null : s);
  }

  function bukaDetail(id: string) {
    router.push({ pathname: "/detail/[id]", params: { id } });
  }

  const hasil = daftarTugas
    .filter((item) => {
      const kata = kataKunci.toLowerCase();
      const cocokKata =
        item.judul.toLowerCase().includes(kata) ||
        item.matkul.toLowerCase().includes(kata);
      return (
        cocokKata && (filterStatus === null || item.status === filterStatus)
      );
    })
    .sort((a, b) => {
      const urutan =
        daftarStatus.indexOf(a.status) - daftarStatus.indexOf(b.status);
      return urutan !== 0 ? urutan : a.deadline.localeCompare(b.deadline);
    });

  const belumSelesai = daftarTugas
    .filter((t) => !sudahSelesai(t.status))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));

  const fokus = belumSelesai.length > 0 ? belumSelesai[0] : null;

  const persen = daftarTugas.length
    ? Math.round(
        (hitungStatus(daftarTugas, "selesai") / daftarTugas.length) * 100,
      )
    : 0;

  return (
    <View style={s.layar}>
      <FlatList
        data={hasil}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.isi}
        refreshControl={
          <RefreshControl refreshing={sedangMemuat} onRefresh={muatDariApi} />
        }
        ListHeaderComponent={
          <View>
            {/* Header: sapaan + deadline terdekat */}
            <View style={s.hero}>
              <View style={s.baris}>
                <Text style={s.sapaan}>
                  Halo{namaUser ? `, ${namaUser}` : ""}
                </Text>
                <Pressable
                  style={s.profil}
                  onPress={() => router.push("/profile")}
                >
                  <SymbolView
                    name={{
                      ios: "person.fill",
                      android: "person",
                      web: "person",
                    }}
                    tintColor="#ffffff"
                    size={22}
                  />
                </Pressable>
              </View>

              {fokus ? (
                <Pressable onPress={() => bukaDetail(fokus.id)}>
                  <Text style={s.heroKecil}>Kerjakan berikutnya</Text>
                  <Text style={s.heroAngka}>
                    {getBadgeDeadline(hitungSisaHari(fokus.deadline)).teks}
                  </Text>
                  <Text style={s.heroJudul}>{fokus.judul}</Text>
                  <Text style={s.heroKecil}>
                    {fokus.matkul}, {formatTanggal(fokus.deadline)}
                  </Text>
                </Pressable>
              ) : (
                <Text style={s.heroJudul}>Tidak ada tugas yang tertunda</Text>
              )}

              <View style={s.jalur}>
                <View style={[s.isiJalur, { width: `${persen}%` }]} />
              </View>
              <Text style={s.heroKecil}>
                {hitungStatus(daftarTugas, "selesai")} dari {daftarTugas.length}{" "}
                tugas selesai
              </Text>
            </View>

            {/* Ringkasan sekaligus filter */}
            <View style={s.ringkasan}>
              {daftarStatus.map((st) => (
                <Pressable
                  key={st}
                  onPress={() => tekanRingkasan(st)}
                  style={[s.kotak, filterStatus === st && s.kotakAktif]}
                >
                  <Text style={[s.angka, { color: getStatusColor(st) }]}>
                    {hitungStatus(daftarTugas, st)}
                  </Text>
                  <Text style={s.kecil}>{getStatusLabel(st)}</Text>
                </Pressable>
              ))}
            </View>

            <TextInput
              placeholder="Cari tugas atau mata kuliah"
              placeholderTextColor="#94a3b8"
              style={s.cari}
              value={kataKunci}
              onChangeText={setKataKunci}
            />

            <View style={[s.baris, { marginBottom: 10 }]}>
              <Text style={s.subJudul}>
                {filterStatus ? getStatusLabel(filterStatus) : "Semua tugas"} (
                {hasil.length})
              </Text>
              <Pressable onPress={muatDariApi} disabled={sedangMemuat}>
                <Text style={s.tautan}>Muat dari API</Text>
              </Pressable>
            </View>

            {sedangMemuat ? (
              <Loading teks="Mengambil data dari API..." />
            ) : null}
            {pesanError !== "" ? (
              <ErrorMessage pesan={pesanError} onCoba={muatDariApi} />
            ) : null}
          </View>
        }
        ListEmptyComponent={<Text style={s.kosong}>Tugas tidak ditemukan</Text>}
        renderItem={({ item }) => {
          const selesai = sudahSelesai(item.status);
          const badge = getBadgeDeadline(hitungSisaHari(item.deadline));
          const warna = getStatusColor(item.status);
          const [, tanggal, bulan] = formatTanggal(item.deadline).split(" ");
          return (
            <Pressable
              onPress={() => bukaDetail(item.id)}
              style={({ pressed }) => [s.kartu, pressed && s.ditekan]}
            >
              <View
                style={[
                  s.kalender,
                  { backgroundColor: selesai ? "#eceef4" : badge.latar },
                ]}
              >
                <Text
                  style={[s.tgl, { color: selesai ? "#64748b" : badge.warna }]}
                >
                  {tanggal ?? "-"}
                </Text>
                <Text
                  style={[s.bln, { color: selesai ? "#64748b" : badge.warna }]}
                >
                  {bulan ?? ""}
                </Text>
              </View>
{/* Modul 1 - Inline Style: gaya ditulis langsung pada komponen */}
              <View style={{ flex: 1 }}>
                <Text style={[s.judul, selesai && s.coret]} numberOfLines={2}>
                  {item.judul}
                </Text>
                <Text style={s.kecil}>
                  {item.matkul}
                  {item.lampiran && item.lampiran.length > 0
                    ? `, ${item.lampiran.length} lampiran`
                    : ""}
                </Text>
                <View style={s.meta}>
                  <View style={[s.titik, { backgroundColor: warna }]} />
                  <Text style={[s.kecil, { color: warna }]}>
                    {getStatusLabel(item.status)}
                  </Text>
                  {selesai ? null : (
                    <Text style={[s.sisa, { color: badge.warna }]}>
                      {badge.teks}
                    </Text>
                  )}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      {/* Tombol tambah mengambang */}
      <Pressable
        style={s.fab}
        onPress={() => router.push("/tambah")}
        accessibilityLabel="Tambah tugas"
      >
        <Text style={s.fabTeks}>+ Tugas baru</Text>
      </Pressable>
    </View>
  );
}
// Modul 1 - External Style: gaya tampilan dikumpulkan dalam StyleSheet
const s = StyleSheet.create({
  layar: { flex: 1, backgroundColor: "#eef1f8" },
  isi: { padding: 16, paddingBottom: 96 },
  baris: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },

  hero: {
    backgroundColor: "#1d2b64",
    borderRadius: 24,
    padding: 20,
    marginBottom: 12,
  },
  sapaan: { flex: 1, color: "#e1e6f7", fontSize: 18, fontWeight: "600" },
  profil: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 999,
    padding: 8,
  },
  heroKecil: { color: "#cbd3ea", fontSize: 13, marginTop: 8 },
  heroAngka: {
    color: "#ffd84d",
    fontSize: 40,
    fontWeight: "800",
    marginTop: 2,
  },
  heroJudul: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 8,
  },

  ringkasan: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 6,
    marginBottom: 12,
  },
  kotak: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 14,
  },
  kotakAktif: { backgroundColor: "#e1e6f7" },
  angka: { fontSize: 22, fontWeight: "800" },

  cari: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    color: "#0f172a",
  },
  subJudul: { fontSize: 16, fontWeight: "700", color: "#0f172a" },
  tautan: { color: "#1d2b64", fontWeight: "600", fontSize: 13 },
  kosong: { textAlign: "center", color: "#94a3b8", marginTop: 24 },

  kartu: {
    flexDirection: "row",
    gap: 14,
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
  },
  ditekan: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  kalender: {
    width: 58,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  tgl: { fontSize: 24, fontWeight: "800" },
  bln: { fontSize: 13, fontWeight: "600" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  titik: { width: 8, height: 8, borderRadius: 4 },
  sisa: { marginLeft: "auto", fontSize: 12, fontWeight: "700" },
  judul: { fontSize: 16, fontWeight: "700", color: "#0f172a", marginBottom: 2 },
  coret: { textDecorationLine: "line-through", color: "#94a3b8" },
  kecil: { fontSize: 13, color: "#64748b" },

  jalur: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.18)",
    marginTop: 16,
    overflow: "hidden",
  },
  isiJalur: { height: 8, backgroundColor: "#ffd84d" },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    height: 54,
    paddingHorizontal: 22,
    borderRadius: 27,
    backgroundColor: "#ffd84d",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
  },
  fabTeks: { color: "#1d2b64", fontSize: 16, fontWeight: "800" },
});
