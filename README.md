# Paper Slip

Finds one scholarly paper from a title, DOI, PMID or a half-remembered citation (author, journal, year, subject),
checks whether a reference is right and which part is wrong, names first and last author, and reports retractions,
corrections and expressions of concern. Also searches by subject ("Find peer-reviewed papers on kelp forest
restoration since 2019"), for the best fitting, the most cited or the newest papers. Read from Europe PMC
(PubMed and preprints), Crossref, OpenAlex and arXiv. When nothing matches it says so and does not supply a paper.

A Telegraph miner for `ACADEMIC_SEARCH_GENERAL`, running as a Cloudflare Worker.

Live: https://telegraph-m9-papers.swiftbotlab.workers.dev (try-it page) · YAML: [/miner.yaml](https://telegraph-m9-papers.swiftbotlab.workers.dev/miner.yaml)

## Endpoints

| Route | Answers |
| --- | --- |
| `GET /v1/paper?query=...` | The paper that matches the question: title, authors, journal, year, DOI, PMID, abstract, citation count, and its retraction or correction status. |

`query` is the full question in plain words. For example:

```
curl -G https://telegraph-m9-papers.swiftbotlab.workers.dev/v1/paper --data-urlencode 'query=Has "Stimulus-triggered fate conversion of somatic cells into pluripotency" been retracted?'
```

Every reply has `answer`, `confidence` and `status` (`ok`, `not_found`, `bad_input` or `error`), and `details.record` holds everything that was read.
When a source does not answer, the reply names the part that could not be read just now. An unread source is never reported as "no record".

A question about a word of the subject, such as "What is a preprint?", is answered from a handwritten table (`src/terms.js`) without a lookup.

## Sources

- Europe PMC (PubMed, PubMed Central and preprint records).
- Crossref works API, for fields outside the life sciences.
- arXiv API, for computing, physics and mathematics.
- OpenAlex, for subject searches, citation counts and an author's number of works. Its free daily limit runs out on some days; subject searches then rest on the other sources, and an author's count is not given.
- doi.org, to tell a DOI that is not registered from one that could not be read.

## Searching by subject

The papers found by every source that replied are put in one order (`src/topic.js`, `byTopic` in `src/core.js`): words of the subject in
the title first, then in the abstract, then citations. Retracted papers are left out. "Peer-reviewed" leaves out preprints.
A question that sets two study designs against each other, such as a cohort study and a randomized trial, is answered by the usual order of evidence, without a search.

## Limits

- Retraction status comes from PubMed notices and Crossref updates. A retraction neither has recorded is not seen.
- For what a paper found, only its abstract is read, not the full text.
- About sixty famous papers are known by their nickname ("the PageRank paper"); each points to a checked DOI. Any other nickname is searched as words.
- If one of the two sources does not answer, a "not found" reply names the one that was searched.

## When a language model is used

The records are always read by code. The model never supplies a record.

- **When:** after a successful read, a model compares the plain sentence with the question. If the sentence already answers it, the sentence is
  returned as it is. If something asked for is missing, the model writes a fuller `answer` from the record. It also answers questions that bring their
  own data and name nothing to look up. When the question gives no title, DOI or author the code can recognise, it picks the search clues out of the question; for a well-known paper it may suggest the title, which counts only if the index then returns that title.
- **Which one:** a small one, `gemma-4-26b-a4b-it`, compares (`glm-4.7-flash` when it does not reply). `gpt-oss-120b` answers questions that
  describe a situation or bring their own data. Each kind stands in for the other when it does not reply. All run on Cloudflare Workers AI. If none
  replies, you get the plain sentence.
- **Daily limit:** each miner spends a fixed amount on models per UTC day, and one caller at most half of it. After that every reply is the plain
  sentence, until midnight UTC. A question a model would have to answer from its own data then gets no answer.
- **What it sees:** the first 2,000 characters of the question and the first part of a long record.
- **The guard:** a model's wording is thrown away, and the plain sentence returned with a note in `details.note`,
  if it holds a figure that is in neither the record nor the question, if it calls a complete record incomplete, or if it does not open with the same
  yes or no as a plain sentence that gives one. The guard checks figures and the opening verdict, not every word. It lets through whole numbers up to 12, and it does not run on
  questions answered from their own data. When such an answer opens with "Confirmed", the words "On the facts given, nothing looked up:" stand before it.
- **How to tell:** `details.method` is `record` when no model worded the answer, `record, worded by a model` when one did, and
  `reasoning over the question's own data` when nothing was read. `details.model` names the model and `details.record_answer` keeps the plain sentence.

Questions and answers are written to the Worker's log, without the caller's address. Do not send secrets.

## Run and test

```
node tools/record.mjs         # records the live source replies the offline tests replay, into test/fixtures.json
npm test                      # offline: recorded source replies, plus tests that change a record and expect a changed answer
npx wrangler@4 dev            # local Worker on :8904
```

`test/fixtures.json`, the source replies the offline tests replay, is not included: it holds Europe PMC, Crossref, OpenAlex and arXiv replies, with abstracts whose text belongs to their publishers. Record your own from the open APIs with `node tools/record.mjs`. Without it the tests that replay those replies are skipped, and each says why; the other tests run.

## License

MIT
