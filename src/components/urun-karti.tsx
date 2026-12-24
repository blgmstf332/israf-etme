// Stok listesindeki ürün kartı. Durum rengi soldaki şeritte ve gün bloğunda görünür.
import { StyleSheet, Text, View } from 'react-native';

import { Basilabilir, IkonButon } from '@/tasarim/bilesenler';
import { Ikon, KATEGORI_IKONLARI } from '@/tasarim/ikon';
import { bosluk, golge, kose, renk, tazelikRenkleri, tazelikTuru } from '@/tasarim/tema';
import { kalanGun, miktariGoster, tarihiGoster, type Urun } from '@/utils/urun-veri-modeli';

type Props = {
  urun: Urun;
  onDetay: () => void;
  onTuketildi: () => void;
  onIsraf: () => void;
  onDuzenle: () => void;
  onSil: () => void;
};

export function GunBlogu({ gun, kompakt }: { gun: number | null; kompakt?: boolean }) {
  const tur = tazelikTuru(gun);
  const r = tazelikRenkleri[tur];
  let sayi = '–';
  let alt = 'tarih yok';
  if (gun !== null) {
    if (gun < 0) {
      sayi = String(Math.abs(gun));
      alt = 'gün geçti';
    } else if (gun === 0) {
      sayi = '0';
      alt = 'bugün';
    } else {
      sayi = String(gun);
      alt = 'gün kaldı';
    }
  }
  return (
    <View style={[styles.gunBlok, kompakt && styles.gunBlokKompakt, { backgroundColor: r.zemin }]}>
      <Text style={[styles.gunSayi, kompakt && styles.gunSayiKompakt, { color: r.metin }]}>{sayi}</Text>
      <Text style={[styles.gunAlt, { color: r.metin }]}>{alt}</Text>
    </View>
  );
}

export function KategoriKutusu({ kategori, boyut = 46 }: { kategori: Urun['kategori']; boyut?: number }) {
  return (
    <View style={[styles.kategori, { width: boyut, height: boyut, borderRadius: boyut * 0.32 }]}>
      <Ikon ad={KATEGORI_IKONLARI[kategori]} boyut={Math.round(boyut * 0.5)} renk={renk.orman} />
    </View>
  );
}

export function UrunKarti({ urun, onDetay, onTuketildi, onIsraf, onDuzenle, onSil }: Props) {
  const gun = kalanGun(urun.sonTarih);
  const tur = tazelikTuru(gun);
  const r = tazelikRenkleri[tur];

  return (
    <View style={styles.kart}>
      <View style={[styles.serit, { backgroundColor: r.ana }]} />
      <Basilabilir
        onPress={onDetay}
        olcek={0.985}
        style={styles.ust}
        accessibilityLabel={`${urun.ad}, ${miktariGoster(urun.miktar)} ${urun.birim}, son tüketim ${tarihiGoster(urun.sonTarih)}. Detayları aç`}>
        <KategoriKutusu kategori={urun.kategori} />
        <View style={styles.bilgi}>
          <Text style={styles.ad} numberOfLines={2}>
            {urun.ad}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {miktariGoster(urun.miktar)} {urun.birim} · {urun.kategori}
          </Text>
          <View style={styles.tarihSatiri}>
            <Ikon ad="takvim" boyut={13} renk={renk.metinSoluk} />
            <Text style={styles.tarih}>{tarihiGoster(urun.sonTarih)}</Text>
          </View>
        </View>
        <GunBlogu gun={gun} />
      </Basilabilir>

      <View style={styles.eylemler}>
        <Basilabilir
          onPress={onTuketildi}
          style={[styles.eylem, styles.tuketildi]}
          accessibilityLabel={`${urun.ad} tüketildi olarak işaretle`}>
          <Ikon ad="onay" boyut={18} renk={renk.metinTers} />
          <Text style={styles.tuketildiYazi}>Tüketildi</Text>
        </Basilabilir>
        <Basilabilir
          onPress={onIsraf}
          style={[styles.eylem, styles.israf]}
          accessibilityLabel={`${urun.ad} israf edildi olarak işaretle`}>
          <Ikon ad="geriDonusum" boyut={18} renk={renk.kirmiziKoyu} />
          <Text style={styles.israfYazi}>İsraf</Text>
        </Basilabilir>
        <IkonButon ikon="duzenle" etiket={`${urun.ad} düzenle`} onPress={onDuzenle} zemin={renk.yuzeyIkincil} boyut={46} />
        <IkonButon
          ikon="sil"
          etiket={`${urun.ad} sil`}
          onPress={onSil}
          zemin={renk.yuzeyIkincil}
          ikonRengi={renk.kirmiziKoyu}
          boyut={46}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: renk.beyaz,
    borderRadius: kose.lg,
    overflow: 'hidden',
    ...golge.yumusak,
  },
  serit: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  ust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.sm,
    paddingLeft: bosluk.md + 2,
    paddingRight: bosluk.sm,
    paddingTop: bosluk.md,
    paddingBottom: bosluk.sm,
  },
  kategori: { backgroundColor: renk.nane, alignItems: 'center', justifyContent: 'center' },
  bilgi: { flex: 1, gap: 3 },
  ad: { fontSize: 17, fontWeight: '700', color: renk.metin, letterSpacing: -0.2 },
  meta: { fontSize: 13, color: renk.metinIkincil },
  tarihSatiri: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  tarih: { fontSize: 12, color: renk.metinSoluk, fontVariant: ['tabular-nums'] },
  gunBlok: {
    minWidth: 64,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: kose.md,
    alignItems: 'center',
  },
  gunBlokKompakt: { minWidth: 54, paddingVertical: 6 },
  gunSayi: { fontSize: 24, lineHeight: 26, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  gunSayiKompakt: { fontSize: 20, lineHeight: 22 },
  gunAlt: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  eylemler: {
    flexDirection: 'row',
    gap: bosluk.xs,
    paddingLeft: bosluk.md + 2,
    paddingRight: bosluk.sm,
    paddingBottom: bosluk.sm,
  },
  eylem: {
    flex: 1,
    minHeight: 46,
    borderRadius: kose.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tuketildi: { backgroundColor: renk.orman },
  tuketildiYazi: { color: renk.metinTers, fontWeight: '700', fontSize: 14 },
  israf: { backgroundColor: renk.kirmiziZemin },
  israfYazi: { color: renk.kirmiziKoyu, fontWeight: '700', fontSize: 14 },
});
