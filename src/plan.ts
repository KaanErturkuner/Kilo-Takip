// Kaynak: Kaan_Antrenman_Programi.xlsx (25.10.2026). Uygulamadaki program, menü ve listeler buradan gelir.

import { getLang, hasKey, t } from './i18n';
// Tipler types.ts'de tanımlı; eski importlar kırılmasın diye buradan da veriliyor.
import type {
  CardioType,
  Exercise,
  Food,
  Targets,
  TrainingDay,
  UserPlan,
} from './types';

export type { CardioType, Exercise, Food, Targets, TrainingDay };

export const TARGETS: Targets = { kcal: 2000, protein: 170, carbs: 184, fat: 65, fiber: '30–38 g', satFat: '≤20 g', salt: '≤2.300 mg sodyum', water: '3–4 L' };

export const PROGRAM: TrainingDay[] = [
  {
    "day": "1. Push",
    "exercises": [
      {
        "name": "Bench Press (serbest)",
        "sets": "3 x 8–12",
        "rpe": "7 (hf 1–2), 7–8",
        "start": "bar + 10 kg (~30 kg)",
        "note": "1–2 ısınma seti; güvenlik pimi/spotter"
      },
      {
        "name": "Plaka Press (Machine Chest Press)",
        "sets": "2 x 10–12",
        "rpe": "7–8",
        "start": "25 kg",
        "note": ""
      },
      {
        "name": "Fly (Pec Deck)",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "20 kg",
        "note": "Dirsek hafif bükük, 1 sn sık"
      },
      {
        "name": "Shoulder Press",
        "sets": "2 x 10–12",
        "rpe": "7–8",
        "start": "15 kg",
        "note": ""
      },
      {
        "name": "Lateral Raise",
        "sets": "3 x 12–15",
        "rpe": "8",
        "start": "2,5–5 kg",
        "note": "Rope Pushdown ile süperset"
      },
      {
        "name": "Rope Pushdown",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "15 kg",
        "note": "Dirsekler sabit"
      },
      {
        "name": "Dumbbell Raise (Overhead Triceps Ext.)",
        "sets": "2 x 10–15",
        "rpe": "8",
        "start": "~7,5–10 kg (tek dambıl)",
        "note": "Oturarak, dirsekler öne bakar"
      }
    ],
    "cardio": "Detay: Kardiyo sayfası · eğimli yürüyüş"
  },
  {
    "day": "2. Pull",
    "exercises": [
      {
        "name": "Lat Pulldown",
        "sets": "3 x 10–12",
        "rpe": "7 (hf 1–2), 7–8",
        "start": "30 kg",
        "note": "Üst göğse çek"
      },
      {
        "name": "Plaka Row (Machine Row)",
        "sets": "3 x 10–12",
        "rpe": "7–8",
        "start": "20 kg",
        "note": "Göğüs pede yaslı, 1 sn duraklat"
      },
      {
        "name": "Stiff Arm Pulldown",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "2–3 pim",
        "note": "Kollar neredeyse düz, uyluklara çek"
      },
      {
        "name": "Cable Arka Omuz (Rear Delt Fly)",
        "sets": "3 x 12–15",
        "rpe": "8",
        "start": "En hafif pim",
        "note": "Gövde sallanmasın"
      },
      {
        "name": "Dumbbell Curl",
        "sets": "2 x 10–12",
        "rpe": "8",
        "start": "5–7,5 kg",
        "note": ""
      },
      {
        "name": "Hammer Curl",
        "sets": "2 x 10–15",
        "rpe": "8",
        "start": "5 kg",
        "note": ""
      },
      {
        "name": "Cable Curl",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "2–3 pim",
        "note": "Süre kısaysa Hammer ile süperset"
      }
    ],
    "cardio": "Detay: Kardiyo sayfası · eğimli yürüyüş"
  },
  {
    "day": "3. Leg",
    "exercises": [
      {
        "name": "Goblet Squat",
        "sets": "4 x 10–15",
        "rpe": "7 (hf 1–2), 7–8",
        "start": "5 kg → küçük adımlarla RPE 6–7",
        "note": "Ana bacak hareketi; bir seti yandan videoya çek"
      },
      {
        "name": "Leg Extension",
        "sets": "3 x 12–15",
        "rpe": "8",
        "start": "İlk seansta hafiften bul (RPE 6–7)",
        "note": "Üstte 1 sn sık"
      },
      {
        "name": "Leg Curl",
        "sets": "3 x 12–15",
        "rpe": "≤7",
        "start": "5 kg",
        "note": "Ağrı trafik ışığı; 2 hafta yeşil olmadan artırma"
      }
    ],
    "cardio": "Detay: Kardiyo sayfası · bisiklet/eliptik, hafif"
  },
  {
    "day": "4. Push+Pull",
    "exercises": [
      {
        "name": "Dumbbell Press",
        "sets": "3 x 8–12",
        "rpe": "7 (hf 1–2), 7–8",
        "start": "~10–12,5 kg/el ile dene",
        "note": "İlk seans kalibrasyon"
      },
      {
        "name": "Cable Fly",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "2–3 pim/taraf",
        "note": ""
      },
      {
        "name": "Lat Pulldown",
        "sets": "3 x 10–12",
        "rpe": "7–8",
        "start": "Pull günüyle aynı",
        "note": ""
      },
      {
        "name": "Plaka Row",
        "sets": "2 x 10–12",
        "rpe": "7–8",
        "start": "Pull günüyle aynı",
        "note": ""
      },
      {
        "name": "Triceps Pushdown",
        "sets": "2 x 12–15",
        "rpe": "8",
        "start": "Push günüyle aynı",
        "note": "Dumbbell Curl ile süperset (çift sonrası 60 sn)"
      },
      {
        "name": "Dumbbell Curl",
        "sets": "2 x 10–12",
        "rpe": "8",
        "start": "Pull günüyle aynı",
        "note": "Süperset"
      }
    ],
    "cardio": "Detay: Kardiyo sayfası · eğimli yürüyüş"
  }
];

