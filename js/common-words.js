// A small curated core lexicon for the directions the 45,900-headword
// dictionary handles less naturally: English->Korean single words, and
// common Korean verbs/nouns that make sentence output read like English.
// The dictionary remains the authority for everything else.

export const COMMON_WORDS = [
  // nouns
  ["학교", "school", "noun"], ["회사", "company", "noun"], ["집", "house", "noun"], ["사람", "person", "noun"],
  ["친구", "friend", "noun"], ["가족", "family", "noun"], ["학생", "student", "noun"], ["선생님", "teacher", "noun"],
  ["책", "book", "noun"], ["물", "water", "noun"], ["밥", "rice", "noun"], ["커피", "coffee", "noun"],
  ["차", "tea", "noun"], ["빵", "bread", "noun"], ["고기", "meat", "noun"], ["음식", "food", "noun"],
  ["가게", "store", "noun"], ["시장", "market", "noun"], ["지하철", "subway", "noun"], ["버스", "bus", "noun"],
  ["기차", "train", "noun"], ["비행기", "airplane", "noun"], ["호텔", "hotel", "noun"], ["방", "room", "noun"],
  ["문", "door", "noun"], ["창문", "window", "noun"], ["컴퓨터", "computer", "noun"], ["휴대폰", "phone", "noun"],
  ["이름", "name", "noun"], ["나이", "age", "noun"], ["나라", "country", "noun"], ["한국", "Korea", "noun"],
  ["서울", "Seoul", "noun"], ["돈", "money", "noun"], ["가격", "price", "noun"], ["시간", "time", "noun"],
  ["오늘", "today", "noun"], ["내일", "tomorrow", "noun"], ["어제", "yesterday", "noun"], ["아침", "morning", "noun"],
  ["점심", "lunch", "noun"], ["저녁", "dinner", "noun"], ["주말", "weekend", "noun"], ["날씨", "weather", "noun"],
  ["하늘", "sky", "noun"], ["바다", "sea", "noun"], ["산", "mountain", "noun"], ["나무", "tree", "noun"],
  ["강아지", "puppy", "noun"], ["고양이", "cat", "noun"], ["노래", "song", "noun"], ["영화", "movie", "noun"],
  ["운동", "exercise", "noun"], ["축구", "soccer", "noun"], ["영어", "English", "noun"], ["편지", "letter", "noun"],
  ["이메일", "email", "noun"], ["질문", "question", "noun"], ["대답", "answer", "noun"], ["문제", "problem", "noun"],
  ["일", "work", "noun"], ["직장", "office", "noun"], ["학교", "school", "noun"], ["의사", "doctor", "noun"],
  ["사랑하다", "love", "verb"], ["사랑", "love", "noun"], ["비", "rain", "noun"],
  ["사람들", "people", "noun"], ["비싸다", "expensive", "adj"], ["한국어", "Korean", "noun"], ["카페", "cafe", "noun"],
  ["주스", "juice", "noun"], ["우유", "milk", "noun"], ["계란", "egg", "noun"], ["면", "noodle", "noun"],
  ["국수", "noodles", "noun"], ["사과", "apple", "noun"], ["바나나", "banana", "noun"], ["수박", "watermelon", "noun"],
  ["의자", "chair", "noun"], ["테이블", "table", "noun"], ["가방", "bag", "noun"], ["옷", "clothes", "noun"],
  ["신발", "shoes", "noun"], ["돈", "money", "noun"], ["카드", "card", "noun"], ["지도", "map", "noun"],
  ["사진", "photo", "noun"], ["음악", "music", "noun"], ["미술", "art", "noun"], ["수학", "math", "noun"],

  // verbs (dictionary form)
  ["가다", "go", "verb"], ["오다", "come", "verb"], ["먹다", "eat", "verb"], ["마시다", "drink", "verb"],
  ["자다", "sleep", "verb"], ["일어나다", "wake up", "verb"], ["보다", "see", "verb"], ["만나다", "meet", "verb"],
  ["하다", "do", "verb"], ["공부하다", "study", "verb"], ["일하다", "work", "verb"], ["사다", "buy", "verb"],
  ["팔다", "sell", "verb"], ["주다", "give", "verb"], ["받다", "receive", "verb"], ["만들다", "make", "verb"],
  ["듣다", "listen", "verb"], ["말하다", "speak", "verb"], ["생각하다", "think", "verb"], ["원하다", "want", "verb"],
  ["좋아하다", "like", "verb"], ["싫어하다", "dislike", "verb"], ["배우다", "learn", "verb"], ["가르치다", "teach", "verb"],
  ["여행하다", "travel", "verb"], ["걷다", "walk", "verb"], ["뛰다", "run", "verb"], ["타다", "ride", "verb"],
  ["내리다", "get off", "verb"], ["열다", "open", "verb"], ["닫다", "close", "verb"], ["씻다", "wash", "verb"],
  ["입다", "wear", "verb"], ["벗다", "take off", "verb"], ["살다", "live", "verb"], ["죽다", "die", "verb"],
  ["시작하다", "start", "verb"], ["끝나다", "end", "verb"], ["찾다", "find", "verb"], ["잃다", "lose", "verb"],
  ["돕다", "help", "verb"], ["쉬다", "rest", "verb"], ["기다리다", "wait", "verb"], ["웃다", "laugh", "verb"],
  ["울다", "cry", "verb"], ["쓰다", "write", "verb"], ["읽다", "read", "verb"], ["듣다", "hear", "verb"],
  ["알다", "know", "verb"], ["모르다", "not know", "verb"], ["있다", "have", "verb"], ["없다", "not have", "verb"],

  // adjectives (dictionary form)
  ["좋다", "good", "adj"], ["나쁘다", "bad", "adj"], ["크다", "big", "adj"], ["작다", "small", "adj"],
  ["많다", "many", "adj"], ["적다", "few", "adj"], ["쉽다", "easy", "adj"], ["어렵다", "difficult", "adj"],
  ["맛있다", "delicious", "adj"], ["맛없다", "not delicious", "adj"], ["예쁘다", "pretty", "adj"],
  ["싶다", "want", "adj"],
  ["귀엽다", "cute", "adj"], ["춥다", "cold", "adj"], ["덥다", "hot", "adj"], ["재미있다", "fun", "adj"],
  ["피곤하다", "tired", "adj"], ["바쁘다", "busy", "adj"], ["조용하다", "quiet", "adj"], ["비싼", "expensive", "adj"],
  ["싸다", "cheap", "adj"], ["새롭다", "new", "adj"], ["오래되다", "old", "adj"], ["빠르다", "fast", "adj"],
  ["느리다", "slow", "adj"], ["무섭다", "scary", "adj"], ["무섭다", "scary", "adj"], ["즐겁다", "funny", "adj"],

  // pronouns / adverbs / places
  ["나", "I", "pronoun"], ["저", "I", "pronoun"], ["우리", "we", "pronoun"], ["너", "you", "pronoun"],
  ["그", "he", "pronoun"], ["그녀", "she", "pronoun"], ["이것", "this", "pronoun"], ["그것", "that", "pronoun"],
  ["누구", "who", "pronoun"], ["무엇", "what", "pronoun"], ["어디", "where", "pronoun"], ["언제", "when", "pronoun"],
  ["왜", "why", "pronoun"], ["어떻게", "how", "pronoun"], ["정말", "really", "adverb"], ["아주", "very", "adverb"],
  ["많이", "a lot", "adverb"], ["조금", "a little", "adverb"], ["아직", "still", "adverb"], ["이미", "already", "adverb"],
  ["항상", "always", "adverb"], ["가끔", "sometimes", "adverb"], ["빨리", "quickly", "adverb"],
  ["천천히", "slowly", "adverb"], ["여기", "here", "adverb"], ["거기", "there", "adverb"], ["저기", "over there", "adverb"],
  ["이제", "now", "adverb"], ["다시", "again", "adverb"], ["같이", "together", "adverb"], ["혼자", "alone", "adverb"],
];

