import test from "node:test"; import assert from "node:assert/strict";
import { authorAsked, evidence, nickname, scan } from "../src/topic.js"; import { readPaper } from "../src/core.js";
const T = (q) => scan(q)?.topic ?? null;
test("a search by subject is told apart from a question about one paper", () => {
  assert.equal(T('Search the literature for "kelp forest restoration" and give titles and DOIs.'), "kelp forest restoration");
  assert.equal(T("Find peer-reviewed papers on kelp forest restoration published since 2019."), "kelp forest restoration");
  assert.equal(T("kelp forest restoration"), "kelp forest restoration");
  assert.equal(T("Which studies found that kelp absorbs nitrogen?"), "kelp absorbs nitrogen");
  assert.equal(T("Is there evidence that kelp lowers wave height?"), "kelp lowers wave height");
  for (const q of ['Who wrote "Deep learning for kelp mapping"?', "Has 10.1234/abcd.5678 been retracted?", "Find the paper on kelp by Jane Marlow", "Is 10.1234/abcd.5678 peer reviewed?"]) assert.equal(T(q), null, q); });
test("how many, since when, and peer-reviewed only", () => {
  const a = scan("Find a peer-reviewed paper on kelp forests published after 2019 with DOI"); assert.deepEqual([a.n, a.from, a.peer], [1, "2020", true]);
  const b = scan("Give five studies about kelp forests, 2018-2021"); assert.deepEqual([b.n, b.from, b.to, b.peer], [5, "2018", "2021", false]); });
test("papers known by a nickname", () => { assert.equal(nickname("Who are the authors of the BERT paper?").arxiv, "1810.04805"); assert.equal(nickname("Watson and Crick 1953 paper DOI").doi, "10.1038/171737a0"); assert.equal(nickname("Papers on BERT for law"), null); assert.equal(nickname("crispr delivery"), null); });
test("two study designs are weighed by design first, by size second", () => {
  assert.match(evidence("Which is stronger evidence: a case series of 12 patients or a randomized trial with 90 patients?").answer, /^The randomized trial with 90 patients: chance decided/);
  assert.match(evidence("Which has stronger evidence: a cohort study of 300 adults or a cohort study of 4,000 adults?").answer, /^The cohort study of 4,000 adults: .*4,000 against 300/);
  assert.equal(evidence("Is there strong evidence for kelp as food?"), null); });
test("a name in a question about output", () => { assert.equal(authorAsked("How many papers has Jane Marlow published?"), "Jane Marlow"); assert.equal(authorAsked("What is Jane Marlow's h-index?"), "Jane Marlow"); assert.equal(authorAsked("How many papers cite this?"), null); });
const cr = (title, n, type = "journal-article") => ({ DOI: `10.1234/${title.length}${n}`, title: [title], author: [{ given: "Ann", family: "Reed" }, { given: "Bo", family: "Lind" }], "container-title": ["Sea Notes"], published: { "date-parts": [[2021]] }, type, "is-referenced-by-count": n });
const net = (items, ep = []) => async (u) => { u = String(u); if (/crossref/.test(u)) return Response.json({ message: { items } }); if (/europepmc/.test(u)) return Response.json({ resultList: { result: ep } }); return new Response("over the limit", { status: 429 }); };
test("papers off the subject and retracted ones are left out, and one index being down does not matter", async () => {
  const r = await readPaper(net([cr("Kelp forest restoration in cold water", 40), cr("Forest fires and air", 900), cr("Restoration of kelp forests: a second look", 10), { ...cr("Kelp forest restoration costs", 70), "updated-by": [{ type: "retraction", DOI: "10.1/x" }] }]), {}, "Find peer-reviewed papers on kelp forest restoration", null);
  assert.equal(r.status, "ok"); assert.match(r.answer, /^Reed et al\., "Kelp forest restoration in cold water", Sea Notes, 2021/); assert.doesNotMatch(r.answer, /fires|costs/); assert.match(r.answer, /second look/); assert.match(r.answer, /not only as preprints/); });
