import { KarsilamaEkrani } from '@/components/karsilama-ekrani';
import { ProfilProvider, useProfil } from '@/context/profil-context';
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
      <StatusBar style="dark" />
      <ProfilProvider>
        <AktifHesap />
      </ProfilProvider>
      <KarsilamaEkrani />
    </ThemeProvider>
  );
}

// Her hesabın verisi kendi anahtarından okunur. Hesap değişince sağlayıcı
// yeniden kurulur. Ekranlar oturum ve dolap seçimine göre korunur:
// giriş -> dolap seçimi -> uygulama.
function AktifHesap() {
  const { aktifProfil, oturumAcik, dolapSecildi } = useProfil();
  const uygulamaAcik = oturumAcik && dolapSecildi;

  return (
    <UygulamaProvider key={aktifProfil.id} veriAnahtari={aktifProfil.veriAnahtari}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: renk.krem },
        }}>
        <Stack.Protected guard={!oturumAcik}>
          <Stack.Screen name="giris" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={oturumAcik && !dolapSecildi}>
          <Stack.Screen name="dolaplarim" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={uygulamaAcik}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen
            name="urun-ekle"
            options={{ presentation: 'modal', animation: 'slide_from_bottom', gestureEnabled: true }}
          />
          <Stack.Screen name="urun/[id]" />
          <Stack.Screen name="istatistik" />
          <Stack.Screen name="israf-kocu" />
          <Stack.Screen name="hesabim" />
          <Stack.Screen name="fotograf-kaynaklari" />
        </Stack.Protected>
      </Stack>
    </UygulamaProvider>
  );
}
