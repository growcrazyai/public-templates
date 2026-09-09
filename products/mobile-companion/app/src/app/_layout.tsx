import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorState } from "@/components/error-state";
import { Screen } from "@/components/screen";
import { NotesDataProvider } from "@/features/notes/use-notes";
import { ThemeProvider, useTheme } from "@/theme/use-theme";

export function ErrorBoundary({ retry }: { retry: () => Promise<void> }) {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <Screen>
          <ErrorState
            title="This screen lost its place"
            message="Your items are safe. Reload this route to continue."
            onRetry={() => void retry()}
          />
        </Screen>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

function Navigation() {
  const { tokens } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: tokens.canvas },
        headerTintColor: tokens.foreground,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: tokens.canvas },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="notes/[id]" options={{ title: "Item" }} />
      <Stack.Screen name="notes/new" options={{ title: "New item", presentation: "modal" }} />
      <Stack.Screen
        name="notes/[id]/edit"
        options={{ title: "Edit item", presentation: "modal" }}
      />
      <Stack.Screen name="notifications/index" options={{ title: "Notifications" }} />
      <Stack.Screen name="notifications/preferences" options={{ title: "Notification preferences" }} />
      <Stack.Screen name="dev/states" options={{ title: "State gallery" }} />
      <Stack.Screen name="+not-found" options={{ title: "Not found" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <NotesDataProvider>
            <Navigation />
          </NotesDataProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
