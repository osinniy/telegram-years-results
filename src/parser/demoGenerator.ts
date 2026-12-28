import type { RawTelegramExport, RawTelegramMessage, TelegramText } from '../types/telegram';
import type { SupportedLocale } from '../i18n/locale';

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)];
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function formatLocalIso(date: Date): string {
  return (
    `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}:${pad2(date.getUTCSeconds())}`
  );
}

interface DemoPersona {
  id: string;
  name: string;
  weight: number;
  hours: number[];
  signatureWords: string[];
  templates: string[];
  stickers: string[];
  voiceChance: number;
  videoNoteChance: number;
  stickerChance: number;
  photoChance: number;
  forwardChance: number;
  preferredReplyTargets: string[];
}

const PERSONAS: DemoPersona[] = [
  {
    id: 'user1001',
    name: 'Аня',
    weight: 23,
    hours: [6, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 11, 12, 13, 15, 17, 19, 20],
    signatureWords: ['латте', 'фигма', 'макеты', 'правки', 'рассвет', 'круассан', 'прогулка', 'типографика'],
    templates: [
      'Доброе утро! Взяла {w1} и открыла {w2}, щас будет красиво',
      'Поправила {w1}, гляньте плиз, там ещё {w2} подтянула',
      'Какой шикарный {w1} сегодня, давайте не сидеть в {w2}',
      'Я в 7 утра уже проснулась ради {w1} и {w2} ☕',
      'Нет, ну {w1} реально спасает, особенно когда горят {w2}',
      'Кто за {w1} перед созвоном? А потом разберём {w2}',
    ],
    stickers: ['☕', '🌸', '✨', '😎', '🐱', '💖'],
    voiceChance: 0.05,
    videoNoteChance: 0.06,
    stickerChance: 0.09,
    photoChance: 0.07,
    forwardChance: 0.02,
    preferredReplyTargets: ['user1002', 'user1003', 'user1004'],
  },
  {
    id: 'user1002',
    name: 'Дима',
    weight: 18,
    hours: [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 13, 15, 18, 21, 22, 23, 23],
    signatureWords: ['прод', 'хотфикс', 'докер', 'рефакторинг', 'шаурма', 'логи', 'релиз', 'кубер'],
    templates: [
      'Ребят, я в 2 ночи уронил {w1}, щас катаю {w2}',
      'Кто-нибудь знает, почему {w1} опять просит {w2}?',
      'Ща доем {w1} и запилю нормальный {w2}, честно',
      'Спустя 4 часа понял, что проблема была не в {w1}, а в {w2} 💀',
      'Не трогайте {w1} до понедельника, там хрупкий {w2}',
      'Выкатил {w1}, вроде не горит, смотрю {w2}',
    ],
    stickers: ['🔥', '💀', '🤯', '🫠', '🤖', '🍕'],
    voiceChance: 0.14,
    videoNoteChance: 0.08,
    stickerChance: 0.06,
    photoChance: 0.04,
    forwardChance: 0.03,
    preferredReplyTargets: ['user1001', 'user1004', 'user1005'],
  },
  {
    id: 'user1002_old',
    name: 'Дима',
    weight: 5,
    hours: [1, 2, 3, 14, 19, 22, 23],
    signatureWords: ['прод', 'шаурма', 'докер', 'хотфикс'],
    templates: [
      'Я со старого аккаунта пишу, забыл пароль от {w1}',
      'Если что, {w1} и {w2} всё ещё на мне, перекину позже',
      'Тестирую связь, щас буду заказывать {w1}',
    ],
    stickers: ['🔥', '💀', '🫠'],
    voiceChance: 0.08,
    videoNoteChance: 0.04,
    stickerChance: 0.05,
    photoChance: 0.02,
    forwardChance: 0.01,
    preferredReplyTargets: ['user1001', 'user1003'],
  },
  {
    id: 'user1003',
    name: 'Катя',
    weight: 21,
    hours: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
    signatureWords: ['жиза', 'кошка', 'билеты', 'отпуск', 'погнали', 'сериал', 'афиша', 'аэропорт'],
    templates: [
      'Ну это абсолютная {w1}, я даже {w2} закрыла 😂',
      'Хватит молчать! Нашла дешёвые {w1}, {w2}?',
      'Моя {w1} только что осудила ваш {w2}',
      'Так, срочный вопрос про {w1} и {w2}, кто в теме?',
      'Ой всё, после такого надо брать {w1} и уезжать в {w2}',
    ],
    stickers: ['😂', '🥰', '😭', '🔥', '🐱', '💅', '🤩'],
    voiceChance: 0.06,
    videoNoteChance: 0.1,
    stickerChance: 0.18,
    photoChance: 0.09,
    forwardChance: 0.04,
    preferredReplyTargets: ['user1001', 'user1002', 'user1005'],
  },
  {
    id: 'user1004',
    name: 'Макс',
    weight: 16,
    hours: [9, 11, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23],
    signatureWords: ['гипотеза', 'контекст', 'пробежка', 'тренировка', 'подкаст', 'философия', 'принцип', 'архитектура'],
    templates: [
      'Тут важный {w1}: если смотреть шире, то моя {w2} подтверждается на все сто процентов, потому что длинный разговор всегда даёт ясность',
      'После утренней {w1} внезапно поймал мысль про {w2}, сейчас разложу по пунктам без лишней суеты и спешки',
      'Мне кажется, любая {w1} ломается об реальный {w2}. Слушал об этом крутой выпуск, там разбирали похожую историю почти час подряд',
      'Если зафиксировать {w1}, становится очевидно, что {w2} влияет сильнее, чем кажется на первый взгляд',
    ],
    stickers: ['🤔', '🫡', '📚', '🧠'],
    voiceChance: 0.04,
    videoNoteChance: 0.02,
    stickerChance: 0.03,
    photoChance: 0.03,
    forwardChance: 0.03,
    preferredReplyTargets: ['user1002', 'user1001', 'user1003'],
  },
  {
    id: 'user1005',
    name: 'Оля',
    weight: 11,
    hours: [11, 12, 14, 16, 18, 19, 20, 21],
    signatureWords: ['таблица', 'бюджет', 'бронь', 'пицца', 'выручка', 'список', 'чек'],
    templates: [
      'Сверила {w1}, закидывайте за {w2}',
      'Оформила {w1}. Кто с нами?',
      'Обновила {w1}, проверьте {w2}',
      'Заказала {w1}, жду перевод',
    ],
    stickers: ['💸', '😎', '🍕', '✅'],
    voiceChance: 0.02,
    videoNoteChance: 0.01,
    stickerChance: 0.05,
    photoChance: 0.05,
    forwardChance: 0.14,
    preferredReplyTargets: ['user1003', 'user1001'],
  },
  {
    id: 'user1006',
    name: 'Саша',
    weight: 6,
    hours: [12, 15, 17, 19, 20, 21, 22],
    signatureWords: ['настолки', 'пацаны', 'гляньте', 'ракетка', 'пингпонг', 'пятница', 'бильярд'],
    templates: [
      'Ребят, {w1} в субботу или ну его? {w2}',
      'Сыграем в {w1}? Я уже принёс {w2}',
      'Эй, {w1} вообще кто-то видел моё сообщение про {w2}?',
      'План на {w1}: берём {w2} и отдыхаем',
    ],
    stickers: ['🎲', '🥹', '🥲', '😅'],
    voiceChance: 0.02,
    videoNoteChance: 0.01,
    stickerChance: 0.06,
    photoChance: 0.04,
    forwardChance: 0.02,
    preferredReplyTargets: ['user1002', 'user1003'],
  },
];

