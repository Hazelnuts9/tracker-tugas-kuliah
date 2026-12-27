import { supabase } from "@/lib/supabase";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [lihatPassword, setLihatPassword] = useState(false);

  const handleSubmit = async () => {
    if (loading) return; // cegah double submit

    //trim input untuk menghindari spasi di awal/akhir
    const cleanEmail = email.trim();
    const cleanNama = nama.trim();

    if (!cleanEmail || !password) {
      setMessage("Email dan password wajib diisi.");
      return;
    }
    if (isRegistering && !cleanNama) {
      setMessage("Nama lengkap wajib diisi.");
      return;
    }
    if (isRegistering && password.length < 6) {
      setMessage("Password minimal 6 karakter.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { nama: cleanNama } },
        });
        if (error) throw error;

        setMessage(
          data.session
            ? "Pendaftaran berhasil!"
            : "Pendaftaran berhasil, cek email untuk verifikasi.",
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        // Pengalihan layar ditangani route guard di app/_layout.tsx
      }
    } catch (e: any) {
      setMessage(e?.message ?? "Terjadi kesalahan, coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  function gantiMode(daftar: boolean) {
    if (loading) return;
    setIsRegistering(daftar);
    setMessage("");
  }

  return (
    <KeyboardAvoidingView
      style={styles.layar}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.isi}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.lingkaranBesar} />
          <View style={styles.lingkaranKecil} />
          <Text style={styles.judul}>
            {isRegistering
              ? "Mulai catat\ntugasmu"
              : "Deadline aman,\nhati tenang"}
          </Text>
          <Text style={styles.subjudul}>Tracker tugas kuliah</Text>
        </View>

        <View style={styles.kartu}>
          {/* Pilihan Masuk / Daftar */}
          <View style={styles.tab}>
            {[false, true].map((daftar) => (
              <Pressable
                key={String(daftar)}
                onPress={() => gantiMode(daftar)}
                style={[
                  styles.tabItem,
                  isRegistering === daftar && styles.tabAktif,
                ]}
              >
                <Text
                  style={[
                    styles.tabTeks,
                    isRegistering === daftar && styles.tabTeksAktif,
                  ]}
                >
                  {daftar ? "Daftar" : "Masuk"}
                </Text>
              </Pressable>
            ))}
          </View>

          {isRegistering && (
            <TextInput
              style={styles.input}
              placeholder="Nama lengkap"
              placeholderTextColor="#8a93b2"
              autoCapitalize="words"
              value={nama}
              onChangeText={setNama}
              editable={!loading}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#8a93b2"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />

          <View>
            <TextInput
              style={[styles.input, { paddingRight: 52 }]}
              placeholder="Password"
              placeholderTextColor="#8a93b2"
              secureTextEntry={!lihatPassword}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />
            <Pressable
              style={styles.mata}
              onPress={() => setLihatPassword(!lihatPassword)}
              accessibilityLabel="Tampilkan atau sembunyikan password"
            >
              <SymbolView
                name={
                  lihatPassword
                    ? {
                        ios: "eye.slash",
                        android: "visibility_off",
                        web: "visibility_off",
                      }
                    : { ios: "eye", android: "visibility", web: "visibility" }
                }
                tintColor="#1d2b64"
                size={22}
              />
            </Pressable>
          </View>

          {!!message && <Text style={styles.pesan}>{message}</Text>}

          <Pressable
            style={({ pressed }) => [
              styles.tombol,
              (pressed || loading) && { opacity: 0.7 },
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#1d2b64" />
            ) : (
              <Text style={styles.tombolTeks}>
                {isRegistering ? "Buat akun" : "Masuk"}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  layar: { flex: 1, backgroundColor: "#eef1f8" },
  isi: { flexGrow: 1, paddingBottom: 32 },
  header: {
    backgroundColor: "#1d2b64",
    paddingTop: 96,
    paddingBottom: 72,
    paddingHorizontal: 28,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    overflow: "hidden",
  },
  lingkaranBesar: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "#ffc857",
    top: -70,
    right: -60,
  },
  lingkaranKecil: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 12,
    borderColor: "#ff7a6b",
    top: 120,
    right: 30,
  },
  judul: { color: "#ffffff", fontSize: 34, lineHeight: 42, fontWeight: "800" },
  subjudul: { color: "#cbd3ea", fontSize: 15, marginTop: 10 },
  kartu: {
    backgroundColor: "#ffffff",
    marginHorizontal: 20,
    marginTop: -36,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    elevation: 4,
  },
  tab: {
    flexDirection: "row",
    backgroundColor: "#eef1f8",
    borderRadius: 14,
    padding: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 11,
  },
  tabAktif: { backgroundColor: "#1d2b64" },
  tabTeks: { color: "#5b6485", fontWeight: "600" },
  tabTeksAktif: { color: "#ffffff" },
  input: {
    backgroundColor: "#eef1f8",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: "#0f172a",
  },
  mata: {
    position: "absolute",
    right: 6,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  pesan: { color: "#b45309", fontSize: 13 },
  tombol: {
    backgroundColor: "#ffc857",
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  tombolTeks: { color: "#1d2b64", fontSize: 16, fontWeight: "800" },
});
