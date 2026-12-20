import { KarsilamaEkrani } from '@/components/karsilama-ekrani';
import { UygulamaProvider } from '@/context/uygulama-context';
import { renk } from '@/tasarim/tema';
import { DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

void SplashScreen.preventAutoHideAsync();

// Uygulama tek, açık renkli tasarım dili kullanır; gezinme renkleri tasarım sisteminden gelir.
const tema: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: renk.orman,
    background: renk.krem,
    card: renk.beyaz,
    text: renk.metin,
    border: renk.cizgi,
    notification: renk.kirmizi,
  },
};

export default function RootLayout() {
  // Native açılış ekranını kapat; ardından kendi karşılama ekranımız görünür.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={tema}>
      <UygulamaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: renk.krem },
          }}>
          <Stack.Screen
            name="urun-ekle"
            options={{ presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: true }}
          />
        </Stack>
        <KarsilamaEkrani />
      </UygulamaProvider>
    </ThemeProvider>
  );
}
