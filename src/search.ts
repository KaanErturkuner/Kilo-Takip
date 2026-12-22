/**
 * Türkçeye duyarlı arama yardımcıları. Saf fonksiyonlar — React yok, durum yok.
 *
 * Kullanıcı telefonda çoğu zaman Türkçe karakter yazmaz ("tavuk gogsu",
 * "sut", "pilav"), ya da bir harf kaçırır ("tavk"). Bu dosya iki şeyi sağlar:
 *
 * - `fold`: küçük harfe indirir, Türkçe harfleri Latin karşılığına katlar
 *   (ı/İ→i, ş→s, ğ→g, ç→c, ö→o, ü→u, â/î/û → a/i/u), parantezleri ve
 *   noktalama işaretlerini boşluğa çevirir.
 * - `matchScore`: sorgu ile bir aday metin arasındaki eşleşmeyi puanlar
 *   (0 = eşleşme yok). Puan sıralamak için kullanılır, mutlak bir anlamı yoktur.
 */

/** Arama için normalleştirilmiş metin. */
export function fold(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parantez içini atarak katlar: "Tavuk göğsü (ızgara)" → "tavuk gogsu". */
export function foldCore(s: string): string {
  return fold(s.replace(/\(.*?\)/g, ' '));
}

/** İki kelime arasındaki düzenleme uzaklığı; `max`'ı aşınca erken çıkar. */
export function editDistance(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Sorgunun tek bir kelimesi adayın kelimelerinden birine ne kadar uyuyor.
 * 3 = kelime başı eşleşmesi, 2 = kelime içinde geçiyor, 1 = bir harf hatası
 * (yalnızca 4+ harfli kelimelerde), 0 = yok.
 */
function tokenScore(q: string, words: string[]): number {
  let best = 0;
  for (const w of words) {
    if (w.startsWith(q)) return 3;
    if (q.length >= 3 && w.includes(q)) best = Math.max(best, 2);
    else if (q.length >= 4 && best < 1) {
      const head = w.slice(0, q.length + 1);
      if (editDistance(q, head.slice(0, q.length), 1) <= 1 || editDistance(q, w, 1) <= 1) best = 1;
    }
  }
  return best;
}

/**
 * Sorgu ile aday metinler arasındaki en iyi eşleşme puanı. Sorgudaki her
 * kelimenin adayda bir karşılığı olmalı; biri bile yoksa 0 döner. Tam eşleşme
 * ve adın başında eşleşme ek puan alır, kısa adlar hafifçe öne çıkar.
 */
export function matchScore(query: string, candidates: string[]): number {
  const q = fold(query);
  if (!q) return 1;
  const qWords = q.split(' ');
  let best = 0;
  for (const raw of candidates) {
    if (!raw) continue;
    const c = fold(raw);
    if (!c) continue;
    const words = c.split(' ');
    let sum = 0;
    let ok = true;
    for (const qw of qWords) {
      const s = tokenScore(qw, words);
      if (s === 0) {
        ok = false;
        break;
      }
      sum += s;
    }
    if (!ok) continue;
    let score = sum * 10;
    if (c === q || foldCore(raw) === q) score += 50;
    else if (c.startsWith(q)) score += 20;
    score -= Math.min(10, Math.floor(c.length / 8));
    if (score > best) best = score;
  }
  return best;
}
