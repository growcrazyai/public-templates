import AsyncStorage from "@react-native-async-storage/async-storage";
import * as NavigationBar from "expo-navigation-bar";
import { AccessibilityInfo, type ColorSchemeName, Platform, useColorScheme } from "react-native";
import {
  createContext,
  createElement,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { darkTokens, lightTokens, type ThemeTokens } from "./tokens";

export type ThemePreference = "system" | "light" | "dark";
const THEME_KEY = "pocketdesk.theme.v1";

type ThemeContextValue = {
  preference: ThemePreference;
  scheme: "light" | "dark";
  tokens: ThemeTokens;
  reduceMotion: boolean;
  setPreference: (preference: ThemePreference) => void;
};

const defaultValue: ThemeContextValue = {
  preference: "system",
  scheme: "light",
  tokens: lightTokens,
  reduceMotion: false,
  setPreference: () => undefined,
};

const ThemeContext = createContext(defaultValue);

function resolveScheme(preference: ThemePreference, system: ColorSchemeName): "light" | "dark" {
  return preference === "system" ? (system === "dark" ? "dark" : "light") : preference;
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(THEME_KEY).then((saved) => {
      if (saved === "system" || saved === "light" || saved === "dark") setPreferenceState(saved);
    });
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => subscription.remove();
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    void AsyncStorage.setItem(THEME_KEY, next);
  }, []);

  const scheme = resolveScheme(preference, system);
  useEffect(() => {
    if (Platform.OS === "android") {
      NavigationBar.setStyle(scheme === "dark" ? "light" : "dark");
    }
  }, [scheme]);

  const value = useMemo(
    () => ({
      preference,
      scheme,
      tokens: scheme === "dark" ? darkTokens : lightTokens,
      reduceMotion,
      setPreference,
    }),
    [preference, reduceMotion, scheme, setPreference],
  );

  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme() {
  return useContext(ThemeContext);
}
