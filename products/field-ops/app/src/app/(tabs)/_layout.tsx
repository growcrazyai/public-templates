import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { useTheme } from "@/theme/use-theme";

export default function TabsLayout() {
  const { tokens } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.accent,
        tabBarInactiveTintColor: tokens.mutedForeground,
        tabBarStyle: { backgroundColor: tokens.surface, borderTopColor: tokens.border },
        sceneStyle: { backgroundColor: tokens.canvas },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarAccessibilityLabel: "Today tab",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sunny-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: "Jobs",
          popToTopOnBlur: true,
          tabBarAccessibilityLabel: "Jobs tab",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase-outline" color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen
        name="sync"
        options={{
          title: "Sync",
          tabBarAccessibilityLabel: "Sync status tab",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cloud-done-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
