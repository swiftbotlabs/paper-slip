// A citation is checked part by part, and words inside a quoted title ask for nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { clues, sameJournal } from "../src/core.js";
test("a short journal name matches its long form and no other journal", () => {
  for (const [a, b] of [["PNAS", "Proceedings of the National Academy of Sciences of the United States of America"], ["Phys. Rev. Lett.", "Physical Review Letters"], ["The Lancet", "Lancet (London, England)"], ["J Mach Learn Res", "Journal of Machine Learning Research"], ["NEJM", "The New England journal of medicine"]]) assert.ok(sameJournal(a, b), `${a} = ${b}`);
  for (const [a, b] of [["J Infect Dis", "Clin Infect Dis"], ["Nature", "Nature Communications"], ["Lancet", "Lancet Oncology"], ["Cell", "Cell Reports"], ["J Neurosci", "J Neurol"]]) assert.ok(!sameJournal(a, b), `${a} is not ${b}`);
});
test("'by Cd Exposure' inside a title is not an author", () => {
  const c = clues({}, 'Does this reference exist as written: Okafor et al., "Oxidative Stress Induced by Cd Exposure in Rice Roots", Plant Soil, 2021?');
  assert.equal(c.title, "Oxidative Stress Induced by Cd Exposure in Rice Roots"); assert.equal(c.author, "Okafor"); assert.equal(c.year, "2021");
});
