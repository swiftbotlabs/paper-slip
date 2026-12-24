// A source that did not answer is never reported as "no record": the reply says that part could not be read.
import test from "node:test";
import assert from "node:assert/strict";
import { flaw } from "../src/kit.js";
import worker from "../src/index.js";
console.log = () => {};
const GUT = { id: "1", doi: "10.1234/oak.1", title: "Oak bark and river sleep", authorList: { author: [{ firstName: "Ada", lastName: "Merrow", fullName: "Merrow A" }] }, journalInfo: { journal: { title: "Journal of Oaks", isoabbreviation: "J Oaks" } }, pubYear: "2012", citedByCount: 90, pubTypeList: { pubType: ["Journal Article"] }, abstractText: "Oak bark and river sleep." };
const CR = (o = {}) => ({ DOI: "10.1234/oak.1", title: ["Oak bark and river sleep"], author: [{ given: "Ada", family: "Merrow" }], "container-title": ["Journal of Oaks"], issued: { "date-parts": [[2012]] }, type: "journal-article", "is-referenced-by-count": 90, ...o });
const ATOM = (entries = "") => `<feed><totalResults>${entries ? 1 : 0}</totalResults>${entries}</feed>`;
async function ask(query, routes) {
  const real = globalThis.fetch, st = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...a) => st(f, ms > 0 && ms <= 1500 ? 1 : ms, ...a);
  globalThis.fetch = async (u) => { for (const [re, body, status = 200] of routes) if (re.test(String(u))) return new Response(typeof body === "string" ? body : JSON.stringify(body), { status }); return new Response("busy", { status: 500 }); };
  try { return await (await worker.fetch(new Request(`https://x/v1/paper?${new URLSearchParams({ query })}`), {}, { waitUntil() {} })).json(); } finally { globalThis.fetch = real; globalThis.setTimeout = st; }
}
const EMPTY = { resultList: { result: [] } }, EPMC = /europepmc/, XREF = /api\.crossref/, ARX = /arxiv/, OA = /openalex/;
test("one index has no record of a DOI and the other is down: the paper is not called missing", async () => {
  const both = await ask("Which paper has DOI 10.1234/none.9?", [[EPMC, EMPTY], [XREF, {}, 404]]); assert.equal(both.status, "not_found"); assert.match(both.answer, /No paper has the DOI/);
  const r = await ask("Which paper has DOI 10.1234/none.9?", [[EPMC, EMPTY]]); assert.equal(r.status, "error"); assert.match(r.answer, /Crossref could not be read just now/); assert.doesNotMatch(r.answer, /No paper has/);
});
test("a retraction question while Europe PMC is down: the reply names the one index that was read", async () => {
  const r = await ask("Has the paper 10.1234/oak.1 been retracted?", [[XREF, { message: CR() }]]);
  assert.match(r.answer, /Crossref records no retraction or correction, but Europe PMC could not be read just now/);
  assert.match((await ask("Has the paper 10.1234/oak.1 been retracted?", [[EPMC, { resultList: { result: [GUT] } }], [XREF, { message: CR() }]])).answer, /^No retraction or correction is recorded/);
});
test("a retraction that only one of two indexes knows of is reported", async () => {
  const r = await ask("Has the paper 10.1234/oak.1 been retracted?", [[EPMC, { resultList: { result: [GUT] } }], [XREF, { message: CR({ "updated-by": [{ type: "retraction", DOI: "10.1234/oak.2" }] }) }]]);
  assert.match(r.answer, /^It has been retracted/);
});
test("a search by author and year with Europe PMC down says the match comes from Crossref only", async () => {
  const r = await ask("Find the paper by Merrow on oak bark published in Journal of Oaks in 2012.", [[XREF, { message: { items: [CR()] } }]]);
  assert.match(r.answer, /Oak bark and river sleep/); assert.match(r.answer, /Europe PMC could not be read just now/);
});
test("an arXiv reply that is not a list is not a missing number", async () => {
  assert.equal((await ask("arXiv 2401.00001 title and authors", [[ARX, "{}"]])).status, "error");
  const none = await ask("arXiv 2401.00001 title and authors", [[ARX, ATOM()]]); assert.equal(none.status, "not_found"); assert.match(none.answer, /arXiv holds no paper/);
});
test("the newest paper of an author: an index that was not searched is not said to have been", async () => {
  const e = ATOM("<entry><id>http://arxiv.org/abs/2601.00007v1</id><published>2026-01-05T00:00:00Z</published><title>River sleep again</title><author><name>Ada Merrow</name></author></entry>");
  const r = await ask("What is the newest paper by Ada Merrow?", [[ARX, e]]);
  assert.match(r.answer, /River sleep again/); assert.match(r.answer, /Only arXiv was searched: Europe PMC could not be read just now/); assert.doesNotMatch(r.answer, /looked for in Europe PMC and arXiv/);
});
test("a reply without a list of results is a failed read", async () => {
  const r = await ask('Who wrote "Oak bark and river sleep in the northern valleys"?', [[EPMC, {}], [XREF, {}], [ARX, "{}"], [OA, {}]]);
  assert.equal(r.status, "error"); assert.doesNotMatch(r.answer, /No paper titled/);
});
test("a model's wording that drops the unread part is not used", () => {
  const r = { status: "ok", record: { a: "yes" }, answer: "A is there. B could not be read just now." };
  assert.match(flaw("A is there.", r, "Are A and B there?") || "", /source was not read/);
  assert.equal(flaw("A is there; B could not be read.", r, "Are A and B there?"), null);
});
