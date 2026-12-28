import * as DocumentPicker from "expo-document-picker";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Lampiran } from "../types/lampiran";

type Props = {
  value: Lampiran[];
  onChange: (next: Lampiran[]) => void;
};

function formatUkuran(size?: number) {
  if (!size) return "Ukuran tidak diketahui";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
// Modul 5 - Document Picker: memilih file lampiran
export default function AttachmentPicker({ value, onChange }: Props) {
  async function pickDocument() {
    const result = await DocumentPicker.getDocumentAsync({
      multiple: true,
      copyToCacheDirectory: true,
    });

    // User menekan Cancel: tidak ada yang diubah
    if (result.canceled) return;

    const baru: Lampiran[] = result.assets.map((asset) => ({
      name: asset.name,
      size: asset.size,
      mimeType: asset.mimeType,
      uri: asset.uri,
    }));

    onChange([...value, ...baru]);
  }

  function hapus(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Lampiran</Text>

      <Pressable style={styles.button} onPress={pickDocument}>
        <Text style={styles.buttonText}>📎 Tambah Lampiran</Text>
      </Pressable>

      {value.length === 0 ? (
        <Text style={styles.kosong}>Belum ada lampiran</Text>
      ) : (
        value.map((file, index) => (
          <View key={`${file.uri}-${index}`} style={styles.item}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={1}>
                {file.name}
              </Text>
              <Text style={styles.itemMeta}>
                {formatUkuran(file.size)} ·{" "}
                {file.mimeType ?? "tipe tidak diketahui"}
              </Text>
            </View>
            <Pressable onPress={() => hapus(index)} hitSlop={8}>
              <Text style={styles.hapus}>Hapus</Text>
            </Pressable>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 12 },
  label: { fontSize: 14, fontWeight: "700", marginBottom: 8 },
  button: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#1d2b64",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: { color: "#1d2b64", fontWeight: "700" },
  kosong: { color: "#888", marginTop: 8, fontSize: 13 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f0f0f0",
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  itemInfo: { flex: 1, marginRight: 12 },
  itemName: { fontWeight: "600" },
  itemMeta: { fontSize: 12, color: "#666", marginTop: 2 },
  hapus: { color: "#d33", fontWeight: "600" },
});
