// Offline Korean<->English lexicon built from the National Institute of
// Korean Language's Korean Basic Dictionary (한국어기초사전).
//
// data/ko-en.json rows are [headword, pronunciation, part of speech, level,
// English gloss]. The same rows serve Korean lookup, English reverse lookup,
// and UI search. Nothing here is a Naver endpoint; Naver is linked per word.

export const DATA_URL = new URL("../data/ko-en.json", import.meta.url);

const GRAMMATICAL_POS = new Set(["어미", "접사", "품사 없음"]);
const CONTENT_ORDER = new Map([
  ["명사", 0],
  ["동사", 1],
  ["형용사", 2],
  ["부사", 3],
  ["대명사", 4],
  ["수사", 5],
  ["감탄사", 6],
  ["관형사", 7],
]);

export function isContentPos(pos) {
  return !GRAMMATICAL_POS.has(pos);
}

function sortSenses(entries) {
  return [...entries].sort((a, b) => {
    const ao = CONTENT_ORDER.has(a.pos) ? CONTENT_ORDER.get(a.pos) : 99;
    const bo = CONTENT_ORDER.has(b.pos) ? CONTENT_ORDER.get(b.pos) : 99;
    if (ao !== bo) return ao - bo;
    return a.en.length - b.en.length;
  });
}

export function createDictionary(rows) {
  const byKo = new Map();
  const byStem = new Map();
  const byEn = new Map();
  const flat = [];

  for (const row of rows) {
    const [w, p = "", pos = "", lvl = "", en = ""] = row;
    if (!w || !en || en.length < 3) continue;
    const entry = { w, p, pos, lvl, en };
    flat.push(entry);

    if (!byKo.has(w)) byKo.set(w, []);
    byKo.get(w).push(entry);

    // Verbs and adjectives are stored in dictionary form (먹다). Everyday
    // sentences use the stem (먹), so index that too.
    if ((pos === "동사" || pos === "형용사") && w.endsWith("다") && w.length > 1) {
      const stem = w.slice(0, -1);
      if (!byStem.has(stem)) byStem.set(stem, []);
      byStem.get(stem).push(entry);
    }

    const key = normalizeGloss(en);
    if (key && key.length <= 90) {
      if (!byEn.has(key)) byEn.set(key, []);
      byEn.get(key).push(entry);
    }
  }

  for (const list of byKo.values()) sortSenses(list);
  for (const list of byStem.values()) sortSenses(list);
  for (const list of byEn.values()) sortSenses(list);

  function best(entries) {
    return entries[0] || null;
  }

  function lookupKo(word) {
    const key = String(word || "").trim();
    if (!key) return null;
    const exact = byKo.get(key);
    if (exact && exact.some((e) => isContentPos(e.pos))) {
      return { entry: best(exact.filter((e) => isContentPos(e.pos))), via: "headword", all: exact };
    }
    const stem = byStem.get(key);
    if (stem && stem.some((e) => isContentPos(e.pos))) {
      return { entry: best(stem.filter((e) => isContentPos(e.pos))), via: "stem", all: stem };
    }
    if (exact) return { entry: best(exact), via: "headword", all: exact };
    return null;
  }

  function lookupEn(english) {
    const key = normalizeGloss(english);
    if (!key) return null;
    const entries = byEn.get(key);
    return entries && entries.length ? { entry: best(entries), all: entries } : null;
  }

  function search(query, limit = 20) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const roman = q;
    const out = [];
    const seen = new Set();
    for (const entry of flat) {
      if (out.length >= limit) break;
      const hit =
        entry.w.toLowerCase().includes(q) ||
        entry.en.toLowerCase().includes(q) ||
        entry.w.toLowerCase() === roman;
      if (!hit) continue;
      if (seen.has(entry.w)) continue;
      seen.add(entry.w);
      out.push(entry);
    }
    return out;
  }

  return {
    entries: flat,
    byKo,
    byStem,
    byEn,
    count: flat.length,
    headwordCount: byKo.size,
    lookupKo,
    lookupEn,
    search,
  };
}

function normalizeGloss(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

export async function loadDictionary(fetchImpl = fetch) {
  const response = await fetchImpl(DATA_URL.href, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Could not load the dictionary (${response.status}). Serve the folder over HTTP.`);
  return createDictionary(await response.json());
}