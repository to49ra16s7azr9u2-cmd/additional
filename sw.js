// ひと息の待合室 — オフライン対応と、共有メニューからの受け取り
importScripts("../filebox.js");

const CACHE = "waiting-room-v2";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "../filebox.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// 共有メニュー(POST)から届いたものを、地下の倉庫にいったん置く
async function receiveShare(request) {
  const home = new URL("./index.html", self.location);
  let count = 0;
  try {
    const fd = await request.formData();
    const title = (fd.get("title") || "").toString().trim();
    const text = (fd.get("text") || "").toString().trim();
    const link = (fd.get("url") || "").toString().trim();
    const files = fd.getAll("files").filter((f) => f && typeof f.name === "string" && f.size >= 0);
    const now = new Date().toISOString();

    for (const f of files) {
      const fileId = FileBox.newId();
      await FileBox.save({
        id: fileId,
        name: f.name,
        mime: f.type || "application/octet-stream",
        bytes: f.size,
        blob: f,
        addedAt: now,
      });
      await FileBox.inboxAdd({
        id: FileBox.newId(),
        title: FileBox.titleFromName(f.name),
        url: "",
        fileId,
        name: f.name,
        mime: f.type || "application/octet-stream",
        bytes: f.size,
        addedAt: now,
      });
      count++;
    }

    if (!files.length && (link || text || title)) {
      const found = (link || text).match(/https?:\/\/[^\s"'<>]+/);
      await FileBox.inboxAdd({
        id: FileBox.newId(),
        title: (title || (found ? "" : text)).slice(0, 40),
        url: found ? found[0] : "",
        addedAt: now,
      });
      count++;
    }
  } catch (err) {
    return Response.redirect(home.href + "?shared=error", 303);
  }
  home.search = "?shared=" + count;
  return Response.redirect(home.href, 303);
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);

  if (e.request.method === "POST" && url.pathname.endsWith("/share-file")) {
    e.respondWith(receiveShare(e.request));
    return;
  }
  if (e.request.method !== "GET") return;

  // 画面の移動は、いつでも待合室の入口を返す
  if (e.request.mode === "navigate" && url.origin === location.origin) {
    e.respondWith(
      caches.match("./index.html").then((cached) => cached || fetch(e.request))
    );
    return;
  }

  // キャッシュ優先・なければネットワーク(更新時は新しいファイルを取得して差し替え)
  e.respondWith(
    caches.match(e.request).then((cached) => {
      const fresh = fetch(e.request)
        .then((res) => {
          if (res.ok && url.origin === location.origin) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
