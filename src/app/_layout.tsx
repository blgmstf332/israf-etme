import { KarsilamaEkrani } from '@/components/karsilama-ekrani';
import { UygulamaProvider } from '@/context/uygulama-context';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  // Native açılış ekranını kapat; ardından kendi karşılama ekranımız görünür.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <UygulamaProvider>
        <Stack screenOptions={{ headerShown: false }} />
        <KarsilamaEkrani />
      </UygulamaProvider>
    </ThemeProvider>
  );
}
