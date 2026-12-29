import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useMapSettingsStore } from '@/stores/map-settings';
import { useMyPostsStore } from '@/stores/my-posts';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const hydratePosts = useMyPostsStore((state) => state.hydrate);
  const postsHydrated = useMyPostsStore((state) => state.hydrated);
  const hydrateSettings = useMapSettingsStore((state) => state.hydrate);
  const settingsHydrated = useMapSettingsStore((state) => state.hydrated);
  const hydrated = postsHydrated && settingsHydrated;

  useEffect(() => {
    void hydratePosts();
    void hydrateSettings();
  }, [hydratePosts, hydrateSettings]);

  useEffect(() => {
    if (hydrated) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [hydrated]);

  if (!hydrated) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="create/lost" />
            <Stack.Screen name="create/found" />
            <Stack.Screen name="post/[id]" />
            <Stack.Screen name="post/edit/[id]" />
            <Stack.Screen name="author/[id]" />
            <Stack.Screen name="auth/[mode]" />
            <Stack.Screen name="settings" />
          </Stack>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