export const CARDIO: CardioType[] = [
  {
    "type": "Eğimli yürüyüş (koşu bandı)",
    "steps": [
      {
        "part": "Isınma",
        "time": "0–3. dk",
        "setting": "4,5 km/s · %0–1 eğim",
        "note": ""
      },
      {
        "part": "Ana kısım",
        "time": "20–25 dk",
        "setting": "5,0–5,5 km/s · %4–6 eğim (başlangıç)",
        "note": "Tutunmadan yürü; kısa, doğal adımlar"
      },
      {
        "part": "Bitiş",
        "time": "son 2–3 dk",
        "setting": "4,5 km/s · %0 eğim",
        "note": ""
      },
      {
        "part": "İlerleme",
        "time": "haftalık",
        "setting": "Kolay gelirse eğim +%1 (en fazla %10–12)",
        "note": "Önce eğimi artır, hızı sabit tut; diz/bilek ağrırsa eğimi düşür"
      }
    ]
  },
  {
    "type": "Bisiklet (dik / yaslanmalı)",
    "steps": [
      {
        "part": "Isınma",
        "time": "ilk 3 dk",
        "setting": "Düşük direnç",
        "note": ""
      },
      {
        "part": "Ana kısım",
        "time": "20–25 dk",
        "setting": "70–90 devir/dk · direnç 5–8 / 20",
        "note": "Bacaklar çalışsın, nefes kesilmesin"
      },
      {
        "part": "Bitiş",
        "time": "son 2 dk",
        "setting": "Düşük direnç",
        "note": ""
      },
      {
        "part": "Sele ayarı",
        "time": "—",
        "setting": "Pedal en altta diz ~25–30° bükük",
        "note": "Çok yüksek sele arka bacağı gerer — sol arka bacak için önemli"
      },
      {
        "part": "İlerleme",
        "time": "haftalık",
        "setting": "Direnç +1 seviye",
        "note": ""
      }
    ]
  },
  {
    "type": "Eliptik (alternatif)",
    "steps": [
      {
        "part": "Ana kısım",
        "time": "25–30 dk",
        "setting": "Düşük-orta direnç · 120–140 adım/dk",
        "note": "Kolları da kullan"
      }
    ]
  }
];
export const CARDIO_NOTES: string[] = [
  "Gün planı: Üst vücut günleri: eğimli yürüyüş · Bacak günleri: bisiklet veya eliptik, hafif tempo",
  "Süre: Hafta 1–2: 25 dk · Hafta 3+: 30 dk"
];

