import { styles } from "@/app/constants/styles";
import AttachmentPicker from "@/components/AttachmentPicker";
import { useTugas } from "@/context/TugasContext";
import type { Lampiran } from "@/types/lampiran";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

export default function TambahTugas() {
  const router = useRouter();
  const { tambahTugas } = useTugas();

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

  function simpan() {
    if (judul.trim() === "" || matkul.trim() === "" || deadline.trim() === "") {
      setPesanError("Semua kolom wajib diisi");
      return;
    }
    tambahTugas(judul.trim(), matkul.trim(), deadline.trim(), lampiran);
    router.back();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Judul Tugas</Text>
      <TextInput
        style={styles.inputForm}
        placeholder="Contoh: Laporan Praktikum Modul 3"
        value={judul}
        onChangeText={setJudul}
      />

      <Text style={styles.label}>Mata Kuliah</Text>
      <TextInput
        style={styles.inputForm}
        placeholder="Contoh: Pemrograman Mobile"
        value={matkul}
        onChangeText={setMatkul}
      />

      <Text style={styles.label}>Deadline</Text>
      <TextInput
        style={styles.inputForm}
        placeholder="Format: 2026-11-30"
        value={deadline}
        onChangeText={setDeadline}
      />

      <AttachmentPicker value={lampiran} onChange={setLampiran} />

      {pesanError !== "" ? (
        <Text style={styles.errorText}>{pesanError}</Text>
      ) : null}

      <Pressable style={styles.tombol} onPress={simpan}>
        <Text style={styles.tombolText}>Simpan</Text>
      </Pressable>

      <Pressable
        style={[styles.tombol, styles.tombolSekunder]}
        onPress={() => router.back()}
      >
        <Text style={styles.tombolText}>Batal</Text>
      </Pressable>
    </View>
  );
}
