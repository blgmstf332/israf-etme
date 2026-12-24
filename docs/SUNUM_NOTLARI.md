# İsrafEtme: Sunum ve Kod Rehberi

Bu belge, projeyi sunarken her değerlendirme kriterini **hangi dosyada nasıl karşıladığını** göstermek için hazırlandı.

## 1. Uygulama akışı (demo sırası)

1. **Karşılama** (`src/components/karsilama-ekrani.tsx`): 3 sn'lik animasyonlu açılış.
2. **Giriş** (`src/app/giris.tsx`): Hesabını seç (Instagram'daki gibi yatay avatarlar), PIN gir. "Yeni hesap" ile ad + 4-6 haneli PIN. Yanlış PIN'de form sallanır, 5 hatalı denemede 30 sn kilit. "Beni hatırla" açıksa uygulama bir sonraki açılışta doğrudan son dolapla açılır.
3. **Dolap seçimi** (`src/app/dolaplarim.tsx`): "Hangi dolaba bakalım?" Dolap kartları (ürün ve acil ürün sayısıyla), "Tüm dolaplar", "Yeni dolap" (ör. *Yatak odası dolabı*).
4. **Ana sayfa** (`src/components/ekranlar/ana-sayfa-icerik.tsx`): Selamlama, **dolap geçiş hapı** (dokununca alttan dolap listesi açılır: `src/components/dolap-gecisi.tsx`), dolap tazeliği, acil ürünler, İsraf Koçu kartı, bildirimler.
5. **Stok** (`src/components/ekranlar/stok-icerik.tsx`): Arama, kategori ve acil filtreleri, Tüketildi / İsraf / Düzenle / Sil, **Dolabı boşalt**.
6. **Ürün ekle / düzenle** (`src/app/urun-ekle.tsx`): Barkod (Open Food Facts), tarih maskesi, hızlı tarih çipleri, dolap seçimi.
7. **Geçmiş** (`src/components/ekranlar/gecmis-icerik.tsx`): Filtreler, CSV paylaşımı, **kaydı tek tek silme** ve **listelenen/tüm geçmişi silme**.
8. **İstatistik**, **İsraf Koçu**, **Alışveriş listesi**, **Ayarlar** (yedekle/geri yükle) ve **Hesabım** (`src/app/hesabim.tsx`: ad, renk, PIN, dolaplar, çıkış, hesap silme).

## 2. Kriterler ve kanıtlar

| # | Kriter | Nerede? |
|---|---|---|
| 1 | Çalışma ve temel işlevler | Stok takibi, son tüketim tarihi, bildirim, barkod, alışveriş listesi, geçmiş, istatistik, yedekleme, giriş ve çoklu dolap |
| 2 | React Native temel bileşenleri | `View`, `Text`, `TextInput`, `Pressable`, `ScrollView`, **`FlatList`** (2 sütunlu dolap ızgarası, `dolaplarim.tsx`), `Modal` (dolap geçişi, miktar penceresi), `Switch` (Beni hatırla), `KeyboardAvoidingView`, `SafeAreaView`, `StyleSheet` |
| 3 | Ekranlar ve Navigation | Expo Router: `src/app/_layout.tsx` (Stack + **Stack.Protected** ile giriş koruması), `(tabs)/_layout.tsx` (alt sekmeler), dinamik rota `urun/[id].tsx`, modal rota `urun-ekle` |
| 4 | State ve Hooks | `useState`, `useEffect`, `useMemo`, `useCallback`, `useContext`; Context: `profil-context.tsx` (oturum, dolaplar), `uygulama-context.tsx` (veriler); özel hook'lar: `use-israfetme-controller.ts`, `use-aktif-dolap.ts`, `use-dolap-ozetleri.ts` |
| 5 | CRUD | Ürün (ekle/listele/düzenle/sil), geçmiş kaydı (sil/toplu sil), dolap (ekle/düzenle/sil), hesap (oluştur/düzenle/sil), alışveriş listesi |
| 6 | API / veri kaynağı | `src/services/barkod-servisi.ts`: Open Food Facts REST API (`fetch`, zaman aşımı, hata yönetimi); yerel veri kaynağı: `expo-sqlite/kv-store` |
| 7 | Login | `giris.tsx` + `profil-context.tsx`: hesap oluşturma, PIN ile giriş, beni hatırla, çıkış, hesap değiştirme, PIN değiştirme |
| 8 | UI/UX | Ortak tasarım sistemi `src/tasarim/` (renk, boşluk, tipografi, bileşenler), Reanimated animasyonları, erişilebilirlik etiketleri, boş durum ekranları |
| 9 | Kod kalitesi ve mimari | TypeScript strict, ESLint (`npm run lint`), birim testleri (`npm test`, 50 test), katmanlı yapı: `app/` (ekranlar) · `components/` · `context/` · `hooks/` · `services/` · `utils/` · `tasarim/` |

## 3. Giriş sistemi nasıl çalışıyor?

- Sunucu yoktur; hesaplar telefonda `israfetme_profiller_v1` anahtarında saklanır.
- PIN **düz metin saklanmaz**: rastgele tuz + 500 tur SHA-256 özeti tutulur (`src/utils/sifreleme.ts`).
- Her hesabın verisi ayrı anahtardadır: `israfetme_veriler_v2__<hesapId>`. İlk hesap eski kullanıcıların verisini taşımadan kullanır (veri kaybı yok).
- `Stack.Protected` ile korunan rotalar: oturum yoksa yalnızca `giris`, oturum var ama dolap seçilmediyse yalnızca `dolaplarim` açılabilir.

**Sınır:** Bu, telefon içi bir giriş kilididir. Telefona tam erişimi olan biri için kesin bir güvenlik sınırı değildir; bulut senkronizasyonu yoktur (bilinçli tercih: çevrimdışı ve veri gizliliği).

## 4. Hocanın sorabileceği sorular

- **Neden Firebase/Supabase değil?** Uygulama çevrimdışı çalışmalı ve gıda verisi telefondan çıkmamalı. Kimlik ve dolap kimlikleri ileride buluta taşınabilecek şekilde (benzersiz id) tasarlandı.
- **Dolaplar arası geçiş nasıl?** `profil-context.tsx` içindeki `dolapFiltresi` durumu; `use-aktif-dolap.ts` stok, geçmiş ve satın almaları bu dolaba göre süzer. Seçim hesapta saklanır (`sonDolapId`).
- **Eski veriler ne oldu?** `profilleriHazirla()` ilk açılışta eski kayıtların ham kopyasını alır, ilk hesabı mevcut anahtarlara bağlar. İşlem tekrar çalıştırılabilir (idempotent); testlerle doğrulandı.
- **Animasyonlar performansı etkiliyor mu?** Reanimated UI iş parçacığında çalışır; sistemde "animasyonları azalt" açıksa sayaç animasyonu atlanır.

## 5. Komutlar

```bash
npm install
npx expo start          # Expo Go ile QR kodu okut
npm run typecheck       # TypeScript kontrolü
npm run lint            # ESLint
npm test                # Birim testleri (ek paket gerekmez)
```