export const RULES: { title: string; text: string }[] = [
  {
    "title": "İlerleme (double progression)",
    "text": "Tüm setler aralığın üst ucuna RPE ≤8 ile ulaşınca kilo artar, tekrarlar alt uca döner."
  },
  {
    "title": "Artış miktarı",
    "text": "Bench +2,5 kg · Leg press +5 kg · Makineler bir sonraki pim · Dambıl bir sonraki çift. Atlama çok büyükse aralığı 3 tekrar uzat."
  },
  {
    "title": "İlk seans",
    "text": "Kalibrasyon: 10 tekrar RPE 6–7 ise o kilo kalır; RPE ≤5 ise bir kademe artır."
  },
  {
    "title": "RPE sınırı",
    "text": "Hafta 1–2: her set en fazla RPE 7, tükenişe gitme. Hafta 3+: compound 7–8, izolasyon 8–9."
  },
  {
    "title": "Dinlenme / süre",
    "text": "Compound 90–120 sn, izolasyon 60–75 sn. Ağırlık kısmı 40–45 dk (5 dk bisiklet ısınma dahil). Süre kısaysa son izolasyonu çıkar."
  },
  {
    "title": "Durak (stall)",
    "text": "2–3 seans üst üste ilerleme yoksa: önce haftalık kilo kaybına bak (>~1,1 kg/hafta mı?), uyku ve saat. Sonra o hareketi ~%10 hafiflet, yeniden kur."
  },
  {
    "title": "Deload",
    "text": "Planlı deload yok. Hem üst hem alt hareketlerde RPE 2+ seans yükselirse: 1 hafta aynı kilo, yarı set."
  },
  {
    "title": "Ağrı trafik ışığı (sol arka bacak)",
    "text": "Her bacak gününde ağrıyı 0–10 puanla, log'a yaz. ≤3 yeşil: devam. 4–5 sarı: ilerletme. >5 / ertesi sabah geçmiyor / artıyor: hareketi bırak. 2–3 haftada 0–2'ye inmezse fizyoterapist."
  },
  {
    "title": "Kesin dur",
    "text": "Keskin/ani ağrı, dinlenirken veya gece ağrı, uyuşma, karıncalanma, bacağın boşalması → dur ve kontrol ettir."
  },
  {
    "title": "Kaçırılan seanslar",
    "text": "1 hafta: son kilolardan devam. 2+ hafta: 1–2 seans ~%90 ile geri dön."
  },
  {
    "title": "Kilo takibi",
    "text": "En az haftada 1 kez, aynı saat ve koşullarda tart."
  },
  {
    "title": "Deadlift",
    "text": "Hiçbir türü yok; RDL de bilinçli olarak eklenmedi."
  },
  {
    "title": "Genel kontrol",
    "text": "2027-04-25 (6 ay)."
  }
];


export const LAB_NOTES: { title: string; text: string }[] = [
  {
    "title": "HDL 31 mg/dL (düşük, ≥40 olmalı)",
    "text": "Kilo kaybı + düzenli kardiyo HDL'yi en çok artıran iki şey. Balık nadiren yenecek → omega-3 için her gün ceviz (15–30 g), haftada birkaç kez 1 yemek kaşığı chia veya öğütülmüş keten tohumu (yoğurda), günlük zeytinyağı. Balık yağı takviyesi düşünülürse doz ve uygunluk diyetisyen/havacılık doktoruyla konuşulmalı (trigliseridi düşürür, HDL'ye etkisi küçük)."
  },
  {
    "title": "LDL 139 mg/dL (sınırda)",
    "text": "Doymuş yağ ≤20 g/gün (kızartma, işlenmiş et, tereyağı, tam yağlı peynir azaltılır); yulaf ve baklagil lifi eklendi."
  },
  {
    "title": "Açlık şekeri 96 mg/dL (normal, üst sınıra yakın)",
    "text": "Karbonhidratlar tam tahıl ve lifli; şekerli içecek yok. Kilo verdikçe düzelmesi beklenir."
  },
  {
    "title": "Demir, B12, D vitamini, tiroid, karaciğer, böbrek normal",
    "text": "Ek bir kısıtlama gerekmiyor. D vitamini 32,5 (alt sınıra yakın): kışın güneş azalır, doktora/diyetisyene sor."
  },
  {
    "title": "Not",
    "text": "Ben doktor veya diyetisyen değilim. HDL/LDL değerlerini doktorunla takip et; ~3 ayda bir lipid tahlili tekrarı mantıklı."
  }
];


