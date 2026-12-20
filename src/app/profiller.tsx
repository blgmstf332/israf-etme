// Profiller ve dolaplar: ekle, değiştir, yeniden adlandır, sil.
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProfilRozeti } from '@/components/profil-rozeti';
import { useProfil } from '@/context/profil-context';
import { useUygulama } from '@/context/uygulama-context';
import {
  DOLAP_ADI_SINIRI,
  DOLAP_TURLERI,
  PROFIL_ADI_SINIRI,
  PROFIL_RENKLERI,
  dolapIkonu,
  urununDolapId,
  type DolapTuru,
} from '@/utils/profil-modeli';

type Duzenleme =
  | { tip: 'profil'; id: string; ad: string; renk: string }
  | { tip: 'dolap'; id: string; ad: string; tur: DolapTuru }
  | null;

export default function ProfillerSayfasi() {
  const router = useRouter();
  const {
    aktifProfil,
    profiller,
    dolaplar,
    varsayilanDolapId,
    profilSec,
    profilEkle,
    profilGuncelle,
    profilSil,
    dolapEkle,
    dolapGuncelle,
    dolapSil,
  } = useProfil();
  const { veriler } = useUygulama();

  const [yeniProfilAdi, setYeniProfilAdi] = useState('');
  const [yeniDolapAdi, setYeniDolapAdi] = useState('');
  const [yeniDolapTuru, setYeniDolapTuru] = useState<DolapTuru>('buzdolabi');
  const [duzenleme, setDuzenleme] = useState<Duzenleme>(null);
  const [mesgul, setMesgul] = useState(false);

  // Ad aynı listede tekrar etmesin.
  const adKullanilmis = (ad: string, liste: { id: string; ad: string }[], haric?: string) =>
    liste.some(
      (x) => x.id !== haric &&
        x.ad.toLocaleLowerCase('tr-TR') === ad.toLocaleLowerCase('tr-TR')
    );

  const dolaptakiUrunSayisi = (dolapId: string) =>
    veriler.urunler.filter(
      (u) => urununDolapId(u, dolaplar, varsayilanDolapId) === dolapId
    ).length;

  const profiliEkle = async () => {
    const ad = yeniProfilAdi.trim();
    if (!ad) return;
    if (adKullanilmis(ad, profiller)) {
      Alert.alert('Bu ad kullanılıyor', 'Profil için farklı bir ad seç.');
      return;
    }
    setMesgul(true);
    try {
      const profil = await profilEkle(ad);
      setYeniProfilAdi('');
      Alert.alert(
        'Profil oluşturuldu',
        `${profil.ad} profiline şimdi geçmek ister misin?`,
        [
          { text: 'Sonra', style: 'cancel' },
          { text: 'Geç', onPress: () => { void profilSec(profil.id); } },
        ]
      );
    } finally {
      setMesgul(false);
    }
  };

  const profileGec = (profilId: string) => {
    if (profilId === aktifProfil.id) return;
    void profilSec(profilId);
  };

  const profiliSil = (profilId: string, ad: string) => {
    Alert.alert(
      'Profili sil',
      `${ad} profilinin stok, geçmiş ve alışveriş listesi kalıcı olarak silinecek. ` +
        'İstersen önce bu profile geçip yedek al.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => { void profilSil(profilId); },
        },
      ]
    );
  };

  const dolabiEkle = () => {
    const ad = yeniDolapAdi.trim();
    if (!ad) return;
    if (adKullanilmis(ad, dolaplar)) {
      Alert.alert('Bu ad kullanılıyor', 'Dolap için farklı bir ad seç.');
      return;
    }
    dolapEkle(ad, yeniDolapTuru);
    setYeniDolapAdi('');
  };

  const dolabiSil = (dolapId: string, ad: string) => {
    const sayi = dolaptakiUrunSayisi(dolapId);
    const hedef = dolaplar.find((d) => d.id !== dolapId);
    const mesaj =
      sayi > 0
        ? `${ad} içindeki ${sayi} ürün "${hedef?.ad ?? 'varsayılan dolap'}" dolabına geçecek.`
        : `${ad} dolabı silinecek.`;
    Alert.alert('Dolabı sil', mesaj, [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => dolapSil(dolapId) },
    ]);
  };

  const duzenlemeyiKaydet = () => {
    if (duzenleme === null) return;
    const ad = duzenleme.ad.trim();
    if (!ad) return;
    if (duzenleme.tip === 'profil') {
      if (adKullanilmis(ad, profiller, duzenleme.id)) {
        Alert.alert('Bu ad kullanılıyor', 'Profil için farklı bir ad seç.');
        return;
      }
      profilGuncelle(duzenleme.id, ad, duzenleme.renk);
    } else {
      if (adKullanilmis(ad, dolaplar, duzenleme.id)) {
        Alert.alert('Bu ad kullanılıyor', 'Dolap için farklı bir ad seç.');
        return;
      }
      dolapGuncelle(duzenleme.id, ad, duzenleme.tur);
    }
    setDuzenleme(null);
  };

  return (
    <SafeAreaView style={stiller.safe} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={stiller.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={stiller.icerik} keyboardShouldPersistTaps="handled">
          <View style={stiller.ustSatir}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={stiller.geri}
              accessibilityRole="button"
              accessibilityLabel="Geri"
            >
              <Text style={stiller.geriYazi}>‹</Text>
            </TouchableOpacity>
            <Text style={stiller.baslik} accessibilityRole="header">
              Profiller ve Dolaplar
            </Text>
          </View>
          <Text style={stiller.aciklama}>
            Her profilin kendi dolapları, stoğu, geçmişi ve alışveriş listesi vardır.
            Tüm bilgiler yalnızca bu telefonda saklanır.
          </Text>

          {/* PROFİLLER */}
          <Text style={stiller.bolum}>Profiller</Text>
          {profiller.map((profil) => {
            const aktif = profil.id === aktifProfil.id;
            const duzenleniyor = duzenleme?.tip === 'profil' && duzenleme.id === profil.id;
            return (
              <View key={profil.id} style={[stiller.kart, aktif && stiller.kartAktif]}>
                {duzenleniyor && duzenleme?.tip === 'profil' ? (
                  <View>
                    <TextInput
                      style={stiller.input}
                      value={duzenleme.ad}
                      maxLength={PROFIL_ADI_SINIRI}
                      onChangeText={(ad) => setDuzenleme({ ...duzenleme, ad })}
                      accessibilityLabel="Profil adı"
                      autoFocus
                    />
                    <View style={stiller.renkler}>
                      {PROFIL_RENKLERI.map((renk) => (
                        <Pressable
                          key={renk}
                          onPress={() => setDuzenleme({ ...duzenleme, renk })}
                          style={[
                            stiller.renk,
                            { backgroundColor: renk },
                            duzenleme.renk === renk && stiller.renkSecili,
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Profil rengi"
                          accessibilityState={{ selected: duzenleme.renk === renk }}
                        />
                      ))}
                    </View>
                    <View style={stiller.butonlar}>
                      <KucukButon etiket="Vazgeç" onPress={() => setDuzenleme(null)} />
                      <KucukButon etiket="Kaydet" ana onPress={duzenlemeyiKaydet} />
                    </View>
                  </View>
                ) : (
                  <View style={stiller.satir}>
                    <Pressable
                      style={stiller.satirSol}
                      onPress={() => profileGec(profil.id)}
                      accessibilityRole="button"
                      accessibilityLabel={aktif ? `${profil.ad}, aktif profil` : `${profil.ad} profiline geç`}
                    >
                      <ProfilRozeti profil={profil} boyut={40} />
                      <View style={stiller.flex}>
                        <Text style={stiller.ad}>{profil.ad}</Text>
                        <Text style={stiller.alt}>{aktif ? 'Aktif profil' : 'Geçmek için dokun'}</Text>
                      </View>
                    </Pressable>
                    <KucukButon
                      etiket="Düzenle"
                      onPress={() => setDuzenleme({ tip: 'profil', id: profil.id, ad: profil.ad, renk: profil.renk })}
                    />
                    {!aktif && (
                      <KucukButon etiket="Sil" tehlike onPress={() => profiliSil(profil.id, profil.ad)} />
                    )}
                  </View>
                )}
              </View>
            );
          })}
          <View style={stiller.ekleSatiri}>
            <TextInput
              style={[stiller.input, stiller.flex]}
              placeholder="Yeni profil adı (ör. Ayşe)"
              value={yeniProfilAdi}
              maxLength={PROFIL_ADI_SINIRI}
              onChangeText={setYeniProfilAdi}
              onSubmitEditing={() => { void profiliEkle(); }}
              accessibilityLabel="Yeni profil adı"
            />
            <KucukButon
              etiket="Ekle"
              ana
              devreDisi={mesgul || yeniProfilAdi.trim() === ''}
              onPress={() => { void profiliEkle(); }}
            />
          </View>

          {/* DOLAPLAR */}
          <Text style={stiller.bolum}>{aktifProfil.ad} için dolaplar</Text>
          {dolaplar.map((dolap) => {
            const duzenleniyor = duzenleme?.tip === 'dolap' && duzenleme.id === dolap.id;
            const sayi = dolaptakiUrunSayisi(dolap.id);
            return (
              <View key={dolap.id} style={stiller.kart}>
                {duzenleniyor && duzenleme?.tip === 'dolap' ? (
                  <View>
                    <TextInput
                      style={stiller.input}
                      value={duzenleme.ad}
                      maxLength={DOLAP_ADI_SINIRI}
                      onChangeText={(ad) => setDuzenleme({ ...duzenleme, ad })}
                      accessibilityLabel="Dolap adı"
                      autoFocus
                    />
                    <TurSecici secili={duzenleme.tur} onSec={(tur) => setDuzenleme({ ...duzenleme, tur })} />
                    <View style={stiller.butonlar}>
                      <KucukButon etiket="Vazgeç" onPress={() => setDuzenleme(null)} />
                      <KucukButon etiket="Kaydet" ana onPress={duzenlemeyiKaydet} />
                    </View>
                  </View>
                ) : (
                  <View style={stiller.satir}>
                    <Text style={stiller.dolapIkon}>{dolapIkonu(dolap.tur)}</Text>
                    <View style={stiller.flex}>
                      <Text style={stiller.ad}>{dolap.ad}</Text>
                      <Text style={stiller.alt}>
                        {sayi} ürün{dolap.id === varsayilanDolapId ? ' · Varsayılan' : ''}
                      </Text>
                    </View>
                    <KucukButon
                      etiket="Düzenle"
                      onPress={() => setDuzenleme({ tip: 'dolap', id: dolap.id, ad: dolap.ad, tur: dolap.tur })}
                    />
                    {dolaplar.length > 1 && (
                      <KucukButon etiket="Sil" tehlike onPress={() => dolabiSil(dolap.id, dolap.ad)} />
                    )}
                  </View>
                )}
              </View>
            );
          })}
          <View style={stiller.kart}>
            <TextInput
              style={stiller.input}
              placeholder="Yeni dolap adı (ör. Dondurucu)"
              value={yeniDolapAdi}
              maxLength={DOLAP_ADI_SINIRI}
              onChangeText={setYeniDolapAdi}
              accessibilityLabel="Yeni dolap adı"
            />
            <TurSecici secili={yeniDolapTuru} onSec={setYeniDolapTuru} />
            <View style={stiller.butonlar}>
              <KucukButon
                etiket="Dolap Ekle"
                ana
                devreDisi={yeniDolapAdi.trim() === ''}
                onPress={dolabiEkle}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function TurSecici({ secili, onSec }: { secili: DolapTuru; onSec: (t: DolapTuru) => void }) {
  return (
    <View style={stiller.turlar}>
      {DOLAP_TURLERI.map((t) => {
        const aktif = t.value === secili;
        return (
          <Pressable
            key={t.value}
            onPress={() => onSec(t.value)}
            style={[stiller.tur, aktif && stiller.turAktif]}
            accessibilityRole="button"
            accessibilityState={{ selected: aktif }}
          >
            <Text style={[stiller.turYazi, aktif && stiller.turYaziAktif]}>
              {t.ikon} {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function KucukButon({
  etiket,
  onPress,
  ana,
  tehlike,
  devreDisi,
}: {
  etiket: string;
  onPress: () => void;
  ana?: boolean;
  tehlike?: boolean;
  devreDisi?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={devreDisi}
      style={({ pressed }) => [
        stiller.kucukButon,
        ana && stiller.kucukButonAna,
        tehlike && stiller.kucukButonTehlike,
        devreDisi && stiller.devreDisi,
        pressed && stiller.basili,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!devreDisi }}
    >
      <Text
        style={[
          stiller.kucukButonYazi,
          ana && stiller.kucukButonYaziAna,
          tehlike && stiller.kucukButonYaziTehlike,
        ]}
      >
        {etiket}
      </Text>
    </Pressable>
  );
}

const stiller = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F6F0' },
  flex: { flex: 1 },
  icerik: { padding: 20, paddingBottom: 48 },
  ustSatir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  geri: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  geriYazi: { fontSize: 32, color: '#173F32', marginTop: -4 },
  baslik: { fontSize: 24, fontWeight: '800', color: '#173F32' },
  aciklama: { fontSize: 14, color: '#5E6B63', marginTop: 6, lineHeight: 20 },
  bolum: { fontSize: 17, fontWeight: '800', color: '#202A24', marginTop: 24, marginBottom: 10 },
  kart: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, marginBottom: 10 },
  kartAktif: { borderWidth: 1.5, borderColor: '#77A96B' },
  satir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  satirSol: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  ad: { fontSize: 16, fontWeight: '700', color: '#202A24' },
  alt: { fontSize: 13, color: '#5E6B63', marginTop: 2 },
  dolapIkon: { fontSize: 26, width: 40, textAlign: 'center' },
  input: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D5E2D7',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#202A24',
  },
  ekleSatiri: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  butonlar: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  renkler: { flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' },
  renk: { width: 36, height: 36, borderRadius: 18 },
  renkSecili: { borderWidth: 3, borderColor: '#202A24' },
  turlar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tur: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#E5F0E6' },
  turAktif: { backgroundColor: '#173F32' },
  turYazi: { fontSize: 14, fontWeight: '600', color: '#173F32' },
  turYaziAktif: { color: '#FFFFFF' },
  kucukButon: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E5F0E6',
  },
  kucukButonAna: { backgroundColor: '#173F32' },
  kucukButonTehlike: { backgroundColor: '#FBE9E7' },
  kucukButonYazi: { fontSize: 14, fontWeight: '700', color: '#173F32' },
  kucukButonYaziAna: { color: '#FFFFFF' },
  kucukButonYaziTehlike: { color: '#B42318' },
  devreDisi: { opacity: 0.45 },
  basili: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