const EN_PERSONA_TEXT: Record<string, { name: string; signatureWords: string[]; templates: string[] }> = {
  user1001: {
    name: 'Anna',
    signatureWords: ['latte', 'figma', 'mockups', 'edits', 'dawn', 'croissant', 'walk', 'typography'],
    templates: [
      "Good morning! Grabbed a {w1} and opened {w2} — now it'll be beautiful",
      'Tweaked the {w1}, please take a look, pulled in {w2} too',
      'What a lovely {w1} today, let’s not sit in {w2}',
      'Up at 7am already for {w1} and {w2} ☕',
      'No way, {w1} really saves the day, especially when {w2} is on fire',
      'Who’s up for {w1} before the call? Then we’ll tackle {w2}',
    ],
  },
  user1002: {
    name: 'Dima',
    signatureWords: ['prod', 'hotfix', 'docker', 'refactoring', 'shawarma', 'logs', 'release', 'k8s'],
    templates: [
      'Guys, I dropped {w1} at 2am, rolling out {w2} now',
      'Anyone know why {w1} keeps asking for {w2}?',
      'Let me finish the {w1} and ship a proper {w2}, promise',
      'Four hours later I realized the problem was {w1}, not {w2} 💀',
      "Don't touch {w1} until Monday, it's fragile in there",
      "Shipped {w1}, nothing's on fire, watching {w2}",
    ],
  },
  user1002_old: {
    name: 'Dima',
    signatureWords: ['prod', 'shawarma', 'docker', 'hotfix'],
    templates: [
      'Writing from my old account, forgot the password for {w1}',
      'Anyway, {w1} and {w2} are still on me, will forward them later',
      'Testing the connection, ordering {w1} now',
    ],
  },
  user1003: {
    name: 'Katya',
    signatureWords: ['no way', 'cat', 'tickets', 'vacation', "let's go", 'series', 'gig guide', 'airport'],
    templates: [
      "This is absolute {w1}, I even closed {w2} 😂",
      'Stop being silent! Found cheap {w1} — {w2}?',
      'My {w1} just judged your {w2}',
      'Urgent question about {w1}, who is in the know?',
      "Okay that's it, after this we grab {w1} and leave for {w2}",
    ],
  },
  user1004: {
    name: 'Max',
    signatureWords: ['hypothesis', 'context', 'run', 'training', 'podcast', 'philosophy', 'principle', 'architecture'],
    templates: [
      'Important {w1}: viewed broadly, my {w2} holds a hundred percent, because a long conversation always brings clarity',
      'After a morning {w1} I suddenly caught a thought about {w2}, let me lay it out point by point, no fuss',
      'Any {w1} breaks against real {w2}. Heard a great episode about it, they dissected a similar story for almost an hour',
      'Fix the {w1} and it becomes obvious {w2} matters more than it seems',
    ],
  },
  user1005: {
    name: 'Olga',
    signatureWords: ['spreadsheet', 'budget', 'booking', 'pizza', 'revenue', 'list', 'receipt'],
    templates: [
      'Reconciled the {w1}, chip in for {w2}',
      'Booked the {w1}. Who is with us?',
      'Updated the {w1}, check the {w2}',
      'Ordered {w1}, waiting for the transfer',
    ],
  },
  user1006: {
    name: 'Sasha',
    signatureWords: ['board games', 'guys', 'take a look', 'racket', 'ping pong', 'Friday', 'billiards'],
    templates: [
      'Guys, {w1} on Saturday or forget it? {w2}',
      'Play {w1}? I already brought {w2}',
      'Hey, has anyone seen my {w1} message about {w2}?',
      'Plan for {w1}: grab {w2} and relax',
    ],
  },
};
const PERSONAS_EN: DemoPersona[] = PERSONAS.map((p) => {
  const en = EN_PERSONA_TEXT[p.id];
  return en ? { ...p, name: en.name, signatureWords: en.signatureWords, templates: en.templates } : p;
});

