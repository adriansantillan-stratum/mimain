import { Cinzel_400Regular, Cinzel_700Bold, useFonts } from '@expo-google-fonts/cinzel';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { IntroSplash } from '@/components/IntroSplash';
import { Colors, Fonts } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Colors.bg,
    card: Colors.bg,
    text: Colors.goldLight,
    primary: Colors.gold,
    border: Colors.panelBorder,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Cinzel_400Regular, Cinzel_700Bold });
  const [introDone, setIntroDone] = useState(false);
  const ready = fontsLoaded || !!fontError;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: Colors.bg },
            headerTintColor: Colors.gold,
            headerTitleStyle: { fontFamily: Fonts.display, color: Colors.goldLight },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: Colors.bg },
            animation: 'fade',
          }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="home" options={{ headerShown: false }} />
          <Stack.Screen name="history" options={{ title: 'Historial' }} />
          <Stack.Screen name="stress" options={{ title: 'Nivel de estrés' }} />
          <Stack.Screen name="pet" options={{ title: 'Mimo' }} />
        </Stack>
        {!introDone ? <IntroSplash onDone={() => setIntroDone(true)} /> : null}
      </ThemeProvider>
    </QueryClientProvider>
  );
}
