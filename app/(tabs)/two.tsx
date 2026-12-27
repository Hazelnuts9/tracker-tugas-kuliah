import { useTugas } from "@/context/TugasContext";
import { daftarStatus, getStatusColor, getStatusLabel } from "@/utils/status";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Tanggal lokal dalam format "YYYY-MM-DD"
function keTeks(d: Date): string {
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tgl = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${bulan}-${tgl}`;
}

export default function Statistik() {
  const router = useRouter();
  const { daftarTugas } = useTugas();

  // useMemo: hitung ulang hanya kalau daftarTugas berubah
  const data = useMemo(() => {
    const total = daftarTugas.length;
    const aktif = daftarTugas
      .filter((t) => t.status !== "selesai")
      .sort((a, b) => a.deadline.localeCompare(b.deadline));
    const selesai = total - aktif.length;
    const persen = total === 0 ? 0 : Math.round((selesai / total) * 100);
    const terlambat = aktif.filter((t) => t.deadline < keTeks(new Date())).length;

    // Jumlah deadline per hari untuk 7 hari ke depan
    const minggu = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const jumlah = aktif.filter((t) => t.deadline === keTeks(d)).length;
      return { nama: i === 0 ? "Ini" : HARI[d.getDay()], jumlah };
    });

    // Tugas belum selesai per mata kuliah, terbanyak di atas
    const hitung: Record<string, number> = {};
    aktif.forEach((t) => (hitung[t.matkul] = (hitung[t.matkul] ?? 0) + 1));
    const matkul = Object.entries(hitung).sort((a, b) => b[1] - a[1]);

    return { total, aktif, selesai, persen, terlambat, minggu, matkul };
  }, [daftarTugas]);

  const puncak = Math.max(1, ...data.minggu.map((h) => h.jumlah));

  return (
    <ScrollView style={s.layar} contentContainerStyle={s.isi}>
      <View style={s.hero}>
        <Text style={s.persen}>{data.persen}%</Text>
        <Text style={s.putih}>
          {data.selesai} dari {data.total} tugas selesai
        </Text>
        <Text style={s.pudar}>
          {data.terlambat > 0
            ? `${data.terlambat} tugas sudah lewat deadline`
            : "Tidak ada tugas yang terlambat"}
        </Text>
        {/* Satu batang, tiga warna status */}
        <View style={s.gabungan}>
          {daftarStatus.map((st) => (
            <View
              key={st}
              style={{
                flex: daftarTugas.filter((t) => t.status === st).length,
                backgroundColor:
                  st === "selesai"
                    ? "#4ade80"
                    : st === "proses"
                      ? "#ffd84d"
                      : "#8b95bd",
              }}
            />
          ))}
        </View>
      </View>

      <View style={s.tiga}>
        {daftarStatus.map((st) => (
          <View
            key={st}
            style={[s.ubin, { borderTopColor: getStatusColor(st) }]}
          >
            <Text style={[s.angka, { color: getStatusColor(st) }]}>
              {daftarTugas.filter((t) => t.status === st).length}
            </Text>
            <Text style={s.kecil}>{getStatusLabel(st)}</Text>
          </View>
        ))}
      </View>

      <View style={s.kartu}>
        <Text style={s.judul}>Deadline 7 hari ke depan</Text>
        <View style={s.grafik}>
          {data.minggu.map((h, i) => (
            <View key={i} style={s.kolom}>
              <Text style={s.kecil}>{h.jumlah || ""}</Text>
              <View
                style={[
                  s.tiang,
                  { height: 4 + (h.jumlah / puncak) * 72 },
                  h.jumlah > 0 && { backgroundColor: "#1d2b64" },
                ]}
              />
              <Text style={s.kecil}>{h.nama}</Text>
            </View>
          ))}
        </View>
      </View>

      {data.matkul.length > 0 ? (
        <View style={s.kartu}>
          <Text style={s.judul}>Sisa tugas per mata kuliah</Text>
          {data.matkul.map(([nama, jumlah]) => (
            <View key={nama} style={{ marginTop: 12 }}>
              <Text style={s.kecil}>
                {nama}: {jumlah}
              </Text>
              <View style={s.jalur}>
                <View
                  style={[
                    s.isiJalur,
                    { width: `${(jumlah / data.aktif.length) * 100}%` },
                  ]}
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={s.judul}>Deadline terdekat</Text>
      {data.aktif.length === 0 ? (
        <Text style={s.kecil}>Tidak ada tugas yang tertunda</Text>
      ) : null}
      {data.aktif.slice(0, 3).map((item) => (
        <Pressable
          key={item.id}
          style={s.kartu}
          onPress={() =>
            router.push({ pathname: "/detail/[id]", params: { id: item.id } })
          }
        >
          <Text style={s.judul}>{item.judul}</Text>
          <Text style={s.kecil}>
            {item.matkul}, {item.deadline}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  layar: { flex: 1, backgroundColor: "#f3f4f8" },
  isi: { padding: 16, paddingBottom: 40, gap: 12 },
  hero: { backgroundColor: "#1d2b64", borderRadius: 22, padding: 20 },
  persen: { fontSize: 56, fontWeight: "800", color: "#ffd84d" },
  putih: { fontSize: 16, fontWeight: "700", color: "#ffffff" },
  pudar: { fontSize: 13, color: "#cbd3ea", marginTop: 4 },
  gabungan: {
    flexDirection: "row",
    height: 12,
    borderRadius: 6,
    overflow: "hidden",
    marginTop: 16,
    backgroundColor: "#34427c",
  },
  tiga: { flexDirection: "row", gap: 8 },
  ubin: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderTopWidth: 4,
    paddingVertical: 12,
  },
  angka: { fontSize: 26, fontWeight: "800" },
  kartu: { backgroundColor: "#ffffff", borderRadius: 18, padding: 16 },
  judul: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  kecil: { fontSize: 13, color: "#64748b" },
  grafik: { flexDirection: "row", alignItems: "flex-end", marginTop: 12 },
  kolom: { flex: 1, alignItems: "center", gap: 4 },
  tiang: { width: 18, borderRadius: 6, backgroundColor: "#dfe2ee" },
  jalur: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#eceef4",
    overflow: "hidden",
    marginTop: 4,
  },
  isiJalur: { height: 10, backgroundColor: "#1d2b64" },
});