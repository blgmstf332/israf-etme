// Hesabım: ad ve renk, PIN, dolaplar, çıkış ve hesap silme.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { DolapFormu } from '@/components/dolap-formu';
import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import { ozetMetni, useDolapOzetleri } from '@/hooks/use-dolap-ozetleri';
import {
  Basilabilir,
  BolumBasligi,
  Buton,
  Ekran,
  GirdiAlani,
  IkonButon,
  SayfaBasligi,
} from '@/tasarim/bilesenler';
import { Ikon } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, yazi } from '@/tasarim/tema';
import { PROFIL_ADI_SINIRI, PROFIL_RENKLERI, dolapIkonAdi, selamlamaAdi, type Dolap } from '@/utils/profil-modeli';

export default function HesabimEkrani() {
  const router = useRouter();
  const {
    aktifProfil,
    profiller,
    dolaplar,
    varsayilanDolapId,
    profilGuncelle,
    pinDegistir,
    hesabiSil,
    cikisYap,
    dolapSil,
  } = useProfil();
  const { ozetler } = useDolapOzetleri();

  const [ad, setAd] = useState(aktifProfil.ad);
  const [renkSecimi, setRenkSecimi] = useState(aktifProfil.renk);
  const [pinFormu, setPinFormu] = useState(false);
  const [mevcutPin, setMevcutPin] = useState('');
  const [yeniPin, setYeniPin] = useState('');
  const [yeniPinTekrar, setYeniPinTekrar] = useState('');
  const [pinHatasi, setPinHatasi] = useState<string | undefined>();
  const [duzenlenenDolap, setDuzenlenenDolap] = useState<Dolap | null>(null);
  const [dolapFormu, setDolapFormu] = useState(false);

  const adDegisti = ad.trim() !== '' && (ad.trim() !== aktifProfil.ad || renkSecimi !== aktifProfil.renk);
  const adKullanilmis = profiller.some(
    (p) => p.id !== aktifProfil.id && p.ad.toLocaleLowerCase('tr-TR') === ad.trim().toLocaleLowerCase('tr-TR')
  );

  const pinFormunuKapat = () => {
    setPinFormu(false);
    setMevcutPin('');
    setYeniPin('');
    setYeniPinTekrar('');
    setPinHatasi(undefined);
  };

  const pinKaydet = async (kaldir: boolean) => {
    if (!kaldir && yeniPin !== yeniPinTekrar) {
      setPinHatasi('Yeni PIN\'ler aynı değil.');
      return;
    }
    const sonuc = await pinDegistir(mevcutPin, kaldir ? null : yeniPin);
    if (!sonuc.basarili) {
      setPinHatasi(
        sonuc.kilitBitis
          ? `${sonuc.hata} ${Math.ceil((sonuc.kilitBitis - Date.now()) / 1000)} saniye sonra tekrar dene.`
          : sonuc.hata
      );
      return;
    }
    pinFormunuKapat();
    Alert.alert(kaldir ? 'PIN kaldırıldı' : 'PIN kaydedildi', kaldir ? 'Hesabın artık PIN istemeden açılır.' : 'Bir sonraki girişte bu PIN sorulacak.');
  };

  const dolabiSil = (dolap: Dolap) => {
    const sayi = ozetler.get(dolap.id)?.urun ?? 0;
    const hedef = dolaplar.find((d) => d.id !== dolap.id && d.id === varsayilanDolapId) ?? dolaplar.find((d) => d.id !== dolap.id);
    Alert.alert(
      'Dolabı sil',
      sayi > 0
        ? `${dolap.ad} içindeki ${sayi} ürün "${hedef?.ad ?? 'diğer dolap'}" dolabına geçecek.`
        : `${dolap.ad} silinecek.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Sil', style: 'destructive', onPress: () => dolapSil(dolap.id) },
      ]
    );
  };

  const hesabiSilBas = () => {
    Alert.alert(
      'Hesabı sil',
      `${aktifProfil.ad} hesabının dolapları, stoğu, geçmişi ve alışveriş listesi kalıcı olarak silinecek. ` +
        'İstersen önce Ayarlar\'dan yedek al.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Hesabı sil',
          style: 'destructive',
          onPress: () => {
            void hesabiSil().then((sonuc) => {
              if (!sonuc.basarili) Alert.alert('Silinemedi', sonuc.hata);
            });
          },
        },
      ]
    );
  };

  return (
    <Ekran kenarlar={['top', 'left', 'right', 'bottom']}>
      <SayfaBasligi
        ustBaslik="Ayarlar"
        baslik="Hesabım"
        aciklama="Hesabın ve dolapların yalnızca bu telefonda saklanır."
        sag={<IkonButon ikon="kapat" etiket="Kapat" onPress={() => router.back()} />}
      />

      {/* Profil kartı */}
      <Animated.View entering={FadeIn.duration(240)} style={styles.kart}>
        <View style={styles.profilUst}>
          <ProfilRozeti profil={{ ad: ad || aktifProfil.ad, renk: renkSecimi }} boyut={56} />
          <View style={styles.esnek}>
            <Text style={styles.profilAd}>{aktifProfil.ad}</Text>
            <Text style={styles.alt}>{aktifProfil.pin ? 'PIN ile korunuyor' : 'PIN yok'}</Text>
          </View>
        </View>
        <GirdiAlani
          etiket="Adın"
          ikon="kisi"
          placeholder="Örn: Mustafa"
          autoCapitalize="words"
          value={ad}
          onChangeText={setAd}
          maxLength={PROFIL_ADI_SINIRI}
          hata={adKullanilmis ? 'Bu adla başka bir hesap var.' : undefined}
        />
        <Text style={styles.alt}>
          {selamlamaAdi(ad, dolaplar)
            ? 'Uygulama sana bu adla seslenir. Dolap adlarını aşağıdan değiştirebilirsin.'
            : 'Buraya dolabın değil, kendi adını yaz. Adını değiştirince kayıtların silinmez.'}
        </Text>
        <View style={styles.renkler} accessibilityRole="radiogroup" accessibilityLabel="Hesap rengi">
          {PROFIL_RENKLERI.map((r) => (
            <Basilabilir
              key={r}
              onPress={() => setRenkSecimi(r)}
              olcek={0.9}
              style={[styles.renk, { backgroundColor: r }, renkSecimi === r && styles.renkSecili]}
              accessibilityRole="radio"
              accessibilityState={{ selected: renkSecimi === r, checked: renkSecimi === r }}
              accessibilityLabel="Renk">
              {renkSecimi === r && <Ikon ad="onay" boyut={16} renk={renk.beyaz} />}
            </Basilabilir>
          ))}
        </View>
        {adDegisti && !adKullanilmis && (
          <Buton baslik="Değişiklikleri kaydet" ikon="onay" kucuk onPress={() => profilGuncelle(ad, renkSecimi)} />
        )}
      </Animated.View>

      {/* PIN */}
      <BolumBasligi baslik="Giriş PIN'i" />
      <Animated.View layout={LinearTransition.duration(200)} style={styles.kart}>
        {!pinFormu ? (
          <View style={styles.satir}>
            <View style={styles.satirIkon}>
              <Ikon ad="kilit" boyut={20} renk={renk.orman} />
            </View>
            <View style={styles.esnek}>
              <Text style={styles.satirBaslik}>{aktifProfil.pin ? 'PIN\'i değiştir' : 'PIN belirle'}</Text>
              <Text style={styles.alt}>Girişte 4-6 haneli PIN sorulur.</Text>
            </View>
            <Buton baslik={aktifProfil.pin ? 'Değiştir' : 'Belirle'} tur="ikincil" kucuk onPress={() => setPinFormu(true)} />
          </View>
        ) : (
          <View style={styles.form}>
            {aktifProfil.pin && (
              <GirdiAlani
                etiket="Mevcut PIN"
                ikon="kilit"
                value={mevcutPin}
                onChangeText={(t) => setMevcutPin(t.replace(/\D/g, ''))}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={6}
              />
            )}
            <GirdiAlani
              etiket="Yeni PIN"
              ikon="kilit"
              value={yeniPin}
              onChangeText={(t) => setYeniPin(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
            />
            <GirdiAlani
              etiket="Yeni PIN tekrar"
              ikon="kilit"
              value={yeniPinTekrar}
              onChangeText={(t) => setYeniPinTekrar(t.replace(/\D/g, ''))}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={6}
              hata={pinHatasi}
            />
            <View style={styles.butonlar}>
              <Buton baslik="Vazgeç" tur="hayalet" kucuk onPress={pinFormunuKapat} style={styles.esnek} />
              <Buton baslik="Kaydet" ikon="onay" kucuk onPress={() => { void pinKaydet(false); }} style={styles.esnek} />
            </View>
            {aktifProfil.pin && (
              <Buton baslik="PIN'i kaldır" tur="tehlike" kucuk onPress={() => { void pinKaydet(true); }} />
            )}
          </View>
        )}
      </Animated.View>

      {/* Dolaplar */}
      <BolumBasligi
        baslik="Dolaplarım"
        sayi={dolaplar.length}
        eylem={!dolapFormu ? { etiket: 'Yeni dolap', onPress: () => setDolapFormu(true) } : undefined}
      />
      <Animated.View layout={LinearTransition.duration(200)} style={styles.kart}>
        {dolaplar.map((d) =>
          duzenlenenDolap?.id === d.id ? (
            <View key={d.id} style={styles.form}>
              <DolapFormu baslangic={d} onTamam={() => setDuzenlenenDolap(null)} onVazgec={() => setDuzenlenenDolap(null)} />
            </View>
          ) : (
            <View key={d.id} style={styles.satir}>
              <View style={styles.satirIkon}>
                <Ikon ad={dolapIkonAdi(d.tur)} boyut={20} renk={renk.orman} />
              </View>
              <View style={styles.esnek}>
                <Text style={styles.satirBaslik} numberOfLines={2}>{d.ad}</Text>
                <Text style={styles.alt}>
                  {ozetMetni(ozetler.get(d.id))}
                  {d.id === varsayilanDolapId ? ' · Varsayılan' : ''}
                </Text>
              </View>
              <IkonButon ikon="duzenle" etiket={`${d.ad} dolabını düzenle`} onPress={() => setDuzenlenenDolap(d)} boyut={40} zemin={renk.nane} />
              {dolaplar.length > 1 && (
                <IkonButon
                  ikon="sil"
                  etiket={`${d.ad} dolabını sil`}
                  onPress={() => dolabiSil(d)}
                  boyut={40}
                  zemin={renk.kirmiziZemin}
                  ikonRengi={renk.kirmiziKoyu}
                />
              )}
            </View>
          )
        )}
        {dolapFormu && (
          <View style={styles.form}>
            <DolapFormu onTamam={() => setDolapFormu(false)} onVazgec={() => setDolapFormu(false)} />
          </View>
        )}
      </Animated.View>

      {/* Oturum */}
      <BolumBasligi baslik="Oturum" />
      <View style={styles.kart}>
        <Buton baslik="Hesap değiştir / Çıkış yap" ikon="cikis" tur="ikincil" onPress={() => { void cikisYap(); }} />
        {profiller.length > 1 && (
          <Buton baslik="Hesabımı sil" ikon="sil" tur="tehlike" onPress={hesabiSilBas} />
        )}
      </View>
    </Ekran>
  );
}

const styles = StyleSheet.create({
  esnek: { flex: 1 },
  kart: {
    backgroundColor: renk.beyaz,
    borderRadius: kose.lg,
    padding: bosluk.md,
    gap: bosluk.sm,
    ...golge.yumusak,
  },
  profilUst: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm },
  profilAd: { ...yazi.baslik3, color: renk.metin },
  alt: { ...yazi.kucuk, color: renk.metinIkincil },
  renkler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.sm },
  renk: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  renkSecili: { borderWidth: 3, borderColor: renk.metin },
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.sm, minHeight: 52 },
  satirIkon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: renk.nane,
    alignItems: 'center',
    justifyContent: 'center',
  },
  satirBaslik: { ...yazi.govdeKalin, color: renk.metin },
  form: { gap: bosluk.sm },
  butonlar: { flexDirection: 'row', gap: bosluk.xs },
});