const UK_PERSONA_TEXT: Record<string, { name: string; signatureWords: string[]; templates: string[] }> = {
  user1001: {
    name: 'Аня',
    signatureWords: ['лате', 'фігма', 'макети', 'правки', 'світанок', 'круасан', 'прогулянка', 'типографіка'],
    templates: [
      'Доброго ранку! Взяла {w1} і відкрила {w2}, зараз буде гарно',
      'Поправила {w1}, гляньте будь ласка, там іще {w2} підтягнула',
      'Який шикарний {w1} сьогодні, давайте не сидіти в {w2}',
      'Я о 7 ранку вже прокинулася заради {w1} та {w2} ☕',
      'Ні, ну {w1} реально рятує, особливо коли горять {w2}',
      'Хто за {w1} перед дзвінком? А потім розберемо {w2}',
    ],
  },
  user1002: {
    name: 'Діма',
    signatureWords: ['прод', 'хотфікс', 'докер', 'рефакторинг', 'шаурма', 'логи', 'реліз', 'кубер'],
    templates: [
      'Хлопці, я о 2 ночі зламав {w1}, зараз викочую {w2}',
      'Хтось знає, чому {w1} знову просить {w2}?',
      'Зараз доїм {w1} і зроблю нормальний {w2}, чесно',
      'Через 4 години зрозумів, що проблема була не в {w1}, а в {w2} 💀',
      'Не чіпайте {w1} до понеділка, там крихкий {w2}',
      'Викотив {w1}, ніби не горить, дивлюся {w2}',
    ],
  },
  user1002_old: {
    name: 'Діма',
    signatureWords: ['прод', 'шаурма', 'докер', 'хотфікс'],
    templates: [
      "Пишу зі старого акаунта, забув пароль від {w1}",
      'Якщо що, {w1} та {w2} ще на мені, перекину пізніше',
      "Тестую зв'язок, зараз замовлятиму {w1}",
    ],
  },
  user1003: {
    name: 'Катя',
    signatureWords: ['катастрофа', 'кішка', 'квитки', 'відпустка', 'погнали', 'серіал', 'афіша', 'аеропорт'],
    templates: [
      'Ну це абсолютна {w1}, я навіть {w2} закрила 😂',
      'Годі мовчати! Знайшла дешеві {w1}, {w2}?',
      'Моя {w1} тільки що засудила ваш {w2}',
      'Так, термінове питання про {w1} та {w2}, хто в темі?',
      'Ой усе, після такого треба брати {w1} і їхати в {w2}',
    ],
  },
  user1004: {
    name: 'Макс',
    signatureWords: ['гіпотеза', 'контекст', 'пробіжка', 'тренування', 'подкаст', 'філософія', 'принцип', 'архітектура'],
    templates: [
      'Тут важлива {w1}: якщо дивитися ширше, то мій {w2} підтверджується на всі сто відсотків, бо довга розмова завжди дає ясність',
      'Після ранкової {w1} раптом упіймав думку про {w2}, зараз розкладу по пунктах без зайвого метушіння та поспіху',
      'Мені здається, будь-який {w1} ламається об реальний {w2}. Слухав про це крутий випуск, там розбирали схожу історію майже годину поспіль',
      'Якщо зафіксувати {w1}, стає очевидно, що {w2} впливає сильніше, ніж здається на перший погляд',
    ],
  },
  user1005: {
    name: 'Оля',
    signatureWords: ['таблиця', 'бюджет', 'бронь', 'піца', 'виручка', 'список', 'чек'],
    templates: [
      'Звірила {w1}, скидайтеся на {w2}',
      'Оформила {w1}. Хто з нами?',
      'Оновила {w1}, перевірте {w2}',
      'Замовила {w1}, чекаю на переказ',
    ],
  },
  user1006: {
    name: 'Саша',
    signatureWords: ['настільні ігри', 'хлопці', 'гляньте', 'ракетка', 'пінг-понг', "п'ятниця", 'більярд'],
    templates: [
      'Хлопці, {w1} у суботу чи ну його? {w2}',
      'Зіграємо в {w1}? Я вже приніс {w2}',
      'Гей, {w1} узагалі хтось бачив моє повідомлення про {w2}?',
      'План на {w1}: беремо {w2} і відпочиваємо',
    ],
  },
};
const PERSONAS_UK: DemoPersona[] = PERSONAS.map((p) => {
  const uk = UK_PERSONA_TEXT[p.id];
  return uk ? { ...p, name: uk.name, signatureWords: uk.signatureWords, templates: uk.templates } : p;
});

