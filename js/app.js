import {
  composeSyllable,
  countHangul,
  decomposeSyllable,
  INITIALS,
  FINALS,
  isJamo,
  isSyllable,
  romanize,
  romanizeSyllable,
  roundTripAll,
  SYLLABLE_COUNT,
  VOWELS,
} from "./hangul.js";
import { loadDictionary } from "./dictionary.js";
import { createAnalyzer } from "./morphology.js";
import { createTranslator } from "./translate.js";
import { naverUrl } from "./naver.js";

const $ = (id) => document.getElementById(id);

const source = $("source");
const direction = $("direction");
const translateBtn = $("translate-btn");
const translateStatus = $("translate-status");
const papagoBox = $("papago");
const resultEmpty = $("result-empty");
const resultBox = $("result");
const resultText = $("result-text");
const resultBadges = $("result-badges");
const resultNotes = $("result-notes");
const resultWords = $("result-words");
const naverSource = $("naver-source");
const dictSearch = $("dict-search");
const dictStatus = $("dict-status");
const dictResults = $("dict-results");

const EXAMPLES = [
  "학교에 가요",
  "저는 학생이에요",
  "밥을 먹었어요",
  "시간이 많아요",
  "I go to school",
  "I ate rice",
  "There are many people",
  "I love you",
];

let dictionary = null;
let analyzer = null;
let translator = null;
let loadPromise = null;
let dictTimer = null;

function ensureDictionary() {
  if (!loadPromise) {
    loadPromise = loadDictionary()
      .then((loaded) => {
        dictionary = loaded;
        analyzer = createAnalyzer(loaded);
        translator = createTranslator(loaded, analyzer);
        return loaded;
      })
      .catch((error) => {
        loadPromise = null;
        throw error;
      });
  }
  return loadPromise;
}

function setStatus(message, isError = false) {
  translateStatus.textContent = message;
  translateStatus.classList.toggle("error", isError);
}

function badge(label, extraClass = "") {
  const span = document.createElement("span");
  span.className = `badge ${extraClass}`.trim();
  span.textContent = label;
  return span;
}

function naverAnchor(query, label = "Naver") {
  const anchor = document.createElement("a");
  anchor.href = naverUrl(query);
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = label;
  return anchor;
}

function methodLabel(method) {
  switch (method) {
    case "phrase":
      return "Curated phrase";
    case "sentence":
      return "Grammar engine";
    case "sentence (no subject)":
      return "Grammar engine · no subject";
    case "sentence (rough)":
      return "Grammar engine · rough";
    case "copula":
      return "Copula";
    case "adjective":
      return "Adjective";
    case "word":
      return "Single word";
    case "partial":
      return "Partial";
    case "papago":
      return "Papago";
    default:
      return method || "Result";
  }
}

function renderWords(words, method, direction) {
  resultWords.replaceChildren();

  if (!words || words.length === 0) {
    const note = document.createElement("p");
    note.className = "muted";
    note.textContent =
      method === "word"
        ? "Single-word lookup from the core lexicon."
        : method === "partial" || method === "unknown" || method === "unsupported"
          ? "No word list for this result."
          : "Matched a curated phrase.";
    resultWords.append(note);
    return;
  }

  const heading = document.createElement("h3");
  heading.textContent = direction === "en" ? "English → Korean" : "Word by word";
  const list = document.createElement("ol");
  list.className = "word-list";

  for (const token of words) {
    const item = document.createElement("li");
    const main = document.createElement("div");
    main.className = "word-main";

    const korean = document.createElement("span");
    korean.className = "word-ko";
    korean.textContent = token.korean;

    const links = document.createElement("span");
    links.className = "word-links";
    links.append(naverAnchor(token.korean));

    main.append(korean, links);

    const detail = document.createElement("div");
    detail.className = "word-detail";

    for (const segment of token.segments) {
      const row = document.createElement("div");
      row.className = "seg";

      if (segment.kind === "word") {
        const strong = document.createElement("strong");
        strong.textContent = segment.text;
        row.append(strong, document.createTextNode(` — ${segment.gloss || segment.roman}`));
        const link = document.createElement("a");
        link.href = naverUrl(segment.text);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Naver";
        row.append(link);
      } else if (segment.kind === "particle") {
        row.append(document.createTextNode(`${segment.text} = ${segment.gloss}`));
        if (segment.note) row.append(document.createTextNode(` (${segment.note})`));
      } else if (segment.kind === "ending") {
        const tense = segment.tense ? `, ${segment.tense}` : "";
        row.append(document.createTextNode(`${segment.text} = ${segment.gloss}${tense}`));
        if (segment.copula) row.append(document.createTextNode(" (copula)"));
      } else {
        row.append(document.createTextNode(`${segment.text} = ${segment.gloss}`));
        if (segment.roman) row.append(document.createTextNode(` (romanized: ${segment.roman})`));
      }

      detail.append(row);
    }

    item.append(main, detail);
    list.append(item);
  }

  resultWords.append(heading, list);
}