const koToEn = new Map();
const enToKo = new Map();

for (const [ko, en, pos] of COMMON_WORDS) {
  if (!koToEn.has(ko)) koToEn.set(ko, { ko, en, pos });
  if (!enToKo.has(en.toLowerCase())) enToKo.set(en.toLowerCase(), { ko, pos });
}

export function commonKo(word) {
  return koToEn.get(String(word || "").trim()) || null;
}

export function commonEn(word) {
  return enToKo.get(String(word || "").trim().toLowerCase()) || null;
}

// Standalone verb stems (가, 먹, 읽) are common in sentences and in
// conjugated forms. Map the stem back to its dictionary lemma so the
// analyzer can prefer the verb over an obscure homonym noun.
export const COMMON_VERB_STEMS = new Map([
  ["가", "가다"], ["오", "오다"], ["먹", "먹다"], ["마", "마시다"], ["자", "자다"],
  ["보", "보다"], ["만", "만나다"], ["하", "하다"], ["공부하", "공부하다"],
  ["일", "일하다"], ["사", "사다"], ["팔", "팔다"], ["주", "주다"], ["받", "받다"],
  ["듣", "듣다"], ["말", "말하다"], ["생각", "생각하다"], ["원", "원하다"],
  ["좋아", "좋아하다"], ["싫어하", "싫어하다"], ["배우", "배우다"], ["가르", "가르치다"],
  ["여행", "여행하다"], ["걷", "걷다"], ["뛰", "뛰다"], ["타", "타다"], ["내리", "내리다"],
  ["열", "열다"], ["닫", "닫다"], ["씻", "씻다"], ["입", "입다"], ["벗", "벗다"],
  ["살", "살다"], ["시작", "시작하다"], ["끝", "끝나다"], ["찾", "찾다"], ["잃", "잃다"],
  ["돕", "돕다"], ["기다리", "기다리다"], ["웃", "웃다"], ["울", "울다"], ["쓰", "쓰다"],
  ["읽", "읽다"], ["알", "알다"], ["있", "있다"], ["없", "없다"],
  ["좋", "좋다"], ["나쁘", "나쁘다"], ["크", "크다"], ["작", "작다"], ["많", "많다"],
  ["적", "적다"], ["어렵", "어렵다"], ["쉽", "쉽다"], ["맛있", "맛있다"],
  ["예쁘", "예쁘다"], ["귀엽", "귀엽다"], ["춥", "춥다"], ["덥", "덥다"],
  ["피곤", "피곤하다"], ["바쁘", "바쁘다"], ["조용", "조용하다"], ["빠르", "빠르다"],
  ["느리", "느리다"], ["무섭", "무섭다"], ["즐겁", "즐겁다"], ["싶", "싶다"],
  ["비싸", "비싸다"],
]);

export function commonVerbStem(stem) {
  const lemma = COMMON_VERB_STEMS.get(String(stem || ""));
  if (!lemma) return null;
  const found = koToEn.get(lemma);
  return found ? { ko: lemma, en: found.en, pos: found.pos } : null;
}