import { GluestackUIProvider } from "@/components/ui/gluestack-ui-provider";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { TugasProvider } from "@/context/TugasContext";
import "@/global.css";
import { siapkanChannelAndroid } from "@/services/notifikasi";
import * as Notifications from "expo-notifications";
import { Href, Stack, useRouter, useSegments } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Platform, View } from "react-native";

// Atur perilaku notifikasi saat aplikasi sedang TERBUKA (foreground).
// Wajib di luar komponen, kalau tidak banner tidak muncul.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Baca payload notifikasi -> tentukan layar tujuan (fallback ke beranda)
function routeToTaskScreen(data?: Record<string, unknown>): Href {
  const screen = data?.screen;
  if (typeof screen === "string" && screen.startsWith("/")) {
    return screen as Href;
  }
  const tugasId = data?.tugasId;
  if (typeof tugasId === "string" && tugasId !== "") {
    return `/detail/${tugasId}` as Href;
  }
  return "/";
}

function Guard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // siapRef: apakah user sudah login & sesi selesai dimuat (aman untuk pindah layar)
  const siapRef = useRef(false);
  // tertunda: tujuan yang menunggu sampai aplikasi siap
  const tertunda = useRef<Href | null>(null);
  // mencegah respons yang sama diproses dua kali
  const terakhirDiproses = useRef<string | null>(null);
// Modul 2 - Navigasi replace: arahkan pengguna sesuai status login
  useEffect(() => {
    if (isLoading) return; // jangan redirect saat loading
    const inAuthGroup = segments[0] === "(auth)";
    if (!user && !inAuthGroup) router.replace("/(auth)/login");
    else if (user && inAuthGroup) router.replace("/");
  }, [user, isLoading, segments]);

  // Setelah siap, jalankan tujuan notifikasi yang tertunda
  useEffect(() => {
    siapRef.current = !isLoading && !!user;
    if (siapRef.current && tertunda.current) {
      const tujuan = tertunda.current;
      tertunda.current = null;
      router.push(tujuan);
    }
  }, [user, isLoading]);

  // Pasang semua pendengar notifikasi (hanya Android/iOS)
  useEffect(() => {
    if (Platform.OS === "web") return; // notifikasi native tidak ada di web

    siapkanChannelAndroid();

    function tangani(response: Notifications.NotificationResponse) {
      const { identifier, content } = response.notification.request;
      const kunci = `${identifier}-${response.notification.date}`;
      if (terakhirDiproses.current === kunci) return;
      terakhirDiproses.current = kunci;

      const data = content.data as Record<string, unknown> | undefined;
      console.log("Notifikasi diketuk, payload:", data);

      const tujuan = routeToTaskScreen(data);
      if (siapRef.current) router.push(tujuan);
      else tertunda.current = tujuan; // belum login/loading: tunda dulu
    }

    // 1. Cold start: aplikasi mati total lalu dibuka dari ketukan notifikasi
    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response) tangani(response);
    });

    // 2. Foreground: notifikasi masuk saat aplikasi terbuka
    const receivedSub = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log(
          "Notifikasi masuk (foreground):",
          notification.request.content,
        );
      },
    );

    // 3. Ketukan notifikasi saat aplikasi di background/foreground
    const responseSub =
      Notifications.addNotificationResponseReceivedListener(tangani);

    // 4. Cleanup: cegah kebocoran memori & listener zombie
    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        // iOS 26+: header transparan secara bawaan, sehingga isi layar tertarik ke bawahnya.
        // false = isi layar otomatis mulai di bawah header.
        headerTransparent: false,
        headerStyle: { backgroundColor: "#1d2b64" },
        headerTintColor: "#ffffff",
        headerBackButtonDisplayMode: "minimal", // hanya tanda panah, tanpa teks "(tabs)"
      }}
    >
      {/* Tab dan login punya tampilan sendiri, jadi header bawaan Stack dimatikan */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      <Stack.Screen name="detail/[id]" options={{ title: "Detail Tugas" }} />
      <Stack.Screen name="tambah" options={{ title: "Tambah Tugas" }} />
      <Stack.Screen name="profile" options={{ title: "Profil" }} />
      <Stack.Screen name="push" options={{ title: "Push Token" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GluestackUIProvider mode="light">
      <AuthProvider>
        <TugasProvider>
          <Guard />
        </TugasProvider>
      </AuthProvider>
    </GluestackUIProvider>
  );
}