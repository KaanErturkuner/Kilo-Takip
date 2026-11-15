// Kaynak: Kaan_Antrenman_Programi.xlsx (25.10.2026). Uygulamadaki program, menü ve listeler buradan gelir.

import { getLang, hasKey, t } from './i18n';
// Tipler types.ts'de tanımlı; eski importlar kırılmasın diye buradan da veriliyor.
import type {
  CardioType,
  Exercise,
  Food,
  MenuDay,
  ShoppingCategory,
  Targets,
  TrainingDay,
  UserPlan,
} from './types';

export type { CardioType, Exercise, Food, MenuDay, ShoppingCategory, Targets, TrainingDay };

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

export const WEEK_MENU: MenuDay[] = [
  {
    "day": "Pazartesi",
    "kind": "Tavuk günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Yulaf 60 g",
            "kcal": 228,
            "p": 7.8,
            "c": 39.8,
            "f": 4.2
          },
          {
            "name": "Laktozsuz süt %1,5 300 ml",
            "kcal": 140,
            "p": 10,
            "c": 14,
            "f": 4.5
          },
          {
            "name": "Ceviz 15 g",
            "kcal": 98,
            "p": 2.3,
            "c": 2,
            "f": 9.8
          },
          {
            "name": "Haşlanmış yumurta 2 adet",
            "kcal": 156,
            "p": 12.6,
            "c": 1.2,
            "f": 10.6
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Izgara tavuk göğsü 180 g",
            "kcal": 297.0,
            "p": 55.8,
            "c": 0.0,
            "f": 6.5
          },
          {
            "name": "Bulgur pilavı 200 g",
            "kcal": 166,
            "p": 6,
            "c": 37,
            "f": 0.4
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Fırın tavuk baget/göğüs (derisiz) 150 g",
            "kcal": 247.5,
            "p": 46.5,
            "c": 0.0,
            "f": 5.4
          },
          {
            "name": "Sebze 200 g (fırın/haşlama)",
            "kcal": 60,
            "p": 3,
            "c": 10,
            "f": 0.5
          },
          {
            "name": "Tam buğday ekmek 1 dilim",
            "kcal": 85,
            "p": 4,
            "c": 15,
            "f": 1
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Laktozsuz süzme yoğurt 200 g",
            "kcal": 150,
            "p": 20,
            "c": 8,
            "f": 4
          },
          {
            "name": "Elma 1 orta",
            "kcal": 95,
            "p": 0.5,
            "c": 25,
            "f": 0.3
          }
        ]
      }
    ]
  },
  {
    "day": "Salı",
    "kind": "Et günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Menemen: 3 yumurta + 1 tatlı kaşığı zeytinyağı + domates/biber",
            "kcal": 314,
            "p": 20.9,
            "c": 9.8,
            "f": 20.8
          },
          {
            "name": "Tam buğday ekmek 2 dilim",
            "kcal": 170,
            "p": 8,
            "c": 30,
            "f": 2
          },
          {
            "name": "Laktozsuz süt %1,5 200 ml",
            "kcal": 93,
            "p": 6.7,
            "c": 9.3,
            "f": 3
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Izgara köfte (yağsız kıyma %5–10) 180 g",
            "kcal": 300.6,
            "p": 46.8,
            "c": 0.0,
            "f": 12.1
          },
          {
            "name": "Bulgur pilavı 200 g",
            "kcal": 166,
            "p": 6,
            "c": 37,
            "f": 0.4
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Dana sote (yağsız kuşbaşı) 160 g, sebzeli",
            "kcal": 256.0,
            "p": 43.2,
            "c": 0.0,
            "f": 8.8
          },
          {
            "name": "Sebze 200 g (fırın/haşlama)",
            "kcal": 60,
            "p": 3,
            "c": 10,
            "f": 0.5
          },
          {
            "name": "Mercimek çorbası 1 kase (300 ml)",
            "kcal": 180,
            "p": 11,
            "c": 28,
            "f": 3
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Lor peyniri 100 g",
            "kcal": 90,
            "p": 12,
            "c": 3,
            "f": 3
          },
          {
            "name": "Domates + 1 dilim tam buğday ekmek",
            "kcal": 112,
            "p": 5.3,
            "c": 21,
            "f": 1.3
          }
        ]
      }
    ]
  },
  {
    "day": "Çarşamba",
    "kind": "Tavuk günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Laktozsuz süzme yoğurt 250 g",
            "kcal": 187,
            "p": 25,
            "c": 10,
            "f": 5
          },
          {
            "name": "Yulaf 40 g",
            "kcal": 152,
            "p": 5.2,
            "c": 26.5,
            "f": 2.8
          },
          {
            "name": "Ceviz 15 g",
            "kcal": 98,
            "p": 2.3,
            "c": 2,
            "f": 9.8
          },
          {
            "name": "Chia 1 yemek kaşığı",
            "kcal": 60,
            "p": 2,
            "c": 5,
            "f": 4
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Tavuk dürüm: tavuk göğsü 170 g + lavaş 1 adet + salata",
            "kcal": 460.5,
            "p": 57.7,
            "c": 30,
            "f": 10.1
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Tavuk şiş 170 g",
            "kcal": 280.5,
            "p": 52.7,
            "c": 0.0,
            "f": 6.1
          },
          {
            "name": "Pirinç pilavı 150 g",
            "kcal": 195,
            "p": 4,
            "c": 42,
            "f": 0.5
          },
          {
            "name": "Sebze 200 g (fırın/haşlama)",
            "kcal": 60,
            "p": 3,
            "c": 10,
            "f": 0.5
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Haşlanmış yumurta 2 adet",
            "kcal": 156,
            "p": 12.6,
            "c": 1.2,
            "f": 10.6
          },
          {
            "name": "Salatalık + domates",
            "kcal": 35,
            "p": 1.5,
            "c": 7,
            "f": 0.3
          }
        ]
      }
    ]
  },
  {
    "day": "Perşembe",
    "kind": "Tavuk günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Yulaf 60 g",
            "kcal": 228,
            "p": 7.8,
            "c": 39.8,
            "f": 4.2
          },
          {
            "name": "Laktozsuz süt %1,5 300 ml",
            "kcal": 140,
            "p": 10,
            "c": 14,
            "f": 4.5
          },
          {
            "name": "Ceviz 15 g",
            "kcal": 98,
            "p": 2.3,
            "c": 2,
            "f": 9.8
          },
          {
            "name": "Haşlanmış yumurta 2 adet",
            "kcal": 156,
            "p": 12.6,
            "c": 1.2,
            "f": 10.6
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Hindi göğsü ızgara 180 g",
            "kcal": 243.0,
            "p": 54.0,
            "c": 0.0,
            "f": 1.8
          },
          {
            "name": "Tam buğday makarna 200 g",
            "kcal": 248,
            "p": 10,
            "c": 49,
            "f": 1.6
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Tavuk sote 150 g, mantar-biber",
            "kcal": 247.5,
            "p": 46.5,
            "c": 0.0,
            "f": 5.4
          },
          {
            "name": "Sebze 200 g (fırın/haşlama)",
            "kcal": 60,
            "p": 3,
            "c": 10,
            "f": 0.5
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Laktozsuz süzme yoğurt 200 g",
            "kcal": 150,
            "p": 20,
            "c": 8,
            "f": 4
          },
          {
            "name": "Elma 1 orta",
            "kcal": 95,
            "p": 0.5,
            "c": 25,
            "f": 0.3
          }
        ]
      }
    ]
  },
  {
    "day": "Cuma",
    "kind": "Et günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Menemen: 3 yumurta + 1 tatlı kaşığı zeytinyağı + domates/biber",
            "kcal": 314,
            "p": 20.9,
            "c": 9.8,
            "f": 20.8
          },
          {
            "name": "Tam buğday ekmek 2 dilim",
            "kcal": 170,
            "p": 8,
            "c": 30,
            "f": 2
          },
          {
            "name": "Laktozsuz süt %1,5 200 ml",
            "kcal": 93,
            "p": 6.7,
            "c": 9.3,
            "f": 3
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Etli kuru fasulye/nohut: yağsız kuşbaşı 150 g + baklagil 150 g",
            "kcal": 420,
            "p": 53.5,
            "c": 30,
            "f": 9.3
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Izgara bonfile 140 g",
            "kcal": 266.0,
            "p": 40.6,
            "c": 0.0,
            "f": 11.2
          },
          {
            "name": "Fırın patates 300 g",
            "kcal": 276,
            "p": 6,
            "c": 62,
            "f": 0.4
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Laktozsuz süt 250 ml",
            "kcal": 117,
            "p": 8.3,
            "c": 12,
            "f": 3.8
          },
          {
            "name": "Badem 10 adet",
            "kcal": 70,
            "p": 2.5,
            "c": 2.5,
            "f": 6
          }
        ]
      }
    ]
  },
  {
    "day": "Cumartesi",
    "kind": "Tavuk günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Laktozsuz süzme yoğurt 250 g",
            "kcal": 187,
            "p": 25,
            "c": 10,
            "f": 5
          },
          {
            "name": "Yulaf 40 g",
            "kcal": 152,
            "p": 5.2,
            "c": 26.5,
            "f": 2.8
          },
          {
            "name": "Ceviz 15 g",
            "kcal": 98,
            "p": 2.3,
            "c": 2,
            "f": 9.8
          },
          {
            "name": "Chia 1 yemek kaşığı",
            "kcal": 60,
            "p": 2,
            "c": 5,
            "f": 4
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Tavuk göğsü fajita 180 g + biber-soğan",
            "kcal": 337.0,
            "p": 57.3,
            "c": 8,
            "f": 6.8
          },
          {
            "name": "Bulgur pilavı 200 g",
            "kcal": 166,
            "p": 6,
            "c": 37,
            "f": 0.4
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Fırın tavuk göğsü 150 g",
            "kcal": 247.5,
            "p": 46.5,
            "c": 0.0,
            "f": 5.4
          },
          {
            "name": "Fırın patates 300 g",
            "kcal": 276,
            "p": 6,
            "c": 62,
            "f": 0.4
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Lor peyniri 100 g",
            "kcal": 90,
            "p": 12,
            "c": 3,
            "f": 3
          },
          {
            "name": "Domates + 1 dilim tam buğday ekmek",
            "kcal": 112,
            "p": 5.3,
            "c": 21,
            "f": 1.3
          }
        ]
      }
    ]
  },
  {
    "day": "Pazar",
    "kind": "Et günü",
    "meals": [
      {
        "name": "Kahvaltı",
        "items": [
          {
            "name": "Muz 1 orta",
            "kcal": 105,
            "p": 1.3,
            "c": 27,
            "f": 0.4
          },
          {
            "name": "Yulaf 60 g",
            "kcal": 228,
            "p": 7.8,
            "c": 39.8,
            "f": 4.2
          },
          {
            "name": "Laktozsuz süt %1,5 300 ml",
            "kcal": 140,
            "p": 10,
            "c": 14,
            "f": 4.5
          },
          {
            "name": "Ceviz 15 g",
            "kcal": 98,
            "p": 2.3,
            "c": 2,
            "f": 9.8
          },
          {
            "name": "Haşlanmış yumurta 2 adet",
            "kcal": 156,
            "p": 12.6,
            "c": 1.2,
            "f": 10.6
          }
        ]
      },
      {
        "name": "Öğle",
        "items": [
          {
            "name": "Izgara köfte (yağsız kıyma %5–10) 180 g",
            "kcal": 300.6,
            "p": 46.8,
            "c": 0.0,
            "f": 12.1
          },
          {
            "name": "Salata 200 g + 1 yemek kaşığı zeytinyağı",
            "kcal": 138,
            "p": 2,
            "c": 8,
            "f": 10.4
          },
          {
            "name": "Tam buğday ekmek 1 dilim",
            "kcal": 85,
            "p": 4,
            "c": 15,
            "f": 1
          }
        ]
      },
      {
        "name": "Akşam",
        "items": [
          {
            "name": "Etli sebze yemeği: yağsız kuşbaşı 160 g + sebze",
            "kcal": 316.0,
            "p": 46.2,
            "c": 10,
            "f": 9.3
          },
          {
            "name": "Bulgur pilavı 200 g",
            "kcal": 166,
            "p": 6,
            "c": 37,
            "f": 0.4
          }
        ]
      },
      {
        "name": "Gece öğünü (22:30'a kadar)",
        "items": [
          {
            "name": "Laktozsuz süzme yoğurt 200 g",
            "kcal": 150,
            "p": 20,
            "c": 8,
            "f": 4
          },
          {
            "name": "Elma 1 orta",
            "kcal": 95,
            "p": 0.5,
            "c": 25,
            "f": 0.3
          }
        ]
      }
    ]
  }
];

