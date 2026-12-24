// Tell Bing and the other IndexNow search engines (not Google) that the live pages are new or changed.
// Run after a deploy: node scripts/indexnow.mts   (the key is public by design: public/<key>.txt)
import fs from "node:fs";
const base = "https://voteforkomol.srjr.workers.dev";
const key = fs.readdirSync(new URL("../public/", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, 32);
if (!key) throw new Error("no IndexNow key file in public/");
const live = await fetch(`${base}/${key}.txt`);
if ((await live.text()).trim() !== key) throw new Error("key file is not live yet: deploy first");
const xml = await (await fetch(`${base}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(base).host, key, urlList }),
});
console.log(`${urlList.length} pages sent, answer ${res.status} ${res.statusText}`); // 200 or 202 = accepted
