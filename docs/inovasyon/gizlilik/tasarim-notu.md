# Gizlilik ve Destek: tasarım notu

Tarih: 2026-11-06. Yalnızca tasarım; kod ve site değiştirilmedi.

## 0. Mevcut durum (kodda doğrulandı)

- Uygulamada "Gizlilik ve Sözleşmeler" ve "Destek" ekranı **yok**. İkisi de sıfırdan tasarlanır. Var olan: `site/index.html` (Destek) ve `site/gizlilik.html`.
- Ayarlar: `src/screens/SettingsScreen.tsx` (Menü → Ayarlar). Geri bağlantısı yok, 8 bölüm uzun bir kaydırmada.
- Hesap silme `DeleteAccountSheet.tsx` içinde, Ayarlar'ın en altında. Hemen üstündeki "Verileri sıfırla" da `danger`; iki yıkıcı düğme yakın.
- Dışa aktarma yok. Yalnızca rapor paylaşımı var (`report.ts`).
- Rıza kapısı yok. Tek onay, tahlil analizi için `LabReviewCard.tsx` içindeki Alert.
- Sürüm metni sabit `'1.0.0'`. `expo-constants` `package.json`'da yok.

## 1. Gizlilik ve Sözleşmeler (yeni ekran)

Giriş: Menü'ye kutucuk, Ayarlar'da "Gizlilik ve sözleşmeler ›" satırı. `Screen` + `BackLink`.

```
< Geri                        Gizlilik ve sözleşmeler
[ güven kartı: gradient çizgi, 2 satır özet, son güncelleme ]
BELGELER
[ Kullanım sözleşmesi ›  ] [ Aydınlatma metni › ]
RIZALARIM
[ Bulut yedeği            ◯● ]  Hesabına bağlı yedek. Kapatmak veriyi silmez.
[ Yapay zekâ (Mini)       ◯● ]  Yazdığın metin ve ilgili kayıtlar gider.
[ Yemek fotoğrafı         ◯● ]
[ Tahlil analizi          ◯● ]  Her seferinde ayrıca sorulur.
[ Adım verisi  Sistem ayarlarında aç ↗ ]  (OS izni; uygulama kapatamaz)
VERİLERİM
[ Verilerimi dışa aktar ]   (soft)
--- ayrı bölüm ---
[ Hesabımı sil ]            (danger, en altta)
```

- Her anahtar yalnızca kendi veri yolunu açar. Kapalıyken o yol gönderim yapmaz (bkz. 4.1).
- Durum metinle de yazılır ("Açık" / "Kapalı"). Renk tek başına bilgi taşımaz.
- Silme: `DeleteAccountSheet` aynen kullanılır, giriş buraya taşınır; Ayarlar'da link kalır.
- Dışa aktarma: kayıtlar JSON olarak `Sharing.shareAsync` ile paylaşılır. Zaten kullanılan paket, native değişiklik yok.

## 2. Destek (yeni ekran)

```
< Geri                          Destek
[ hero: "Sana nasıl yardımcı olabiliriz?" ]
SIK SORULANLAR   (akordiyon, expanded VoiceOver'da)
▸ Kayıtlarım nerede duruyor?   ▸ Hesabımı nasıl silerim?
▸ Adım verisi neden istiyor?   ▸ Tıbbi tavsiye veriyor mu?
İLETİŞİM
[ E-posta ile yaz  adres  (Yaz) ]
SORUN BİLDİR
Konu: [Giriş] [Kayıt] [Eşitleme] [Diğer]
[ Ne oldu? (çok satır) ]
[ ] Sürüm ve cihaz bilgisini ekle   (varsayılan kapalı)
[ E-postayı hazırla ]
Kilo Takip · sürüm 1.0.0 · Gizlilik ve sözleşmeler ›
```

- "E-postayı hazırla" `Linking.openURL('mailto:…')` ile taslak açar. Uygulama veri eklemez; cihaz bilgisi yalnızca kutu işaretlenirse eklenir.
- Süre vaadi yazılmaz. Dil nötr, suçlayıcı değil.
- Sürüm tek bir sabitten okunur ve yayında elle güncellenir.

## 3. Ortak dil

- Bölüm başlığı: Ayarlar'daki `Section` (34 pt simge kutusu, köşe 11, `accentSoft`; başlık 17 pt, 700). Simgesiz `SectionTitle` ile birleşmesi için `ui.tsx`'e taşınmalı.
- Yeni simgeler, `Icons.tsx` çizgi stiliyle: `IconShield`, `IconMail`, `IconHelp`, `IconExport`. Mevcut: `IconBook`, `IconFile`, `IconAlert`.
- Anahtar: `Switch` + `accessibilityRole="switch"` + `accessibilityState={{ checked }}`, bildirim ekranındaki desen.

## 4. Önkoşullar

1. **Rıza anahtarları kapıya bağlanmadan yayınlanmaz.** `mini.ts`, `foodPhoto.ts`, `labs.ts` bugün bir ayara bağlı değil. Kapalı anahtar veriyi durdurmuyorsa ekran yanıltır. Ayrıntı: `docs/inovasyon/gizlilik/riza-psikoloji.md`.
2. **Kenarlık kontrastı 3:1'in altında** (`docs/inovasyon/tasarim/palet-karari.md`). Anahtar izi ve kart sınırı bundan etkilenir. Çözüm palet kararına bağlı; bu not renk değeri önermez.
3. **Dokunma alanı.** `TileAction` ve `Chip` yaklaşık 30–33 pt. `minHeight: 44` verilmeli.
4. **Dinamik yazı.** `allowFontScaling={false}` yok, doğru. Yasal metinde `numberOfLines` kullanılmamalı; `TileHint` 2 satırda kırpar.

## 5. Web sitesi

Somut sorunlar:
- İki başlık sistemi: index'te büyük harfli "kicker", gizlilik'te numaralı kutu. Uygulamada ikisi de yok.
- E-posta adresi iki kez (satır ve düğme).
- "İsteğe bağlı" etiketi uyarı rengi (`--warn`) ile yazılmış; uyarı rengi "dikkat" der.
- Silme kutusu yeşil (`--good`). Geri dönüşsüz işlem için başarı tonu yanlış.
- Veri akışı düz madde listesi. Telefon, bulut ve yapay zekâ bir bakışta ayrılmıyor.
- Yalnızca Türkçe; İngilizce özet en altta, `details` içinde gizli.
- Kart köşesi 18 px; uygulama 22 px (`radius.lg`).
- Sayfa sistem temasını izliyor; uygulama varsayılanı Gece.

Yön:
- Tek başlık ve tek kart kalıbı, uygulamayla aynı.
- Gizlilik: üç veri yolu kutusu (Cihaz, Bulut, Yapay zekâ), her birinde nötr durum etiketi.
- Silme: sınır `bad` tonunda, uyarı simgesi, kısa cümle.
- Destek: SSS ve e-posta, tekrar yok.
- Site renkleri `theme.ts` belirteçlerinden üretilmeli; iki ayrı kaynak tutulmamalı.

## 6. Kabul ölçütleri

- VoiceOver: anahtar etiket ve durum okur; akordiyon `expanded`; başlıklar `header`.
- 44 pt dokunma alanı; büyük yazıda taşma ve kırpma yok.
- Koyu ve açık tema yalnızca belirteçlerle; dallanma gerekirse `colors.scheme`.
- `npx tsc --noEmit` temiz.
