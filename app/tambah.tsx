import AttachmentPicker from "@/components/AttachmentPicker";
import { Button, ButtonText } from "@/components/ui/button";
import { useTugas } from "@/context/TugasContext";
import type { Lampiran } from "@/types/lampiran";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const BULAN = [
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
const CEPAT: [string, number][] = [
  ["Hari ini", 0],
  ["Besok", 1],
  ["3 hari lagi", 3],
  ["1 minggu", 7],
];

// Tanda "-" ditambahkan otomatis saat mengetik angka
function rapikanTanggal(teks: string): string {
  const a = teks.replace(/\D/g, "").slice(0, 8);
  return [a.slice(0, 2), a.slice(2, 4), a.slice(4)].filter(Boolean).join("-");
}

export default function TambahTugas() {
  const router = useRouter();
  const { tambahTugas, daftarTugas } = useTugas();
  // Mata kuliah yang pernah dipakai, untuk dipilih cepat
  const pernah = [...new Set(daftarTugas.map((x) => x.matkul))].slice(0, 6);

  // State: satu state untuk satu kolom isian
  const [judul, setJudul] = useState("");
  const [matkul, setMatkul] = useState("");
  const [deadline, setDeadline] = useState("");
  const [lampiran, setLampiran] = useState<Lampiran[]>([]);
  const [pesanError, setPesanError] = useState("");

  // Pesan error hilang otomatis saat salah satu kolom diubah
  useEffect(() => {
    if (pesanError !== "") {
      setPesanError("");
    }
  }, [judul, matkul, deadline]);

  // Isi deadline cepat: sekian hari dari sekarang (waktu lokal)
  function pilihDeadline(hari: number) {
    const t = new Date();
    t.setDate(t.getDate() + hari);
    const bulan = String(t.getMonth() + 1).padStart(2, "0");
    const tgl = String(t.getDate()).padStart(2, "0");
    setDeadline(`${tgl}-${bulan}-${t.getFullYear()}`);
  }

  function simpan() {
    if (judul.trim() === "" || matkul.trim() === "" || deadline.trim() === "") {
      setPesanError("Semua kolom wajib diisi");
      return;
    }
    const teks = deadline.trim();
    const [d, m, y] = teks.split("-").map(Number);
    const tgl = new Date(y, m - 1, d);
    if (!/^\d{2}-\d{2}-\d{4}$/.test(teks) || tgl.getMonth() !== m - 1) {
      setPesanError("Deadline harus tanggal valid, format 31-12-2026");
      return;
    }
    // Disimpan sebagai YYYY-MM-DD agar urutan dan pengingat tetap benar
    const tersimpan = teks.split("-").reverse().join("-");
    tambahTugas(judul.trim(), matkul.trim(), tersimpan, lampiran);
    router.back();
  }

  const [hari, bulan] = deadline.split("-");

  return (
    <ScrollView
      style={s.layar}
      contentContainerStyle={s.isi}
      keyboardShouldPersistTaps="handled"
    >
      {/* Pratinjau: berubah saat form diisi */}
      <View style={s.pratinjau}>
        <View style={s.kalender}>
          <Text style={s.tgl}>{hari || "?"}</Text>
          <Text style={s.bln}>{BULAN[Number(bulan) - 1] ?? "tgl"}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.judulPratinjau} numberOfLines={2}>
            {judul || "Tugas barumu"}
          </Text>
          <Text style={s.matkulPratinjau}>{matkul || "Mata kuliah"}</Text>
        </View>
      </View>

      <View style={s.kartu}>
        <Text style={s.label}>📝 Judul tugas</Text>
        <TextInput
          style={s.input}
          placeholder="Contoh: Laporan Praktikum Modul 3"
          placeholderTextColor="#94a3b8"
          value={judul}
          onChangeText={setJudul}
        />

        <Text style={s.label}>📚 Mata kuliah</Text>
        <TextInput
          style={s.input}
          placeholder="Contoh: Pemrograman Mobile"
          placeholderTextColor="#94a3b8"
          value={matkul}
          onChangeText={setMatkul}
        />
        <View style={s.deret}>
          {pernah.map((nama) => (
            <Pressable
              key={nama}
              style={[s.chip, matkul === nama && s.chipAktif]}
              onPress={() => setMatkul(nama)}
            >
              <Text style={s.chipTeks}>{nama}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={s.kartu}>
        <Text style={s.label}>⏰ Deadline</Text>
        <TextInput
          style={s.input}
          placeholder="Tanggal-bulan-tahun, mis. 30-11-2026"
          placeholderTextColor="#94a3b8"
          keyboardType="number-pad"
          value={deadline}
          onChangeText={(x) => setDeadline(rapikanTanggal(x))}
        />
        <View style={s.deret}>
          {CEPAT.map(([label, n]) => (
            <Pressable
              key={label}
              style={s.chip}
              onPress={() => pilihDeadline(n)}
            >
              <Text style={s.chipTeks}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={s.kartu}>
        <AttachmentPicker value={lampiran} onChange={setLampiran} />
      </View>

      {pesanError !== "" ? <Text style={s.galat}>{pesanError}</Text> : null}

      <Button size="lg" className="rounded-xl bg-[#1d2b64]" onPress={simpan}>
        <ButtonText className="text-white">Simpan tugas</ButtonText>
      </Button>
      <Button
        size="lg"
        variant="outline"
        className="rounded-xl"
        onPress={() => router.back()}
      >
        <ButtonText>Batal</ButtonText>
      </Button>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  layar: { flex: 1, backgroundColor: "#f3f4f8" },
  isi: { padding: 16, paddingBottom: 40, gap: 12 },
  pratinjau: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    backgroundColor: "#1d2b64",
    borderRadius: 22,
    padding: 16,
  },
  kalender: {
    width: 64,
    height: 72,
    borderRadius: 14,
    backgroundColor: "#ffd84d",
    alignItems: "center",
    justifyContent: "center",
  },
  tgl: { fontSize: 28, fontWeight: "800", color: "#1d2b64" },
  bln: { fontSize: 13, fontWeight: "700", color: "#1d2b64" },
  judulPratinjau: { fontSize: 18, fontWeight: "800", color: "#ffffff" },
  matkulPratinjau: { fontSize: 13, color: "#cbd3ea", marginTop: 4 },
  kartu: { backgroundColor: "#ffffff", borderRadius: 18, padding: 16 },
  label: { fontSize: 14, fontWeight: "700", color: "#0f172a", marginBottom: 8 },
  input: {
    backgroundColor: "#f3f4f8",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    color: "#0f172a",
  },
  deret: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  chip: {
    backgroundColor: "#fff3bf",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipAktif: { backgroundColor: "#ffd84d" },
  chipTeks: { fontSize: 13, color: "#1d2b64", fontWeight: "600" },
  galat: { color: "#dc2626", fontWeight: "600" },
});
