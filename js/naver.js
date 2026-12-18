// Naver is linked, not scraped. Naver Dictionary has no bulk export and no
// documented endpoint for its whole lexicon, so every result gets a deep
// link to the same word on Naver while the offline engine does the work.

export function naverUrl(query) {
  const value = String(query || "").trim();
  if (!value) return "https://search.naver.com/search.naver?where=dictionary";
  return `https://search.naver.com/search.naver?where=dictionary&q=${encodeURIComponent(value)}`;
}

export function openInNaver(query) {
  window.open(naverUrl(query), "_blank", "noopener,noreferrer");
}