function renderResult(result) {
  resultEmpty.hidden = true;
  resultBox.hidden = false;
  resultText.textContent = result.translation || "(no translation)";

  resultBadges.replaceChildren(
    badge(`${result.from} → ${result.to}`, "hot"),
    badge(methodLabel(result.method)),
  );

  resultNotes.replaceChildren();
  for (const note of result.notes || []) {
    const item = document.createElement("li");
    item.textContent = note;
    resultNotes.append(item);
  }

  renderWords(result.words, result.method, result.from);

  if (window.matchMedia("(max-width: 820px)").matches) {
    const box = document.getElementById("result");
    const rect = box.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
}

async function handleTranslate() {
  const text = source.value.trim();
  if (!text) {
    setStatus("Enter Korean or English first.", true);
    return;
  }

  translateBtn.disabled = true;
  setStatus("Loading the offline dictionary…");

  try {
    await ensureDictionary();
    setStatus("Translating…");

    let result = translator.translate(text);
    direction.textContent = `${result.from.toUpperCase()} → ${result.to.toUpperCase()}`;
    naverSource.href = naverUrl(text);

    if (papagoBox.checked && result.translation && result.method !== "phrase") {
      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, source: result.from, target: result.to }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (data.translation) {
          result.translation = data.translation;
          result.method = "papago";
          result.notes = ["Full-sentence translation by Papago through the local proxy."];
        }
      } catch {
        result.notes = [...(result.notes || []), "Papago proxy unavailable; showing the offline result."];
      }
    }

    renderResult(result);
    setStatus("");
  } catch (error) {
    resultEmpty.hidden = false;
    resultBox.hidden = true;
    setStatus(
      `Could not load the dictionary: ${error.message} Serve this folder over HTTP (for example, python3 -m http.server) instead of opening index.html directly.`,
      true,
    );
  } finally {
    translateBtn.disabled = false;
  }
}

function initTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", async () => {
      document.querySelectorAll(".tab").forEach((item) => item.classList.toggle("active", item === tab));
      document.querySelectorAll(".panel").forEach((panel) => {
        panel.classList.toggle("active", panel.id === `panel-${tab.dataset.tab}`);
      });
      if (tab.dataset.tab === "dictionary") {
        try {
          await ensureDictionary();
          if (!dictSearch.value.trim()) {
            dictStatus.textContent = `${dictionary.headwordCount.toLocaleString()} headwords · ${dictionary.count.toLocaleString()} senses`;
          }
        } catch (error) {
          dictStatus.textContent = `Could not load the dictionary: ${error.message}`;
        }
      }
    });
  });
}

function initExamples() {
  const chips = $("examples");
  for (const example of EXAMPLES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = example;
    button.addEventListener("click", async () => {
      source.value = example;
      await handleTranslate();
    });
    chips.append(button);
  }
}

function renderDictRow(entry) {
  const row = document.createElement("div");
  row.className = "dict-row";

  const left = document.createElement("div");
  const word = document.createElement("div");
  word.className = "dict-word";
  word.textContent = entry.w;
  const meta = document.createElement("div");
  meta.className = "dict-meta";
  meta.textContent = `${romanize(entry.w)} · ${entry.pos}${
    entry.lvl && entry.lvl !== "없음" ? ` · ${entry.lvl}` : ""
  }`;
  left.append(word, meta);

  const gloss = document.createElement("div");
  gloss.className = "dict-gloss";
  gloss.textContent = entry.en;

  const actions = document.createElement("div");
  actions.className = "dict-actions";
  const use = document.createElement("button");
  use.type = "button";
  use.className = "mini";
  use.textContent = "Use";
  use.addEventListener("click", async () => {
    source.value = entry.w;
    document.querySelector('[data-tab="translate"]').click();
    await handleTranslate();
  });
  actions.append(use, naverAnchor(entry.w, "Naver"));

  row.append(left, gloss, actions);
  return row;
}