export const MEASURE_HOW = "Nasıl ölçülür: sabah, aç karnına, tuvalet sonrası, antrenmandan ÖNCE; aynı esnek mezura; mezura cilde değsin ama sıkmasın; nefes normal verilmişken ölç; her bölgeyi 2 kez ölç, ortalamasını yaz. 2–4 haftada bir, hep aynı gün ve saatte ölç. Sarı hücrelere tarih ve ölçüleri sen gir.";
export const MEASURE_SITES: { key: string; label: string; how: string }[] = [
  {
    "key": "kilokg",
    "label": "Kilo (kg)",
    "how": "Tartı, aynı koşullar (sabah, aç, tuvalet sonrası)"
  },
  {
    "key": "yagorani",
    "label": "Yağ oranı (%)",
    "how": "Aynı cihazla (örn. Perfecto analiz); varsa"
  },
  {
    "key": "boyun",
    "label": "Boyun",
    "how": "Âdemelmasının hemen altından, yere paralel"
  },
  {
    "key": "omuz",
    "label": "Omuz",
    "how": "Ayakta, kollar yanda; iki omuz başının en geniş noktasından çepeçevre"
  },
  {
    "key": "gogus",
    "label": "Göğüs",
    "how": "Meme uçları hizasından, koltuk altından geçerek, yere paralel; nefes verilmişken"
  },
  {
    "key": "ustkarin",
    "label": "Üst karın",
    "how": "Göbeğin ~5 cm üstünden"
  },
  {
    "key": "belgobekhizasi",
    "label": "Bel (göbek hizası)",
    "how": "Göbek deliği hizasından çepeçevre, karnı içeri çekmeden — en önemli ölçü"
  },
  {
    "key": "altkarin",
    "label": "Alt karın",
    "how": "Göbeğin ~5 cm altından"
  },
  {
    "key": "kalca",
    "label": "Kalça",
    "how": "Kalçanın (popo) en geniş noktasından, ayaklar bitişik"
  },
  {
    "key": "sagustkol",
    "label": "Sağ üst kol",
    "how": "Omuz ile dirsek arası ortadan, kol gevşek ve yanda"
  },
  {
    "key": "solustkol",
    "label": "Sol üst kol",
    "how": "Omuz ile dirsek arası ortadan, kol gevşek ve yanda"
  },
  {
    "key": "sagonkol",
    "label": "Sağ ön kol",
    "how": "Dirseğin hemen altındaki en kalın yerden, kol gevşek"
  },
  {
    "key": "saguyluk",
    "label": "Sağ uyluk",
    "how": "Kasık çizgisinin ~10 cm altından (en kalın yer), ağırlık iki bacakta eşit"
  },
  {
    "key": "soluyluk",
    "label": "Sol uyluk",
    "how": "Kasık çizgisinin ~10 cm altından (en kalın yer), ağırlık iki bacakta eşit"
  },
  {
    "key": "sagbaldir",
    "label": "Sağ baldır",
    "how": "Baldırın en kalın yerinden, ayakta"
  },
  {
    "key": "solbaldir",
    "label": "Sol baldır",
    "how": "Baldırın en kalın yerinden, ayakta"
  }
];

/* ------------------------------------------------------------------ */
/* Dil — MEASURE_SITES ekranda geçerli dilde görünür    */
/* ------------------------------------------------------------------ */
// Türkçe metin yukarıdaki veride kalır; alanlar getter'a çevrilir ve okunduğu
// anda `dietData.*` sözlüğünden çevrilir (modül yüklenirken değil). Saklanan
// anahtarlar (`MEASURE_SITES.key`) dokunulmadan kalır. RULES bilerek
// çevrilmedi: RulesScreen Türkçe başlıktan kendi sözlüğüne eşliyor.
// KAAN_PLAN içeriği (menü, program, alışveriş) tek bir kullanıcının verisi;
// planına yazılıp saklandığı için çevrilmez.

function tx(key: string, fallback: string): string {
  if (getLang() === 'tr') return fallback;
  return hasKey(key) ? t(key) : fallback;
}

function localizeField<T extends object>(obj: T, field: keyof T & string, key: string): void {
  const tr = String(obj[field]);
  Object.defineProperty(obj, field, { enumerable: true, configurable: true, get: () => tx(key, tr) });
}



MEASURE_SITES.forEach((s) => {
  localizeField(s, 'label', `dietData.measure.${s.key}.label`);
  localizeField(s, 'how', `dietData.measure.${s.key}.how`);
});

/** `MEASURE_HOW` metninin geçerli dildeki hâli — ekranda bunu kullan. */
export function measureHow(): string {
  return tx('dietData.measureHow', MEASURE_HOW);
}

/** Pazartesi = 0 … Pazar = 6 */
export function weekdayIndex(d: Date = new Date()): number {
  return (d.getDay() + 6) % 7;
}


/**
 * Kaan'ın mevcut programı. Hesap sistemine geçişte
 * kaan.erturkuner.00@gmail.com hesabına bir kereliğine aktarılır;
 * diğer kullanıcılar kendi programlarını oluşturur.
 */
export const KAAN_PLAN: UserPlan = {
  targets: TARGETS,
  program: PROGRAM,
  cardio: CARDIO,
  cardioNotes: CARDIO_NOTES,
  notes: [],
  createdAt: '2026-10-25',
};