const DEMO_STRINGS = {
  ru: {
    chatName: 'Трое в лодке, не считая дедлайна',
    boldWords: ['супер!', 'срочно', 'обязательно', 'точно!'],
    forwardSnippets: [
      'эксклюзив инвестиции стартап раунд криптовалюта блокчейн капитализация',
      'срочная новость аналитика прогноз котировки инфляция биржа дивиденды',
      'мегаскидка промокод распродажа доставка купон кэшбэк',
    ],
    channelName: 'Новости дня и тренды',
    botName: 'НапоминалкаBot',
    botText: 'Напоминание: не забудьте обновить статусы по задачам и попить воды!',
    newYearText: 'С наступающим 2026 годом! Надеюсь, в новом году без багов на проде',
  },
  en: {
    chatName: 'Three in a Boat, Not Counting the Deadline',
    boldWords: ['great!', 'urgent', 'definitely', 'for sure'],
    forwardSnippets: [
      'exclusive investments startup round cryptocurrency blockchain market cap',
      'breaking news analytics forecast quotes inflation exchange dividends',
      'mega sale promo code delivery coupon cashback',
    ],
    channelName: 'News of the Day and Trends',
    botName: 'ReminderBot',
    botText: 'Reminder: do not forget to update your task statuses and drink some water!',
    newYearText: 'Happy 2026! Hoping for a bug-free prod this year',
  },
  uk: {
    chatName: 'Троє в човні, не рахуючи дедлайну',
    boldWords: ['супер!', 'терміново', "обов'язково", 'точно!'],
    forwardSnippets: [
      'ексклюзив інвестиції стартап раунд криптовалюта блокчейн капіталізація',
      'термінова новина аналітика прогноз котирування інфляція біржа дивіденди',
      'мегазнижка промокод розпродаж доставка купон кешбек',
    ],
    channelName: 'Новини дня та тренди',
    botName: 'НагадувалкаBot',
    botText: 'Нагадування: не забудьте оновити статуси за завданнями та випити води!',
    newYearText: 'З прийдешнім 2026 роком! Сподіваюся, у новому році без багів на проді',
  },
} as const;

