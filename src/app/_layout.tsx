import { KarsilamaEkrani } from '@/components/karsilama-ekrani';
import { ProfilSecimEkrani } from '@/components/profil-secim-ekrani';
import { ProfilProvider, useProfil } from '@/context/profil-context';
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
      <ProfilProvider>
        <AktifProfilVerisi />
        <ProfilSecimEkrani />
      </ProfilProvider>
      <KarsilamaEkrani />
    </ThemeProvider>
  );
}

// Her profilin verisi kendi anahtarından okunur. Profil değişince
// sağlayıcı yeniden oluşturulur ve ekranlar yeni veriyle açılır.
function AktifProfilVerisi() {
  const { aktifProfil } = useProfil();

  return (
    <UygulamaProvider key={aktifProfil.id} veriAnahtari={aktifProfil.veriAnahtari}>
      <Stack screenOptions={{ headerShown: false }} />
    </UygulamaProvider>
  );
}