export const SWAPS: { title: string; text: string }[] = [
  {
    "title": "Tavuk göğsü 200 g",
    "text": "Hindi göğsü 200 g · Ton balığı (suda) 2 kutu · Yağsız kıyma (%5) 170 g · Kırmızı mercimek/nohut 300 g pişmiş + 1 yumurta"
  },
  {
    "title": "Akşam proteini (köfte 150 g)",
    "text": "Tavuk/hindi göğsü 180 g · Dana bonfile/antrikot (yağsız) 150 g · Somon 150 g (nadiren). Kırmızı et haftada en fazla 2–3 kez (LDL için); kavurma, sucuk, salam yerine ızgara/fırın."
  },
  {
    "title": "Bulgur/pirinç 150–200 g",
    "text": "Tam buğday makarna 150 g pişmiş · Patates 250 g · 2 dilim tam buğday ekmek"
  },
  {
    "title": "Yulaf + süt",
    "text": "2 dilim tam buğday ekmek + 3 yumurta menemen · Laktozsuz yoğurt 250 g + yulaf 40 g"
  },
  {
    "title": "Süzme yoğurt gece öğünü",
    "text": "2 haşlanmış yumurta + salatalık · 100 g lor peyniri + domates · 1 bardak laktozsuz süt + 10 badem"
  },
  {
    "title": "Dışarıda yemek",
    "text": "Izgara tavuk/köfte/balık + salata + yarım porsiyon pilav; kızartma, hamur işi ve tatlı yerine. Döner/lahmacun: haftada 1, ayran yerine Cola Zero/su"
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
export const HABITS: string[] = [
  "Mutfak 22:30'da kapanır; gece öğünü planlı ve tek seferlik.",
  "Cola Zero: günde en fazla 1–2 kutu, 17:00'den sonra yok (kafein uykuyu bozar).",
  "Uyku hedefi 7–8 saat.",
  "Haftada 1 kez aynı koşullarda tartıl; 2 hafta kayıp yoksa 150–200 kcal düşür, haftada 1 kg'dan hızlı gidiyorsa 150–200 kcal artır.",
  "Pratik hazırlık: pazar ve çarşamba tavuk + bulgur/pirinç toplu pişir, 3 günlük kutula."
];

export const SHOPPING: { category: string; items: { name: string; amount: string; note: string }[] }[] = [
  {
    "category": "Et & Tavuk",
    "items": [
      {
        "name": "Tavuk göğsü (derisiz)",
        "amount": "~1,6 kg",
        "note": "Pzt, Çar, Per, Cmt"
      },
      {
        "name": "Hindi göğsü",
        "amount": "~250 g",
        "note": "Per öğle"
      },
      {
        "name": "Yağsız dana kıyma (%5–10)",
        "amount": "~500 g",
        "note": "Sal + Paz köfte"
      },
      {
        "name": "Yağsız dana kuşbaşı",
        "amount": "~650 g",
        "note": "Sal, Cum, Paz"
      },
      {
        "name": "Dana bonfile",
        "amount": "~200 g",
        "note": "Cum akşam"
      }
    ]
  },
  {
    "category": "Süt & Yumurta",
    "items": [
      {
        "name": "Yumurta",
        "amount": "15 adet (1 koli)",
        "note": "Kahvaltı + Çar gece"
      },
      {
        "name": "Laktozsuz süt %1,5",
        "amount": "2 L",
        "note": "Kahvaltı + Cum gece"
      },
      {
        "name": "Laktozsuz süzme yoğurt",
        "amount": "~1,1 kg",
        "note": "Kahvaltı C + gece öğünleri"
      },
      {
        "name": "Lor peyniri",
        "amount": "200 g",
        "note": "Sal + Cmt gece"
      }
    ]
  },
  {
    "category": "Tahıl & Baklagil",
    "items": [
      {
        "name": "Bulgur (pilavlık)",
        "amount": "~300 g",
        "note": "Pzt, Sal, Cmt, Paz"
      },
      {
        "name": "Pirinç",
        "amount": "~60 g",
        "note": "Çar akşam"
      },
      {
        "name": "Tam buğday makarna",
        "amount": "~90 g",
        "note": "Per öğle"
      },
      {
        "name": "Yulaf ezmesi",
        "amount": "~300 g",
        "note": "Kahvaltı A ve C"
      },
      {
        "name": "Tam buğday ekmek",
        "amount": "1 küçük somun (~8 dilim)",
        "note": "Menemen, gece öğünü, Pzt/Paz"
      },
      {
        "name": "Lavaş (tam buğday)",
        "amount": "1 adet",
        "note": "Çar dürüm"
      },
      {
        "name": "Kırmızı mercimek",
        "amount": "~50 g",
        "note": "Sal mercimek çorbası"
      },
      {
        "name": "Kuru fasulye veya nohut",
        "amount": "~70 g kuru (veya 1 kavanoz haşlanmış)",
        "note": "Cum etli fasulye"
      }
    ]
  },
  {
    "category": "Meyve",
    "items": [
      {
        "name": "Muz",
        "amount": "7 adet",
        "note": "Her kahvaltı"
      },
      {
        "name": "Elma",
        "amount": "3 adet",
        "note": "Pzt, Per, Paz gece"
      }
    ]
  },
  {
    "category": "Sebze",
    "items": [
      {
        "name": "Salata malzemesi (marul/roka, domates, salatalık)",
        "amount": "~2 kg",
        "note": "9 porsiyon salata"
      },
      {
        "name": "Pişirmelik sebze (brokoli, kabak, havuç, karnabahar vb.)",
        "amount": "~1,2 kg",
        "note": "5 porsiyon + etli sebze"
      },
      {
        "name": "Domates + biber (menemen)",
        "amount": "~500 g",
        "note": "Sal + Cum kahvaltı"
      },
      {
        "name": "Biber + soğan (fajita)",
        "amount": "~250 g",
        "note": "Cmt öğle"
      },
      {
        "name": "Mantar",
        "amount": "~150 g",
        "note": "Per tavuk sote"
      },
      {
        "name": "Patates",
        "amount": "~650 g",
        "note": "Cum + Cmt akşam"
      },
      {
        "name": "Salatalık + domates (gece)",
        "amount": "2–3 adet",
        "note": "Çar, Sal, Cmt gece"
      }
    ]
  },
  {
    "category": "Yağ & Kuruyemiş",
    "items": [
      {
        "name": "Zeytinyağı",
        "amount": "~150 ml",
        "note": "Salatalar + pişirme"
      },
      {
        "name": "Ceviz içi",
        "amount": "~80 g",
        "note": "Kahvaltı"
      },
      {
        "name": "Chia tohumu",
        "amount": "~30 g",
        "note": "Kahvaltı C"
      },
      {
        "name": "Badem",
        "amount": "~15 g (10 adet)",
        "note": "Cum gece"
      }
    ]
  },
  {
    "category": "Diğer",
    "items": [
      {
        "name": "Baharat (pul biber, kimyon, kekik, karabiber)",
        "amount": "—",
        "note": "Tuz yerine; tuzu az kullan"
      },
      {
        "name": "Limon",
        "amount": "2–3 adet",
        "note": "Salata/tavuk marine"
      },
      {
        "name": "Su / maden suyu",
        "amount": "Günde 3–4 L",
        "note": "Cola Zero dahil değil"
      }
    ]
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
/* Dil — SWAPS, HABITS ve MEASURE_SITES ekranda geçerli dilde görünür    */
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

SWAPS.forEach((s, i) => {
  localizeField(s, 'title', `dietData.swap.${i}.title`);
  localizeField(s, 'text', `dietData.swap.${i}.text`);
});

HABITS.forEach((h, i) => {
  Object.defineProperty(HABITS, i, {
    enumerable: true,
    configurable: true,
    get: () => tx(`dietData.habit.${i}`, h),
  });
});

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

export function dayTotals(day: MenuDay) {
  const all = day.meals.flatMap((m) => m.items);
  const sum = (k: 'kcal' | 'p' | 'c' | 'f') => Math.round(all.reduce((t, x) => t + x[k], 0));
  return { kcal: sum('kcal'), p: sum('p'), c: sum('c'), f: sum('f') };
}

/**
 * Kaan'ın mevcut programı. Hesap sistemine geçişte
 * kaan.erturkuner.00@gmail.com hesabına bir kereliğine aktarılır;
 * diğer kullanıcılar kendi programlarını oluşturur.
 */
export const KAAN_PLAN: UserPlan = {
  targets: TARGETS,
  weekMenu: WEEK_MENU,
  program: PROGRAM,
  cardio: CARDIO,
  cardioNotes: CARDIO_NOTES,
  shopping: SHOPPING,
  notes: [],
  createdAt: '2026-10-25',
};
