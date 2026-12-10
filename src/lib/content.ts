import type { Tone } from "./types";

export type Mood = "missed" | "overdue" | "idle" | "early" | "progress" | "full" | "hard";

/** What Sensei says. {task} {time} {hour} {next} {nextTask} {done} {total} {name} are filled in. */
export const LINES: Record<Tone, Record<Mood, string[]>> = {
  soft: {
    missed: [
      "Yesterday slipped. That's fine. Today is the one that counts, so start with Anki.",
      "One missed day. Don't make it two. Ten cards, right now.",
    ],
    overdue: ["{task} is running late. Ten minutes is better than zero.", "There's still time for {task}. Start small."],
    idle: ["Nothing ticked yet. Open Anki and do the first ten cards.", "Easy start: one task, then see how you feel."],
    early: ["Morning, {name}. The first block starts at {next}.", "Quiet hours are the best hours. {next} is first."],
    progress: ["{done} of {total} done. Keep the chain going.", "Nice pace. Next up: {nextTask}."],
    full: ["Every task done. Rest well, you earned it.", "A full day. This is how odds get beaten."],
    hard: ["Hard day. Anki and fifteen minutes. That's enough, and it still counts.", "Small is fine today. Just don't make it zero."],
  },
  tough: {
    missed: [
      "Yesterday you skipped Anki. The cards didn't skip you. −30.",
      "Zero reviews yesterday. Your future N4 certificate just flinched.",
      "One missed day is a slip. Two is a habit. Today decides which one you are.",
      "You said you'd beat the odds. The odds took yesterday off too, and they're winning.",
    ],
    overdue: [
      "{task} was due a while ago. It's still waiting. So is N4. So is the job.",
      "The clock says {task} should be done. The checkbox disagrees.",
      "You had one job at {time}: {task}. Go.",
    ],
    idle: [
      "It's {hour} and today's score is zero. Interesting strategy.",
      "Nothing ticked yet. N4 isn't a vibe, it's reps. So is the job.",
      "Your Anki deck is sitting there, judging you. Open it.",
    ],
    early: ["Up early, {name}? Good. {next} is waiting. Don't let the morning leak away.", "First block at {next}. Phone down. Gym bag, then Minna."],
    progress: ["{done}/{total}. Decent. Decent doesn't pass N4 or land a job. Next: {nextTask}.", "Momentum's real. Don't waste it. {nextTask} is next."],
    full: ["Full day. That's exactly how you beat the odds.", "Every task done. July-you says thank you.", "Clean sweep. Stack another one tomorrow."],
    hard: ["Hard day, fine. Anki plus fifteen minutes. No excuses on the minimum.", "Minimum mode. Use it when you need it, not when you feel lazy."],
  },
  savage: {
    missed: [
      "Yesterday: zero Anki. Even Minna no Nihongo's Mike Miller is embarrassed for you.",
      "You skipped. The JLPT won't skip you. Get up.",
      "You said 'N4 by July and a job in security' and then took the day off. Delusion isn't a study method.",
      "Your streak died yesterday and you didn't even show up to the funeral.",
    ],
    overdue: [
      "{task} is overdue and you're reading this instead? Close it and study.",
      "Imagine telling July-you that you skipped {task} for… what, exactly?",
      "{task}, overdue. The kanji are laughing at you. 笑.",
    ],
    idle: [
      "Zero tasks. Your Anki deck filed a missing person report.",
      "You woke up at 5 for this? Zero ticks. Unreal.",
      "It's {hour}. A goldfish has studied more Japanese than you today.",
    ],
    early: ["{next}. First block. If you're scrolling instead, I'll know.", "The morning is free real estate and you're about to waste it. Don't."],
    progress: ["{done}/{total}. Cute. Now finish it. {nextTask}, go.", "Halfway effort gets halfway results. {nextTask} is next."],
    full: ["Okay. Full day. I'm almost impressed. Do it again tomorrow.", "Every task done. Who are you and what did you do with the slacker?"],
    hard: ["Hard day mode. Fifteen minutes. If you can't do fifteen minutes, that's not a hard day, that's a choice.", "Minimum set unlocked. Don't get comfortable here."],
  },
};

