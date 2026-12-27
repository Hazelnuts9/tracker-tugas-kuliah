import { Tabs } from "expo-router";
import { SymbolView } from "expo-symbols";

import { useClientOnlyValue } from "@/components/useClientOnlyValue";

// Warna tetap, tidak bergantung tema HP (terang/gelap)
const WARNA_AKTIF = "#1d2b64";
const WARNA_TIDAK_AKTIF = "#64748b";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: WARNA_AKTIF,
        tabBarInactiveTintColor: WARNA_TIDAK_AKTIF,
        headerStyle: { backgroundColor: "#1d2b64" },
        headerTintColor: "#ffffff",
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Tugas Kuliah",
          headerTitle: "Tracker Tugas & Deadline",
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: "list.bullet",
                android: "list",
                web: "list",
              }}
              tintColor={color}
              size={28}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: "Statistik",
          headerTitle: "Ringkasan Tugas",
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: "chart.bar",
                android: "bar_chart",
                web: "bar_chart",
              }}
              tintColor={color}
              size={28}
            />
          ),
        }}
      />
    </Tabs>
  );
}
