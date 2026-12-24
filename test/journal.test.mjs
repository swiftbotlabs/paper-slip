// Key words and a journal, no title: the paper in that journal is meant, and a paper from elsewhere is said to be from elsewhere.
import test from "node:test";
import assert from "node:assert/strict";
import { inJournal } from "../src/core.js";
const rec = (title, doi, cited, year, abstractText = "") => ({ title, doi, citedByCount: cited, pubYear: String(year), abstractText, source: "MED", authorList: { author: [{ fullName: "Doe J", lastName: "Doe" }] }, journalInfo: { yearOfPublication: year, journal: { isoabbreviation: "BMJ", title: "BMJ (Clinical research ed.)" } } });
const source = (list) => async () => Response.json({ resultList: { result: list } });
test("the paper that holds the words wins over a more cited one", async () => {
  const r = await inJournal(source([rec("Coffee and health in general", "10.1/a", 9000, 2017), rec("Night shift work and sleep in nurses", "10.1/b", 12, 2019)]), "Find the BMJ paper on night shift work and sleep in nurses. I need the DOI.");
  assert.equal(r.x.doi, "10.1/b");
});
test("no paper there: the journal that was asked for is remembered", async () => assert.deepEqual(await inJournal(source([rec("Coffee and health in general", "10.1/a", 9000, 2017)]), "Which BMJ paper covers glacier melt and river flow?"), { none: "BMJ" }));
test("a word that is no journal here", async () => { for (const q of ["papers on single Cell sequencing of tumours", "the Nature Medicine paper on sleep apnoea", "is Science trusted by voters"]) assert.equal(await inJournal(source([]), q), null, q); });
