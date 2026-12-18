// Optional Papago proxy. The API key stays on the server; the browser only
// calls /api/translate.
//
//   export NAVER_CLIENT_ID=...
//   export NAVER_CLIENT_SECRET=...
//   npm run papago
//
// Endpoint and response shape follow Naver's Papago NMT docs:
// POST https://openapi.naver.com/v1/papago/n2mt (form: source, target, text)
// response: message.result.translatedText

import http from "node:http";

const PORT = Number(process.env.PAPAGO_PORT || 8787);
const ENDPOINT = process.env.PAPAGO_ENDPOINT || "https://openapi.naver.com/v1/papago/n2mt";
const CLIENT_ID = process.env.NAVER_CLIENT_ID;
const CLIENT_SECRET = process.env.NAVER_CLIENT_SECRET;

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("NAVER_CLIENT_ID and NAVER_CLIENT_SECRET must be set (Naver Cloud Platform → Papago).");
  process.exit(1);
}

function send(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(payload));
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/api/translate") {
    send(res, 404, { error: "POST /api/translate with { text, source, target }" });
    return;
  }

  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  let payload;
  try {
    payload = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    send(res, 400, { error: "Invalid JSON body" });
    return;
  }

  const text = String(payload.text || "").trim();
  const source = String(payload.source || "");
  const target = String(payload.target || "");

  if (!text) {
    send(res, 400, { error: "text is required" });
    return;
  }
  if (!["ko", "en"].includes(source) || !["ko", "en"].includes(target)) {
    send(res, 400, { error: "source and target must be ko or en" });
    return;
  }
  if (text.length > 5000) {
    send(res, 413, { error: "text exceeds Papago's 5,000-character limit" });
    return;
  }

  const upstream = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Naver-Client-Id": CLIENT_ID,
      "X-Naver-Client-Secret": CLIENT_SECRET,
    },
    body: new URLSearchParams({ source, target, text }).toString(),
  });

  const data = await upstream.json().catch(() => ({}));
  const translated = data?.message?.result?.translatedText;

  if (!upstream.ok || !translated) {
    send(res, 502, { error: "Papago returned no translation", detail: data?.message?.text || data });
    return;
  }

  send(res, 200, { translation: translated });
});

server.listen(PORT, () => {
  console.log(`Papago proxy: http://localhost:${PORT}`);
  console.log(`Upstream: ${ENDPOINT}`);
});