async function searchDictionary() {
  const query = dictSearch.value.trim();
  try {
    await ensureDictionary();
  } catch (error) {
    dictStatus.textContent = `Could not load the dictionary: ${error.message}`;
    return;
  }

  if (!query) {
    dictStatus.textContent = `${dictionary.headwordCount.toLocaleString()} headwords · ${dictionary.count.toLocaleString()} senses`;
    dictResults.replaceChildren();
    return;
  }

  const results = dictionary.search(query, 100);
  dictStatus.textContent = results.length
    ? `${results.length} match(es) for “${query}”`
    : `No matches for “${query}”`;
  dictResults.replaceChildren(...results.map(renderDictRow));
}

function initDictionary() {
  dictSearch.addEventListener("input", () => {
    clearTimeout(dictTimer);
    dictTimer = setTimeout(searchDictionary, 180);
  });
  dictStatus.textContent = "Loading the dictionary…";
}

function initHangul() {
  const choSelect = $("b-cho");
  const jungSelect = $("b-jung");
  const jongSelect = $("b-jong");

  for (const [index, char] of INITIALS.entries()) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = char;
    choSelect.append(option);
  }
  for (const [index, char] of VOWELS.entries()) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = char;
    jungSelect.append(option);
  }
  const noFinal = document.createElement("option");
  noFinal.value = "0";
  noFinal.textContent = "— no final —";
  jongSelect.append(noFinal);
  for (const [index, char] of FINALS.entries()) {
    if (index === 0) continue;
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = char;
    jongSelect.append(option);
  }

  choSelect.value = "18";
  jungSelect.value = "0";
  jongSelect.value = "4";

  const updateBuilder = () => {
    const syllable = composeSyllable(Number(choSelect.value), Number(jungSelect.value), Number(jongSelect.value));
    $("b-output").textContent = syllable;
    $("b-info").textContent =
      `${INITIALS[Number(choSelect.value)]} + ${VOWELS[Number(jungSelect.value)]} + ` +
      `${FINALS[Number(jongSelect.value)] || "no final"} → ${romanize(syllable)}`;
  };

  choSelect.addEventListener("change", updateBuilder);
  jungSelect.addEventListener("change", updateBuilder);
  jongSelect.addEventListener("change", updateBuilder);
  updateBuilder();

  const updateInput = () => {
    const text = $("hangul-input").value;
    const counts = countHangul(text);
    $("h-syllables").textContent = counts.syllables;
    $("h-jamo").textContent = counts.jamo;
    $("h-roman").textContent = romanize(text) || "—";

    const breakdown = $("h-breakdown");
    breakdown.replaceChildren();
    for (const char of text) {
      if (isSyllable(char.codePointAt(0))) {
        const parts = decomposeSyllable(char);
        const span = document.createElement("span");
        const strong = document.createElement("strong");
        strong.textContent = char;
        span.append(strong);
        span.append(
          document.createTextNode(
            ` ${romanizeSyllable(char)} · ${INITIALS[parts.cho]}${VOWELS[parts.jung]}${FINALS[parts.jong] || ""}`,
          ),
        );
        breakdown.append(span);
      } else if (isJamo(char)) {
        const span = document.createElement("span");
        span.textContent = char;
        breakdown.append(span);
      } else if (/\s/.test(char)) {
        // Preserve spacing in the breakdown without adding a chip.
      } else {
        const span = document.createElement("span");
        span.textContent = char;
        breakdown.append(span);
      }
    }
  };

  $("hangul-input").addEventListener("input", updateInput);
  updateInput();

  $("verify-syllables").addEventListener("click", () => {
    const result = roundTripAll();
    $("verify-result").textContent = result.failures.length
      ? `Failed on ${result.failures.length} syllables, including ${result.failures.slice(0, 5).join(", ")}`
      : `${result.total} / ${result.total} syllables round-trip correctly.`;
  });
}

function init() {
  initTabs();
  initExamples();
  initDictionary();
  initHangul();
  naverSource.href = naverUrl("");

  translateBtn.addEventListener("click", handleTranslate);
  source.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") handleTranslate();
  });

  if (!window.isSecureContext && location.protocol !== "file:") {
    // HTTP on a non-localhost address still allows Web APIs; nothing to do here.
  }
}

init();