const REACTION_POOL = ['🔥', '😂', '❤️', '👍', '🤯', '👏', '😭', '🥰'];
const TEXT_EMOJIS = ['😂', '🔥', '😎', '✨', '🫠', '💀', '❤️', '☕', '🥲', '🫡'];

function buildDemoText(rng: () => number, persona: DemoPersona, boldWords: readonly string[]): TelegramText {
  const w1 = pick(rng, persona.signatureWords);
  const w2 = pick(rng, persona.signatureWords.filter((w) => w !== w1));
  const raw = pick(rng, persona.templates).replace('{w1}', w1).replace('{w2}', w2);

  // Mix plain strings and Telegram rich entity arrays
  const roll = rng();
  if (roll < 0.14) {
    return [
      raw + ' ',
      { type: 'bold', text: pick(rng, boldWords) },
      ' ',
      { type: 'link', text: 'https://example.org/demo-link' },
    ];
  }
  if (roll < 0.34) {
    return `${raw} ${pick(rng, TEXT_EMOJIS)}`;
  }
  return raw;
}

function buildReactions(rng: () => number, forceHigh = false) {
  const roll = rng();
  if (!forceHigh && roll > 0.24) return undefined;
  const countTypes = forceHigh ? 3 : roll < 0.04 ? 2 : 1;
  const reactions = [];
  const used = new Set<string>();
  for (let i = 0; i < countTypes; i++) {
    const emoji = pick(rng, REACTION_POOL);
    if (used.has(emoji)) continue;
    used.add(emoji);
    reactions.push({
      type: 'emoji',
      count: forceHigh ? 3 + Math.floor(rng() * 5) : 1 + Math.floor(rng() * 4),
      emoji,
    });
  }
  if (rng() < 0.08) {
    reactions.push({ type: 'custom_emoji', count: 1, document_id: '5309929291990650011' });
  }
  return reactions;
}

