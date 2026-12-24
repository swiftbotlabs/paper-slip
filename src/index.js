// Paper Slip: finds a scholarly paper, checks a citation, and says whether it was retracted.
import { TERMS } from "./terms.js";
import { makeWorker } from "./kit.js";
import { readPaper } from "./core.js";
import { MINER_YAML } from "./yaml.js";
// lists beside the sentence, for callers that read fields
const shape = ({ fields: x, record: r }) => { const L = [r?.papers, r?.newest].find(Array.isArray) || (x.title ? [x] : []); return { paper_titles: L.map((p) => p.title).filter(Boolean), dois: L.map((p) => p.doi).filter(Boolean) }; };
export { Budget } from "./budget.js"; // the daily limit on model calls
export default makeWorker({
  terms: TERMS,
  version: "1.1.0", title: "Paper Slip", color: "#7a2142", yaml: MINER_YAML, shape,
  lead: "Find a paper from a half-remembered citation, check that a citation is real, and see if it was retracted. Read from Europe PMC and Crossref.",
  routes: { "/v1/paper": { label: "Find or check a paper", read: readPaper, system: `You answer questions about scholarly papers. Copy the title and DOI exactly. When a paper is asked for, give first author, title, journal, year and DOI. A retracted paper must be called retracted in the first sentence. A preprint is not peer reviewed. If a citation gives a wrong journal, year or author, say which part is wrong and give the right one. For what a paper found, use only its abstract. If no paper matched, say none was found and never supply one from memory. When several papers are asked for, name up to three from the record with first author, year and DOI, and say what they are ordered by. If the question brings its own search results or paper details to weigh, reason from those.` } },
  examples: [["/v1/paper", 'Has "Stimulus-triggered fate conversion of somatic cells into pluripotency" been retracted?'], ["/v1/paper", 'Who are the first and last authors of "Attention is all you need"?'], ["/v1/paper", 'What is the DOI of "Deep learning" by LeCun in Nature, 2015?']],
});
