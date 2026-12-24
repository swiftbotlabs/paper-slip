// Offline tests: every outside read is replayed from test/fixtures.json, recorded from the live sources by `node tools/record.mjs`. That file holds
// the sources' own replies, so it is not in this repository; without it those tests are skipped.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../src/index.js";
import { numbersOk, flaw } from "../src/kit.js";
const at = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8")), { cases, changed, bundled } = at("./cases.json");
const FX = fs.existsSync(new URL("./fixtures.json", import.meta.url)) ? at("./fixtures.json") : null, now = FX?.["@now"];
const NOFX = !FX && "test/fixtures.json is not included (it holds the sources' own replies): record it with `node tools/record.mjs`";
if (now) { const R = Date, t = R.parse(now); globalThis.Date = class extends R { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; }
const key = (u, o) => (o?.body ? `${u} ${o.body}` : String(u));
const replay = (edit = (x) => x) => async (u, o) => { const x = FX[key(u, o)]; if (!x) throw new Error(`no fixture for ${u}`); return new Response(edit(x.body), { status: x.status }); };
console.log = () => {};
const OPEN = { idFromName: (x) => x, get: () => ({ fetch: async () => Response.json({ ok: true }) }) }; // a budget that never runs out
async function ask(route, query, { fetch: f = replay(), env = {} } = {}) { const real = globalThis.fetch; globalThis.fetch = f; try { return await (await worker.fetch(new Request(`https://x${route}?${new URLSearchParams({ query })}`), env)).json(); } finally { globalThis.fetch = real; } }
for (const c of cases) test(c.query.slice(0, 90), { skip: NOFX }, async () => { const d = await ask(c.route, c.query); assert.equal(d.status, c.status || "ok"); for (const m of c.must) assert.match(d.answer, new RegExp(m, "i")); });
// a changed source record must change the answer, so the tests above cannot pass by accident
for (const c of changed) test(`changed record: ${c.query.slice(0, 70)}`, { skip: NOFX }, async () => { const d = await ask(c.route, c.query, { fetch: replay((b) => b.replaceAll(c.from, c.to)) }); for (const m of c.must) assert.match(d.answer, new RegExp(m, "i")); });
test("when a source is down the answer says so and gives no figure", { skip: bundled && "the lists are bundled with the Worker" }, async () => { const d = await ask(cases[0].route, cases[0].query, { fetch: async () => { throw new Error("down"); } }); assert.notEqual(d.status, "ok"); assert.ok(d.confidence <= 0.8); });
test("a model's wording is kept only when its figures are in the record", { skip: NOFX }, async () => {
  const good = await ask(cases[0].route, cases[0].query), say = (answer) => ({ BUDGET: OPEN, AI: { run: async () => ({ response: JSON.stringify({ answer }) }) } });
  const ok = await ask(cases[0].route, cases[0].query, { env: say(`${good.answer} That is what the record shows.`) }); assert.match(ok.answer, /the record shows\.$/); assert.equal(ok.details.method, "record, worded by a model"); assert.equal(ok.details.record_answer, good.answer);
  const kept = await ask(cases[0].route, cases[0].query, { env: { BUDGET: OPEN, AI: { run: async () => ({ response: '{"keep": true}' }) } } }); assert.equal(kept.answer, good.answer); assert.equal(kept.details.method, "record");
  const bad = await ask(cases[0].route, cases[0].query, { env: say("The figure is 987654321.5.") }); assert.equal(bad.answer, good.answer); assert.match(bad.details.note, /discarded/);
});
test("number guard", () => { assert.ok(numbersOk("about 1,234.6", "1234.56")); assert.ok(!numbersOk("1,300", "1234.56")); assert.ok(!numbersOk("0xabc0000000000000000000000000000000000000", "0xabd0000000000000000000000000000000000000")); });
test("a wording that contradicts the record or calls it incomplete is refused", () => { const r = { answer: "No. It moved 5 USDT.", record: { amount: "5" } }; assert.equal(flaw("No, it moved 5 USDT.", r, ""), null); assert.match(flaw("Yes, 5 USDT arrived.", r, ""), /contradicted/); assert.match(flaw("The provided record does not contain that transaction.", r, ""), /incomplete/); });
test("serves its miner file, health and page", async () => { for (const [p, m] of [["/miner.yaml", /^version:/], ["/health", /"ok":true/], ["/", /<h1>/]]) { const r = await worker.fetch(new Request(`https://x${p}`), {}); assert.equal(r.status, 200); assert.match(await r.text(), m); } });
test("miner file carries the shapes a registration needs, and every mapped field is declared", async () => { const y = await (await worker.fetch(new Request("https://x.dev/miner.yaml"), {}, {})).text(); for (const k of ["input_schema:", "output_schema:", "intent_mapping:"]) assert.equal(y.split("\n").filter((l) => l === k).length, 1, k); const out = y.split("\noutput_schema:\n")[1].split("\nintent_mapping:\n"); for (const m of out[1].split("semantics:")[0].matchAll(/^ {8}path: (\S+)$/gm)) assert.match(out[0], new RegExp(`^    ${m[1]}:$`, "m"), m[1]); });

test("the paper that introduced a subject: the one that stands out, or none", async () => {
  const { firstOn } = await import("../src/core.js"), W = (title, y, n) => ({ title, publication_year: y, cited_by_count: n });
  const f = (abs, ttl) => async (u) => new Response(JSON.stringify({ results: String(u).includes("title_and_abstract") ? abs : ttl }), { headers: { "content-type": "application/json" } });
  assert.equal((await firstOn(f([], []), "Find the 2017 paper that introduced the transformer architecture and give its authors.")).arxiv, "1706.03762");
  assert.equal((await firstOn(f([], []), "Which paper introduced generative adversarial networks?")).arxiv, "1406.2661");
  assert.equal((await firstOn(f([W("Dropout: a simple way", 2014, 53724), W("B", 2014, 3809)], []), "Find the paper that first proposed dropout for neural networks in 2014.")).paper.title, "Dropout: a simple way");
  assert.equal((await firstOn(f([W("A Survey", 2022, 9000), W("B", 2020, 8000)], [W("Quantum widgets", 2020, 9000), W("Quantum widgets", 2014, 10326)]), "Which paper introduced quantum widgets?")).paper.year, "2014");
  assert.deepEqual(await firstOn(f([W("Goat cheese", 2026, 3)], []), "Find the paper that introduced purple cheese dynamics."), { topic: "purple cheese dynamics", down: false });
  assert.equal((await firstOn(async () => new Response("{}", { status: 429 }), "Which paper introduced quantum widgets?")).down, true);
  assert.equal(await firstOn(f([], []), "Has the paper 10.1038/nature14539 been retracted?"), null);
});

test("author, journal and subject told in ordinary words are read without a model", async () => {
  const { clues } = await import("../src/core.js"), pick = (x) => { const c = clues({}, x); return [c.author, c.journal, c.year, c.topic]; };
  assert.deepEqual(pick("Find peer-reviewed work on coral reefs / heat stress with Okafor as first author, published in Marine ecology letters in 2019."), ["Okafor", "Marine ecology letters", "2019", "coral reefs / heat stress"]);
  assert.deepEqual(pick("Search the scholarly literature: topic soil carbon / tillage, author Brandvold, journal Field studies, year 2016. Which article is it?"), ["Brandvold", "Field studies", "2016", "soil carbon / tillage"]);
  assert.equal(pick("Is there a paper with no author named on sleep?")[0], undefined);
});