/** Lesson nags. {lesson} {book} {step} {ago} {behind} are filled in. */
export const BOOK_LINES: Record<Tone, { stalled: string[]; behind: string[] }> = {
  soft: {
    stalled: ["{book} Lesson {lesson}: the {step} is next. That's the part that makes it stick."],
    behind: ["You're {behind} behind the plan. One extra lesson this week closes the gap."],
  },
  tough: {
    stalled: [
      "{book} Lesson {lesson}: last touched {ago}. The {step} won't do itself.",
      "Reading isn't learning. {book} Lesson {lesson} still needs the {step}.",
    ],
    behind: ["{behind} behind plan. July doesn't move, so you have to."],
  },
  savage: {
    stalled: [
      "You started {book} Lesson {lesson} {ago} and then ghosted the {step}. It noticed.",
      "{book} Lesson {lesson}, {step}: untouched since {ago}. Are you studying Japanese or collecting open tabs?",
    ],
    behind: ["{behind} behind plan. At this rate you'll pass N4 around 2031."],
  },
};

export const PRAISE = [
  "+{pts}. Nice.",
  "+{pts}. That's how it's done.",
  "+{pts}. One step closer to N4.",
  "+{pts}. 素晴らしい!",
  "+{pts}. Keep stacking.",
  "+{pts}. よくできました。",
];

export const LESSON_PRAISE = [
  "{unit} {lesson} mastered. +{pts}.",
  "{unit} {lesson}: every step done. +{pts}. That's real progress.",
  "Another one down. {unit} {lesson}, +{pts}.",
];

export const UNDO_LINES = ["Unticked. Honesty respected. Points returned.", "Unticked. At least you're honest."];

