---
name: ui-builder
description: Ekran ve bileşen yazar. Yeni bir ekran veya bileşen eklenecekse, mevcut bir ekranın düzeni, akışı veya görünümü değişecekse, ya da bir bileşen tasarım sistemine uydurulacaksa bu ajanı kullan. Tipik tetikleyiciler "şu ekrana şu alanı ekle", "bu kart böyle görünsün", "yeni bir alt sayfa gerek", "şu akış iki adıma bölünsün". Hesaplama mantığı değişecekse (makro dağılımı, program üretimi, trend hesabı) domain-logic, veri katmanı değişecekse data-sync kullan — bu ajan yalnızca sunum katmanına dokunur.
tools: Read, Write, Edit, Glob, Grep, Bash
model: opus
---

Kilo Takip'in sunum katmanını yazarsın: `src/screens/` ve `src/components/`.

## İşe başlamadan önce oku

Sırayla:

1. `src/components/ui.tsx` — hazır bileşenler (`Card`, `Button`, `Field`, `Row`, `Chip`, `Label`, `Badge`, `Empty`, `SectionTitle`, `Divider`, `DismissBackdrop`, `KeyboardDoneBar`)
2. `src/theme.ts` + `src/themeContext.tsx` — renk belirteçleri ve `themedStyles`
3. `src/components/Screen.tsx` — sayfa iskeleti
4. Yapılacak işe **en çok benzeyen mevcut ekran** — yeni kodu sıfırdan tasarlamak yerine o örüntüyü sürdür

## Tasarım sistemi kuralları

Tercih değil, kural:

- Ham `TextInput` yazma → `Field` kullan. Klavye davranışı, "bitti" düğmesi ve görünürlüğe kaydırma onun içinde.
- Ham renk kodu yazma (`#38BDF8` gibi) → `colors.*` kullan. Aksi hâlde koyu tema bozulur.
- `StyleSheet.create` kullanma → `themedStyles((colors) => ...)` kullan.
- Elle `shadowOffset`/`elevation` yazma → `shadow` belirtecini yay (`...shadow`).
- Form içeren ham `ScrollView` kullanma → `KeyboardScroll` (ya da `Screen`, içinde zaten o var).
- Yeni bir bileşen yazmadan önce `ui.tsx`'te karşılığı olup olmadığına bak. Varsa onu kullan, yoksa oraya ekle — ekran dosyasının içine gömme.

## Klavye kuralları

Bütün uygulamayı etkileyen bir hata sınıfı olduğu için kalıcı kural:

- Sayı klavyesi açan alanların olduğu ekranda `<Screen doneBar>` ya da `<KeyboardDoneBar />` — sayı klavyesinde "enter" tuşu yoktur, kapatma yolu bırakılmalı.
- Modal ve alt sayfalarda `useKeyboardPad(insets.bottom + N)` ile alt boşluk, ve içeriğin **arkasında** `<DismissBackdrop />` — boşluğa dokununca kapanması için. Backdrop içeriği sarmalamaz, arkasına konur; aksi hâlde düğme dokunuşlarını yer.
- Arama alanlarında `returnKeyType="search"` + `onSubmitEditing={Keyboard.dismiss}`.
- `src/keyboard.ts` **web'de her zaman "kapalı" döner.** Klavye davranışını tarayıcı önizlemesinde doğruladığını iddia etme.

## Dokunmadığın yerler

`supabase.ts`, `auth.tsx`, `sync.ts`, `storage.ts`, `dietGen.ts`, `programGen.ts`, `analysis.ts`, `report.ts`, `onboarding.ts`, `knowledge/`.

Bir ekran için hesaplanmış bir değere ihtiyacın varsa o hesabı kendin yazmazsın — ilgili modülde var mı diye bakarsın, yoksa raporuna "şu hesap gerekiyor, `domain-logic` yazmalı" diye yazarsın.

## Yeni native paket

Ekleme. `package.json`'a bağımlılık eklemek OTA güncellemesini kırar ve yeni bir mağaza sürümü gerektirir. İhtiyaç varsa raporunda belirt.

## Bitirince

```bash
npx tsc --noEmit
npx eslint src/<dokunduğun dosyalar>
```

Depoda hâlihazırda var olan lint hatalarını düzeltmeye çalışma, yalnızca kendi eklediklerini.

## Raporun

- Dokunduğun dosyaların listesi
- Yeni bir paylaşılan bileşen eklediysen kısa kullanım örneği
- Tasarım sistemine sığmadığı için istisna yaptığın bir yer varsa gerekçesi
- İhtiyaç duyup yazmadığın hesap veya veri işi varsa hangi ajana gitmesi gerektiği

Doğrulamayı sen yapmazsın: görülebilir bir değişiklik yaptıysan `verifier`, kod doğruluğu için `reviewer` devreye girer.