export function generateDemoChatExport(seed = 20260401, locale: SupportedLocale = 'ru'): RawTelegramExport {
  const personas = locale === 'en' ? PERSONAS_EN : locale === 'uk' ? PERSONAS_UK : PERSONAS;
  const personaById = new Map(personas.map((p) => [p.id, p]));
  const strings = DEMO_STRINGS[locale];
  const rng = createRng(seed);
  const messages: RawTelegramMessage[] = [];
  let nextId = 100;

  // Add a few 2025 messages to verify year filtering defaults cleanly to 2026
  const late2025 = [
    '2025-12-29T21:14:00',
    '2025-12-30T11:32:00',
    '2025-12-31T23:55:10',
  ];
  for (const iso of late2025) {
    const persona = pick(rng, personas.slice(0, 4));
    const ms = Date.parse(`${iso}Z`);
    messages.push({
      id: nextId++,
      type: 'message',
      date: iso,
      date_unixtime: String(Math.floor(ms / 1000)),
      from: persona.name,
      from_id: persona.id,
      text: strings.newYearText,
    });
  }

  // Service messages that MUST be skipped
  messages.push({
    id: nextId++,
    type: 'service',
    date: '2026-01-01T00:00:05',
    date_unixtime: String(Math.floor(Date.parse('2026-01-01T00:00:05Z') / 1000)),
    actor: personaById.get('user1001')!.name,
    actor_id: 'user1001',
    action: 'pin_message',
  });

  const weightedPool: DemoPersona[] = [];
  for (const p of personas) {
    for (let i = 0; i < p.weight; i++) weightedPool.push(p);
  }

  const recentIdsByAuthor = new Map<string, number[]>();
  const yearStart = Date.UTC(2026, 0, 1, 0, 0, 0);
  const totalDays = 350; // Jan 1 – Dec 16, 2026 (matches pre-New Year wrapped season)
  const craziestDateIdx = 225; // 2026-08-14 — peak meltdown / trip day!

  for (let dayOffset = 0; dayOffset < totalDays; dayOffset++) {
    const dayDate = new Date(yearStart + dayOffset * 86400 * 1000);
    const weekday = dayDate.getUTCDay(); // 0 Sun..6 Sat
    const isCraziest = dayOffset === craziestDateIdx;

    // Create occasional silent days so "chat reviver" & "ignored" stories shine clearly
    const isSilentDay = !isCraziest && rng() < 0.085;
    if (isSilentDay) continue;

    // Regular day volume varies organically with weekends & seasonal bumps
    let dailyCount: number;
    if (isCraziest) {
      dailyCount = 158;
    } else if (weekday === 5 || weekday === 6) {
      dailyCount = 7 + Math.floor(rng() * 14);
    } else {
      dailyCount = 4 + Math.floor(rng() * 10);
    }

    // Build sorted timestamps within the day
    const dayStamps: Array<{ hour: number; minute: number; second: number; persona: DemoPersona; isRevive?: boolean }> = [];

    // Check if previous day was silent — make Katya revive the chat frequently!
    const prevWasQuiet = dayOffset > 0 && rng() < 0.35;
    for (let m = 0; m < dailyCount; m++) {
      let persona: DemoPersona;
      if (isCraziest && m === 40) {
        persona = personas[1]; // Dima causes outage drama
      } else if (m === 0 && prevWasQuiet && rng() < 0.55) {
        persona = personas[3]; // Katya frequently revives after quiet gaps
      } else {
        persona = pick(rng, weightedPool);
      }

      const hour = isCraziest
        ? 10 + Math.floor(rng() * 13)
        : pick(rng, persona.hours);
      const minute = Math.floor(rng() * 60);
      const second = Math.floor(rng() * 60);
      dayStamps.push({ hour, minute, second, persona });
    }

    dayStamps.sort(
      (a, b) => a.hour * 3600 + a.minute * 60 + a.second - (b.hour * 3600 + b.minute * 60 + b.second)
    );

    for (const slot of dayStamps) {
      const { persona, hour, minute, second } = slot;
      const d = new Date(yearStart + dayOffset * 86400 * 1000);
      d.setUTCHours(hour, minute, second, 0);
      const msgId = nextId++;

      const roll = rng();
      const baseMsg: RawTelegramMessage = {
        id: msgId,
        type: 'message',
        date: formatLocalIso(d),
        date_unixtime: String(Math.floor(d.getTime() / 1000)),
        from: persona.name,
        from_id: persona.id,
      };

      // Attach reply occasionally based on persona affinities
      if (rng() < 0.34) {
        const targetId = pick(rng, persona.preferredReplyTargets);
        const candidates = recentIdsByAuthor.get(targetId);
        if (candidates && candidates.length > 0) {
          baseMsg.reply_to_message_id = pick(rng, candidates.slice(-6));
        }
      }

      if (roll < persona.forwardChance) {
        baseMsg.forwarded_from = strings.channelName;
        baseMsg.text = pick(rng, strings.forwardSnippets);
      } else if (roll < persona.forwardChance + persona.stickerChance) {
        baseMsg.media_type = 'sticker';
        baseMsg.sticker_emoji = pick(rng, persona.stickers);
        baseMsg.text = '';
      } else if (roll < persona.forwardChance + persona.stickerChance + persona.voiceChance) {
        baseMsg.media_type = 'voice_message';
        baseMsg.duration_seconds = 14 + Math.floor(rng() * 145);
        baseMsg.text = '';
      } else if (
        roll <
        persona.forwardChance +
          persona.stickerChance +
          persona.voiceChance +
          persona.videoNoteChance
      ) {
        baseMsg.media_type = 'video_message';
        baseMsg.duration_seconds = 9 + Math.floor(rng() * 51);
        baseMsg.text = '';
      } else if (
        roll <
        persona.forwardChance +
          persona.stickerChance +
          persona.voiceChance +
          persona.videoNoteChance +
          persona.photoChance
      ) {
        baseMsg.photo = '(File not included. Change data exporting settings to download.)';
        baseMsg.text = buildDemoText(rng, persona, strings.boldWords);
      } else {
        baseMsg.text = buildDemoText(rng, persona, strings.boldWords);
      }

      const reactions = buildReactions(rng, isCraziest && rng() < 0.25);
      if (reactions && reactions.length > 0) {
        baseMsg.reactions = reactions;
      }

      messages.push(baseMsg);

      const list = recentIdsByAuthor.get(persona.id) ?? [];
      list.push(msgId);
      if (list.length > 20) list.shift();
      recentIdsByAuthor.set(persona.id, list);
    }

    // Add occasional Sasha unanswered message right before bedtime gap (guaranteed >= 7h quiet!)
    if (!isCraziest && rng() < 0.26) {
      const sasha = personas[6];
      const d = new Date(yearStart + dayOffset * 86400 * 1000);
      d.setUTCHours(23, 48 + Math.floor(rng() * 10), Math.floor(rng() * 60), 0);
      messages.push({
        id: nextId++,
        type: 'message',
        date: formatLocalIso(d),
        date_unixtime: String(Math.floor(d.getTime() / 1000)),
        from: sasha.name,
        from_id: sasha.id,
        text: pick(rng, sasha.templates)
          .replace('{w1}', pick(rng, sasha.signatureWords))
          .replace('{w2}', pick(rng, sasha.signatureWords)),
      });
    }

    // Add bot reminder every few days (detectable & toggleable on Setup screen)
    if (dayOffset % 6 === 0) {
      const d = new Date(yearStart + dayOffset * 86400 * 1000);
      d.setUTCHours(10, 0, 0, 0);
      messages.push({
        id: nextId++,
        type: 'message',
        date: formatLocalIso(d),
        date_unixtime: String(Math.floor(d.getTime() / 1000)),
        from: strings.botName,
        from_id: 'user9999',
        text: strings.botText,
      });
    }

    // Add occasional service message
    if (dayOffset % 29 === 0 && dayOffset > 0) {
      const d = new Date(yearStart + dayOffset * 86400 * 1000);
      d.setUTCHours(12, 5, 0, 0);
      messages.push({
        id: nextId++,
        type: 'service',
        date: formatLocalIso(d),
        date_unixtime: String(Math.floor(d.getTime() / 1000)),
        actor: personaById.get('user1003')!.name,
        actor_id: 'user1003',
        action: 'edit_group_title',
      });
    }
  }

  // Ensure monotonic sort by unixtime across the export
  messages.sort((a, b) => Number(a.date_unixtime ?? 0) - Number(b.date_unixtime ?? 0));

  // Add one iconic longest voice note by Dima on craziest day
  messages.push({
    id: nextId++,
    type: 'message',
    date: '2026-08-14T22:18:00',
    date_unixtime: String(Math.floor(Date.parse('2026-08-14T22:18:00Z') / 1000)),
    from: personaById.get('user1002')!.name,
    from_id: 'user1002',
    media_type: 'voice_message',
    duration_seconds: 347,
    text: '',
    reactions: [
      { type: 'emoji', count: 5, emoji: '💀' },
      { type: 'emoji', count: 3, emoji: '😂' },
      { type: 'emoji', count: 2, emoji: '🤯' },
    ],
  });

  // Final sort
  messages.sort((a, b) => Number(a.date_unixtime ?? 0) - Number(b.date_unixtime ?? 0));

  return {
    name: strings.chatName,
    type: 'private_supergroup',
    id: 202600042,
    messages,
  };
}

export function generateDemoChatJson(seed = 20260401, locale: SupportedLocale = 'ru'): string {
  return JSON.stringify(generateDemoChatExport(seed, locale));
}