export function fillLine(line: string, vars: Record<string, string | number>): string {
  return line.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export function seeded(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Kanji of the day: [kanji, on, kun, meaning, word, reading, word meaning]. N5 first, then N4. */
export type Kanji = [string, string, string, string, string, string, string];
export const KANJI: Kanji[] = [
  ["一", "イチ・イツ", "ひと(つ)", "one", "一人", "ひとり", "one person"],
  ["二", "ニ", "ふた(つ)", "two", "二日", "ふつか", "the 2nd; two days"],
  ["三", "サン", "みっ(つ)", "three", "三月", "さんがつ", "March"],
  ["四", "シ", "よ・よん・よっ(つ)", "four", "四時", "よじ", "four o'clock"],
  ["五", "ゴ", "いつ(つ)", "five", "五分", "ごふん", "five minutes"],
  ["六", "ロク", "むっ(つ)", "six", "六百", "ろっぴゃく", "six hundred"],
  ["七", "シチ", "なな(つ)", "seven", "七時", "しちじ", "seven o'clock"],
  ["八", "ハチ", "やっ(つ)", "eight", "八日", "ようか", "the 8th; eight days"],
  ["九", "キュウ・ク", "ここの(つ)", "nine", "九月", "くがつ", "September"],
  ["十", "ジュウ", "とお", "ten", "十日", "とおか", "the 10th; ten days"],
  ["百", "ヒャク", "", "hundred", "三百", "さんびゃく", "three hundred"],
  ["千", "セン", "ち", "thousand", "千円", "せんえん", "1,000 yen"],
  ["万", "マン", "", "ten thousand", "一万", "いちまん", "10,000"],
  ["円", "エン", "まる(い)", "yen; circle", "百円", "ひゃくえん", "100 yen"],
  ["日", "ニチ・ジツ", "ひ・か", "day; sun", "毎日", "まいにち", "every day"],
  ["月", "ゲツ・ガツ", "つき", "month; moon", "月曜日", "げつようび", "Monday"],
  ["火", "カ", "ひ", "fire", "火曜日", "かようび", "Tuesday"],
  ["水", "スイ", "みず", "water", "水曜日", "すいようび", "Wednesday"],
  ["木", "モク・ボク", "き", "tree", "木曜日", "もくようび", "Thursday"],
  ["金", "キン・コン", "かね", "gold; money", "お金", "おかね", "money"],
  ["土", "ド・ト", "つち", "earth; soil", "土曜日", "どようび", "Saturday"],
  ["年", "ネン", "とし", "year", "今年", "ことし", "this year"],
  ["時", "ジ", "とき", "time; hour", "時間", "じかん", "time"],
  ["分", "ブン・フン", "わ(かる)", "minute; part; understand", "分かる", "わかる", "to understand"],
  ["半", "ハン", "なか(ば)", "half", "半分", "はんぶん", "half"],
  ["今", "コン", "いま", "now", "今日", "きょう", "today"],
  ["何", "カ", "なに・なん", "what", "何人", "なんにん", "how many people"],
  ["人", "ジン・ニン", "ひと", "person", "日本人", "にほんじん", "Japanese person"],
  ["男", "ダン・ナン", "おとこ", "man", "男の子", "おとこのこ", "boy"],
  ["女", "ジョ・ニョ", "おんな", "woman", "女の人", "おんなのひと", "woman"],
  ["子", "シ", "こ", "child", "子ども", "こども", "child"],
  ["父", "フ", "ちち", "father", "お父さん", "おとうさん", "father"],
  ["母", "ボ", "はは", "mother", "お母さん", "おかあさん", "mother"],
  ["友", "ユウ", "とも", "friend", "友達", "ともだち", "friend"],
  ["先", "セン", "さき", "ahead; previous", "先週", "せんしゅう", "last week"],
  ["生", "セイ・ショウ", "い(きる)・う(まれる)", "life; birth", "先生", "せんせい", "teacher"],
  ["学", "ガク", "まな(ぶ)", "study", "学生", "がくせい", "student"],
  ["校", "コウ", "", "school", "学校", "がっこう", "school"],
  ["名", "メイ・ミョウ", "な", "name", "名前", "なまえ", "name"],
  ["前", "ゼン", "まえ", "before; front", "午前", "ごぜん", "a.m."],
  ["後", "ゴ・コウ", "うし(ろ)・あと", "after; behind", "午後", "ごご", "p.m."],
  ["上", "ジョウ", "うえ・あ(げる)", "up; above", "上手", "じょうず", "skilful"],
  ["下", "カ・ゲ", "した・さ(がる)", "down; below", "地下鉄", "ちかてつ", "subway"],
  ["中", "チュウ", "なか", "middle; inside", "中国", "ちゅうごく", "China"],
  ["外", "ガイ", "そと", "outside", "外国", "がいこく", "foreign country"],
  ["右", "ウ・ユウ", "みぎ", "right", "右手", "みぎて", "right hand"],
  ["左", "サ", "ひだり", "left", "左側", "ひだりがわ", "left side"],
  ["東", "トウ", "ひがし", "east", "東京", "とうきょう", "Tokyo"],
  ["西", "セイ・サイ", "にし", "west", "関西", "かんさい", "Kansai region"],
  ["南", "ナン", "みなみ", "south", "南口", "みなみぐち", "south exit"],
  ["北", "ホク", "きた", "north", "北海道", "ほっかいどう", "Hokkaido"],
  ["山", "サン", "やま", "mountain", "富士山", "ふじさん", "Mount Fuji"],
  ["川", "セン", "かわ", "river", "小川", "おがわ", "stream"],
  ["天", "テン", "あめ", "heaven; sky", "天気", "てんき", "weather"],
  ["気", "キ・ケ", "", "spirit; air", "元気", "げんき", "healthy; energetic"],
  ["雨", "ウ", "あめ", "rain", "大雨", "おおあめ", "heavy rain"],
  ["花", "カ", "はな", "flower", "花見", "はなみ", "flower viewing"],
  ["大", "ダイ・タイ", "おお(きい)", "big", "大学", "だいがく", "university"],
  ["小", "ショウ", "ちい(さい)・こ", "small", "小学校", "しょうがっこう", "elementary school"],
  ["長", "チョウ", "なが(い)", "long; leader", "社長", "しゃちょう", "company president"],
  ["高", "コウ", "たか(い)", "high; expensive", "高校", "こうこう", "high school"],
  ["安", "アン", "やす(い)", "cheap; peaceful", "安心", "あんしん", "relief"],
  ["白", "ハク", "しろ(い)", "white", "面白い", "おもしろい", "interesting"],
  ["新", "シン", "あたら(しい)", "new", "新聞", "しんぶん", "newspaper"],
  ["古", "コ", "ふる(い)", "old", "中古", "ちゅうこ", "second-hand"],
  ["目", "モク", "め", "eye", "目指す", "めざす", "to aim for"],
  ["口", "コウ", "くち", "mouth", "人口", "じんこう", "population"],
  ["手", "シュ", "て", "hand", "手紙", "てがみ", "letter"],
  ["足", "ソク", "あし・た(りる)", "foot; enough", "足りる", "たりる", "to be enough"],
  ["見", "ケン", "み(る)", "see", "見学", "けんがく", "study visit"],
  ["聞", "ブン", "き(く)", "hear; ask", "聞こえる", "きこえる", "to be audible"],
  ["言", "ゲン・ゴン", "い(う)", "say", "言葉", "ことば", "word"],
  ["話", "ワ", "はな(す)・はなし", "talk", "電話", "でんわ", "telephone"],
  ["読", "ドク", "よ(む)", "read", "読書", "どくしょ", "reading"],
  ["書", "ショ", "か(く)", "write", "辞書", "じしょ", "dictionary"],
  ["食", "ショク", "た(べる)", "eat", "食堂", "しょくどう", "cafeteria"],
  ["飲", "イン", "の(む)", "drink", "飲み物", "のみもの", "a drink"],
  ["買", "バイ", "か(う)", "buy", "買い物", "かいもの", "shopping"],
  ["来", "ライ", "く(る)", "come", "来週", "らいしゅう", "next week"],
  ["行", "コウ・ギョウ", "い(く)", "go", "銀行", "ぎんこう", "bank"],
  ["出", "シュツ", "で(る)・だ(す)", "exit; take out", "出口", "でぐち", "exit"],
  ["入", "ニュウ", "はい(る)・い(れる)", "enter; put in", "入口", "いりぐち", "entrance"],
  ["休", "キュウ", "やす(む)", "rest", "休み", "やすみ", "holiday; break"],
  ["会", "カイ", "あ(う)", "meet", "会社", "かいしゃ", "company"],
  ["社", "シャ", "やしろ", "company; shrine", "社会", "しゃかい", "society"],
  ["国", "コク", "くに", "country", "国語", "こくご", "national language"],
  ["語", "ゴ", "かた(る)", "language; word", "英語", "えいご", "English"],
  ["車", "シャ", "くるま", "car", "電車", "でんしゃ", "train"],
  ["電", "デン", "", "electricity", "電気", "でんき", "electricity; light"],
  ["駅", "エキ", "", "station", "駅前", "えきまえ", "in front of the station"],
  ["道", "ドウ", "みち", "road; way", "書道", "しょどう", "calligraphy"],
  ["店", "テン", "みせ", "shop", "店員", "てんいん", "shop assistant"],
  ["毎", "マイ", "", "every", "毎朝", "まいあさ", "every morning"],
  ["週", "シュウ", "", "week", "週末", "しゅうまつ", "weekend"],
  ["午", "ゴ", "", "noon", "正午", "しょうご", "noon"],
  ["間", "カン・ケン", "あいだ・ま", "interval; between", "人間", "にんげん", "human being"],
  // N4
  ["朝", "チョウ", "あさ", "morning", "朝ご飯", "あさごはん", "breakfast"],
  ["昼", "チュウ", "ひる", "noon; daytime", "昼休み", "ひるやすみ", "lunch break"],
  ["夜", "ヤ", "よる", "night", "今夜", "こんや", "tonight"],
  ["晩", "バン", "", "evening", "今晩", "こんばん", "this evening"],
  ["早", "ソウ", "はや(い)", "early; fast", "早口", "はやくち", "fast talking"],
  ["急", "キュウ", "いそ(ぐ)", "hurry; sudden", "急行", "きゅうこう", "express train"],
  ["始", "シ", "はじ(める)", "begin", "開始", "かいし", "start"],
  ["終", "シュウ", "お(わる)", "end", "終電", "しゅうでん", "last train"],
  ["思", "シ", "おも(う)", "think", "思い出", "おもいで", "memory"],
  ["知", "チ", "し(る)", "know", "知人", "ちじん", "acquaintance"],
  ["使", "シ", "つか(う)", "use", "大使館", "たいしかん", "embassy"],
  ["作", "サク", "つく(る)", "make", "作文", "さくぶん", "composition"],
  ["持", "ジ", "も(つ)", "hold", "気持ち", "きもち", "feeling"],
  ["待", "タイ", "ま(つ)", "wait", "期待", "きたい", "expectation"],
  ["立", "リツ", "た(つ)", "stand", "国立", "こくりつ", "national"],
  ["起", "キ", "お(きる)", "wake up; rise", "起床", "きしょう", "getting up"],
  ["寝", "シン", "ね(る)", "sleep", "寝坊", "ねぼう", "oversleeping"],
  ["教", "キョウ", "おし(える)", "teach", "教室", "きょうしつ", "classroom"],
  ["習", "シュウ", "なら(う)", "learn", "練習", "れんしゅう", "practice"],
  ["勉", "ベン", "", "effort", "勉強", "べんきょう", "study"],
  ["強", "キョウ", "つよ(い)", "strong", "強力", "きょうりょく", "powerful"],
  ["弱", "ジャク", "よわ(い)", "weak", "弱点", "じゃくてん", "weak point"],
  ["意", "イ", "", "mind; meaning", "意味", "いみ", "meaning"],
  ["味", "ミ", "あじ", "taste", "趣味", "しゅみ", "hobby"],
  ["試", "シ", "ため(す)", "try; test", "試験", "しけん", "exam"],
  ["験", "ケン", "", "test; verify", "経験", "けいけん", "experience"],
  ["問", "モン", "と(う)", "question", "問題", "もんだい", "problem"],
  ["題", "ダイ", "", "topic", "宿題", "しゅくだい", "homework"],
  ["答", "トウ", "こた(える)", "answer", "答え", "こたえ", "an answer"],
  ["質", "シツ", "", "quality", "質問", "しつもん", "question"],
  ["文", "ブン", "ふみ", "sentence; writing", "文法", "ぶんぽう", "grammar"],
  ["字", "ジ", "あざ", "character", "文字", "もじ", "letter; character"],
  ["漢", "カン", "", "China (Han)", "漢字", "かんじ", "kanji"],
  ["英", "エイ", "", "England; excellent", "英会話", "えいかいわ", "English conversation"],
  ["自", "ジ・シ", "みずか(ら)", "self", "自分", "じぶん", "oneself"],
  ["心", "シン", "こころ", "heart; mind", "心配", "しんぱい", "worry"],
  ["写", "シャ", "うつ(す)", "copy; photograph", "写真", "しゃしん", "photo"],
  ["真", "シン", "ま", "true", "真ん中", "まんなか", "right in the middle"],
  ["春", "シュン", "はる", "spring", "青春", "せいしゅん", "youth"],
  ["夏", "カ", "なつ", "summer", "夏休み", "なつやすみ", "summer holiday"],
  ["秋", "シュウ", "あき", "autumn", "秋分", "しゅうぶん", "autumn equinox"],
  ["冬", "トウ", "ふゆ", "winter", "冬休み", "ふゆやすみ", "winter holiday"],
  ["町", "チョウ", "まち", "town", "町長", "ちょうちょう", "mayor"],
  ["村", "ソン", "むら", "village", "村人", "むらびと", "villager"],
  ["旅", "リョ", "たび", "travel", "旅行", "りょこう", "trip"],
  ["力", "リョク・リキ", "ちから", "power", "努力", "どりょく", "effort"],
];

export interface Resource {
  name: string;
  type: "Textbook" | "Grammar" | "Vocab & kanji" | "Reading" | "Listening" | "Mock tests" | "Dictionary" | "Security";
  level: string;
  cost: "Free" | "Freemium" | "Paid";
  use: string;
  url?: string;
  have?: boolean;
}

export const RESOURCES: Resource[] = [
  { name: "Minna no Nihongo I (main text + workbook)", type: "Textbook", level: "N5", cost: "Paid", use: "Your spine for phase 1. Lessons 1–25", have: true },
  { name: "Minna no Nihongo II", type: "Textbook", level: "N4", cost: "Paid", use: "Phase 2, lessons 26–50. Get it before late January" },
  { name: "MNN Translation & Grammar Notes", type: "Grammar", level: "N5–N4", cost: "Paid", use: "English explanations for every lesson. Worth getting" },
  { name: "Tae Kim's Guide", type: "Grammar", level: "N5–N4", cost: "Free", use: "A second explanation when Minna is unclear", url: "https://guidetojapanese.org" },
  { name: "Bunpro", type: "Grammar", level: "N5–N3", cost: "Freemium", use: "Grammar drills with spaced review", url: "https://bunpro.jp" },
  { name: "Anki", type: "Vocab & kanji", level: "All", cost: "Free", use: "Daily reviews. Add each lesson's vocab and kanji", url: "https://apps.ankiweb.net" },
  { name: "Tango N4 deck", type: "Vocab & kanji", level: "N4", cost: "Free", use: "Vocab sweep in the review phase, after Minna" },
  { name: "WaniKani", type: "Vocab & kanji", level: "All", cost: "Freemium", use: "Optional kanji system if Anki kanji isn't sticking", url: "https://www.wanikani.com" },
  { name: "Sou Matome N4", type: "Textbook", level: "N4", cost: "Paid", use: "Optional for the review phase: short daily drills per skill" },
  { name: "JLPT sample questions", type: "Mock tests", level: "N5–N4", cost: "Free", use: "Official papers for checkpoints and mocks", url: "https://www.jlpt.jp/e/samples/sampleindex.html" },
  { name: "NHK News Web Easy", type: "Reading", level: "N4–N3", cost: "Free", use: "Daily news with furigana", url: "https://www3.nhk.or.jp/news/easy/" },
  { name: "Tadoku graded readers", type: "Reading", level: "N5–N3", cost: "Free", use: "Easy stories for extensive reading", url: "https://tadoku.org/japanese/" },
  { name: "Satori Reader", type: "Reading", level: "N4–N3", cost: "Freemium", use: "Graded stories with notes and audio", url: "https://www.satorireader.com" },
  { name: "Jisho", type: "Dictionary", level: "All", cost: "Free", use: "Word and kanji lookups", url: "https://jisho.org" },
  { name: "TryHackMe", type: "Security", level: "Beginner", cost: "Freemium", use: "Your main track: Pre Security, Cyber Security 101, then your lane's path", url: "https://tryhackme.com" },
  { name: "OverTheWire: Bandit", type: "Security", level: "Beginner", cost: "Free", use: "Linux command-line wargame. Great for rest-day practice", url: "https://overthewire.org/wargames/bandit/" },
  { name: "Professor Messer Security+", type: "Security", level: "Beginner", cost: "Free", use: "Free video course, if job posts you want ask for Security+", url: "https://www.professormesser.com" },
  { name: "LetsDefend", type: "Security", level: "SOC", cost: "Freemium", use: "SOC alert triage practice once you're on a SOC path", url: "https://letsdefend.io" },
  { name: "JLPT official site", type: "Mock tests", level: "All", cost: "Free", use: "Dates, registration and your test centre", url: "https://www.jlpt.jp/e/" },
];

export const TYPE_GLYPH: Record<Resource["type"], string> = {
  Textbook: "本", Grammar: "文", "Vocab & kanji": "字", Reading: "読", Listening: "聴", "Mock tests": "試", Dictionary: "辞", Security: "守",
};
