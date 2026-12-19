export interface GiftQuote {
  text: string;
  source: string;
}

export const GIFT_QUOTES: readonly GiftQuote[] = [
  {
    text: 'Şüphesiz güçlükle beraber bir kolaylık vardır.',
    source: 'İnşirah Suresi, 5–6',
  },
  {
    text: 'Allah’a en sevimli amel, az da olsa devamlı olanıdır.',
    source: 'Hadis-i Şerif (Buhârî)',
  },
  {
    text: 'Ey iman edenler! Sabır ve namazla Allah’tan yardım isteyin.',
    source: 'Bakara Suresi, 153',
  },
  {
    text: 'Büyük yolculuklar tek bir güzel niyet ve küçük bir adımla başlar.',
    source: 'Günün Notu',
  },
  {
    text: 'Rabbin seni ne terk etti ne de sana darıldı.',
    source: 'Duhâ Suresi, 3',
  },
  {
    text: 'Bugün kıldığın her bir vakit, gönlüne bırakılmış kalıcı bir huzurdur.',
    source: 'Günün Notu',
  },
  {
    text: 'Rabbim! Göğsümü genişlet, işimi bana kolaylaştır.',
    source: 'Tâhâ Suresi, 25–26',
  },
  {
    text: 'Kendine karşı şefkatli ol; önemli olan kusursuzluk değil, niyet ve devamlılıktır.',
    source: 'Günün Notu',
  },
  {
    text: 'Şüphesiz Allah sabredenlerle beraberdir.',
    source: 'Bakara Suresi, 153',
  },
  {
    text: 'Kalpler ancak Allah’ı anmakla huzur bulur.',
    source: 'Ra’d Suresi, 28',
  },
  {
    text: 'Dünkü eksiklik bugün için yük değil; bugünkü her secde yeni bir başlangıçtır.',
    source: 'Günün Notu',
  },
  {
    text: 'Allah kimseye gücünün üstünde bir yük yüklemez.',
    source: 'Bakara Suresi, 286',
  },
  {
    text: 'Bir kutucuk daha dolduğunda, sabrın nasıl güzel bir çiçeğe dönüştüğünü hatırla.',
    source: 'Günün Notu',
  },
  {
    text: 'Sabırla atılan her adımın sonunda ferahlık ve sekînet vardır.',
    source: 'Günün Notu',
  },
  {
    text: 'Yalnız sana ibadet eder ve yalnız senden yardım dileriz.',
    source: 'Fâtiha Suresi, 5',
  },
  {
    text: 'Dua, kalbin sessiz ama en güçlü yol arkadaşıdır.',
    source: 'Günün Notu',
  },
];

export function getDailyQuote(date: Date = new Date(), offset = 0): GiftQuote {
  const startOfYear = new Date(date.getFullYear(), 0, 1);
  const diffDays = Math.floor((date.getTime() - startOfYear.getTime()) / 86_400_000);
  const idx = Math.abs(diffDays + offset) % GIFT_QUOTES.length;
  return GIFT_QUOTES[idx];
}
