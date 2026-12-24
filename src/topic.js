// What a question is after when it names no single paper: a subject to search, a paper known by a nickname,
// or two study designs to weigh against each other. No model: read from the words of the question.
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const PLURAL = "papers|references|articles|studies|literature|research|publications|works?|evidence|reviews|preprints|meta-?analyses|trials", ONE = "paper|article|study|review|meta-?analysis|publication|preprint|trial";
const cut = (s) => clean(s).replace(/^(?:the )?(?:topic|subject|effects? of the topic) of /i, "").split(/,? (?:with (?:exact|verif\w*|full|their|its|a |an |the (?:exact|doi|authors?|year|title)|doi|authors?|titles?|links?|at least)|including|published|(?:since|from|after|before|between|until) (?:19|20)\d\d|and (?:give|provide|list|cite|include|return|tell|say|summari[sz]e|state|their|its)|giving|providing|please|in the (?:last|past)|over the (?:last|past)|that (?:are|were|have)|for (?:a|my|our) |as of )|,? which (?:papers?|stud)|[;(?!]|\.(?:\s|$)|:\s| [-–—] |, (?:and )?(?:two|three|four|five|\d|give|provide|list|cite|with|include|return|published|peer|one|title|doi|author)\b/i)[0].replace(/["“”'‘’.,]+$/g, "").replace(/^["“”'‘’]+/g, "").trim();
// { topic, n, peer, from, to } or null when the question points at one particular paper
export function scan(text) {
  const s = clean(text), peer = /\bpeer[- ]?review/i.test(s) && !/\bis\b[^?]{0,80}\bpeer[- ]?reviewed\b/i.test(s), y = s.match(/\b(?:since|after|from|post-?)\s*(20\d\d|19\d\d)\b/i), span = s.match(/\b((?:19|20)\d\d)\s*(?:-|–|to|and|through)\s*((?:19|20)\d\d)\b/), NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  if (/\b(?:retract\w*|withdrawn|first author|as (?:first|lead|senior|last) author|et al|who (?:wrote|discovered)|PMID)\b|\b10\.\d{4,9}\//i.test(s) || /\bby (?:Dr\.? |Prof\.? )?[\p{Lu}][\p{L}'-]+/u.test(s.replace(/\bby (?:Nature|Science|Cell|Elsevier|Springer)\b/g, ""))) return null;
  let t = null, m = s.match(new RegExp(`\\b(?:search|scan|look|find|query|check|review)\\b[^"“]{0,120}\\b(?:${PLURAL}|index|database)\\b[^"“]{0,30}["“]([^"“”]{3,160})["”]`, "i"));
  if (m && !/\b(?:titled|called|entitled|title|named)\b/i.test(m[0])) t = m[1];
  if (!t && /["“][^"“”]{12,}["”]/.test(s)) return null; // a quoted title is a title
  let told = false; if (!t) { m = s.match(/\bevidence (?:that|for|against|of) (.{4,200})/i); if (m) t = cut(m[1]); }
  if (!t) { m = s.match(/\b(papers?|stud(?:y|ies)|articles?|works?)\b[^.?!]{0,30}? (?:(?:that|which|who) )?(?:first |have |has )?(?:show(?:s|ed|n)?|found|finds|demonstrated?s?|proved|proves|report(?:s|ed)?|argued|argues|claim(?:s|ed)?|disproved|refuted)(?: that)? (.{5,200})/i); if (m) { t = cut(m[2]); told = !/s$/i.test(m[1]); } }
  if (!t) { m = s.match(new RegExp(`\\b(?:${PLURAL})\\b[^.?!:]{0,60}?\\b(?:on|about|regarding|concerning|covering|into|exploring|examining|studying|around|of|for|say about|using)\\s+(.{3,220})`, "i")) || s.match(new RegExp(`\\b(?:a|an|one|any|another|top|recent|verified|key|relevant)\\b [^.?!:]{0,70}?\\b(?:${ONE})\\b[^.?!:]{0,60}?\\b(?:on|about|regarding|concerning|covering|into|examining|exploring|of)\\s+(.{3,220})`, "i")); if (m) t = cut(m[1]); }
  if (!t) { m = s.match(/\b(?:latest|recent|newest|new|current|key|top|find|list)\s+(?!work|paper|stud|research|literature|article|peer)([\p{L}\p{N}][^.?!:,]{3,80}?)\s+(?:research|papers|studies|work|literature|findings|publications|articles)\b/iu); if (m) t = m[1]; }
  if (!t && /^[\p{L}\p{N}][\p{L}\p{N} ,/'’+-]{5,70}$/u.test(s) && s.split(" ").length >= 2 && s.split(" ").length <= 8 && !/^(?:has|have|is|are|was|were|did|does|do|can|could|who|what|which|when|where|why|how|find|give|show|summari[sz]e|tell|name|list|cite|check|authors?|doi)\b/i.test(s) && !/\b(?:paper|article|study|author|doi|citation)s?\b/i.test(s)) t = s;
  if (!t) return null; t = cut(t); if (t.length < 3 || /^(?:it|this|that|them|these|those|the (?:paper|article|study))\b/i.test(t)) return null;
  const k = s.match(/\b(one|two|three|four|five|six|\d{1,2}) (?:[\p{L}-]+ ){0,4}(?:papers?|articles?|studies|study|reviews?|references|sources)\b/iu), single = /\b(?:a|an|one)\b (?:[\p{L}-]+,? ){0,5}(?:paper|article|study|review|meta-?analysis|publication|trial)\b/iu.test(s) && !/\b(?:papers|articles|studies|reviews|trials)\b/i.test(s);
  return { topic: t, n: k ? Math.min(6, NUM[k[1].toLowerCase()] || Number(k[1]) || 3) || 3 : single || told ? 1 : 3, peer, from: y ? (/^after/i.test(y[0]) ? String(+y[1] + 1) : y[1]) : span ? span[1] : null, to: span && !y ? span[2] : null };
}
// papers people call by a nickname that is not in the title; the record itself is still read live
const KNOWN = [
  [/\b(?:watson (?:and|&) crick|double helix)\b(?=[^?]*\b(?:1953|dna|structure|double helix|paper)\b)/i, { doi: "10.1038/171737a0" }],
  [/\barsenic[- ](?:life|based life|bacteri\w+|eating bacteri\w+)|\bGFAJ-1\b/i, { doi: "10.1126/science.1197258" }],
  [/\bhiggs\b(?=[^?]*\bCMS\b)(?=[^?]*\b(?:discover\w*|observ\w*|original|first|2012)\b)/i, { doi: "10.1016/j.physletb.2012.08.021" }],
  [/\bhiggs\b(?=[^?]*\b(?:discover\w*|observ\w*|original|first|2012)\b)/i, { doi: "10.1016/j.physletb.2012.08.020" }],
  [/\b(?:first|original)\b[^?]*\bcrispr\b[^?]*\b(?:tool|genome editing|gene editing|programmable)\b(?![^?]*\bby [A-Z])/i, { doi: "10.1126/science.1225829" }],
  [/\bBERT (?:paper|article)\b|\b(?:original|first) BERT\b/, { arxiv: "1810.04805" }],
  [/\bGPT-?3 (?:paper|article)\b/i, { arxiv: "2005.14165" }],
  [/\bresnet (?:paper|article)\b/i, { arxiv: "1512.03385" }],
  [/\bRAG (?:paper|article)\b/, { arxiv: "2005.11401" }],
  [/\bLoRA (?:paper|article)\b/, { arxiv: "2106.09685" }],
  [/\bAlphaFold ?2? (?:paper|article)\b/i, { doi: "10.1038/s41586-021-03819-2" }],
  [/\bAlphaGo (?:paper|article)\b/i, { doi: "10.1038/nature16961" }],
  [/\bcrispr\b(?=[^?]*\b(?:doudna|charpentier|jinek)\b)(?=[^?]*\bpaper\b)(?![^?]*\bediting\b)(?![^?]*\b(?:19|20)(?:0\d|1[013-9]|2\d)\b)/i, { doi: "10.1126/science.1225829" }],
  [/\bbitcoin (?:white ?paper|paper)\b|\bwhite ?paper\b[^?]*\bbitcoin\b|\bsatoshi nakamoto'?s? (?:white ?)?paper\b/i, { doi: "10.2139/ssrn.3440802", as: { year: "2008", journal: "self-published at bitcoin.org", journal_full: null, retracted: false } }],
  [/\bpage ?rank (?:paper|article)\b|\bpaper\b[^?]*\bintroduced page ?rank\b/i, { doi: "10.1016/s0169-7552(98)00110-x" }],
  [/\bLK-?99\b/i, { arxiv: "2307.12008" }],
  [/^(?=[^]*\bgravitational waves?\b)(?=[^]*\b(?:LIGO|2016|first (?:detect|observ|discover)\w*)\b)(?=[^]*\b(?:paper|article)\b)/i, { doi: "10.1103/physrevlett.116.061102" }],
  [/\balexnet\b/i, { doi: "10.1145/3065386" }],
  [/\bword2vec\b/i, { arxiv: "1301.3781" }],
  [/\b(?:original |first )?GANs? (?:paper|article)\b/, { arxiv: "1406.2661" }],
  [/\badam (?:optimi[sz]er )?(?:paper|article)\b|\bpaper\b[^?]*\bintroduced (?:the )?adam\b/i, { arxiv: "1412.6980" }],
  [/\b(?:ViT|vision transformer) (?:paper|article)\b/i, { arxiv: "2010.11929" }],
  [/\bCLIP (?:paper|article)\b/, { arxiv: "2103.00020" }],
  [/\bchain[- ]of[- ]thought (?:prompting )?(?:paper|article)\b/i, { arxiv: "2201.11903" }],
  [/\binstructgpt (?:paper|article)\b/i, { arxiv: "2203.02155" }],
  [/\bLSTM (?:paper|article)\b|\b(?:original|first) LSTM\b/i, { doi: "10.1162/neco.1997.9.8.1735" }],
  [/\bRSA (?:paper|article)\b/, { doi: "10.1145/359340.359342" }],
  [/\bdiffie[- ](?:and )?hellman\b[^?]*\bpaper\b/i, { doi: "10.1109/tit.1976.1055638" }],
  [/\bblack[- ]scholes (?:paper|article)\b/i, { doi: "10.1086/260062" }],
  [/\bprospect theory (?:paper|article)\b|\bpaper\b[^?]*\bintroduced prospect theory\b/i, { doi: "10.2307/1914185" }],
  [/\bturing test (?:paper|article)\b|\bturing'?s (?:1950 )?(?:paper|article)\b(?![^?]*\b(?:1936|computable|halting|morphogenesis)\b)/i, { doi: "10.1093/mind/lix.236.433" }],
  [/\bshannon'?s\b(?=[^?]*\b(?:1948|information theory|communication)\b)/i, { doi: "10.1002/j.1538-7305.1948.tb01338.x" }],
  [/\bEPR (?:paradox )?(?:paper|article)\b/, { doi: "10.1103/physrev.47.777" }],
  [/\bmilgram'?s?\b(?=[^?]*\b(?:obedience|1963|shock)\b)/i, { doi: "10.1037/h0040525" }],
  [/\bdunning[- –]kruger\b(?=[^?]*\b(?:paper|article|original|first|study)\b)/i, { doi: "10.1037/0022-3514.77.6.1121" }],
  [/\bdolly\b(?=[^?]*\b(?:sheep|clon\w+)\b)/i, { doi: "10.1038/385810a0" }],
  [/\b(?:first )?(?:image|picture|photo) of a black hole\b/i, { doi: "10.3847/2041-8213/ab0ec7" }],
  [/\bmapreduce (?:paper|article)\b/i, { doi: "10.1145/1327452.1327492" }],
  [/\b(?:first )?gravitational waves? (?:discovery|detection|observation)? ?(?:paper|article)\b|\bfirst (?:detection|observation) of gravitational waves\b/i, { doi: "10.1103/physrevlett.116.061102" }],
  [/\btransformers? (?:paper|article)\b(?![^?]*\b(?:papers|vision|on)\b)/i, { arxiv: "1706.03762" }],
];
// titles of preprints that neither Europe PMC nor Crossref holds under their own title, with the number at arXiv
const TITLES = { "attention is all you need": "1706.03762", "deep residual learning for image recognition": "1512.03385", "adam a method for stochastic optimization": "1412.6980", "generative adversarial networks": "1406.2661", "generative adversarial nets": "1406.2661", "bert pre training of deep bidirectional transformers for language understanding": "1810.04805", "language models are few shot learners": "2005.14165", "auto encoding variational bayes": "1312.6114", "denoising diffusion probabilistic models": "2006.11239", "learning transferable visual models from natural language supervision": "2103.00020", "playing atari with deep reinforcement learning": "1312.5602", "proximal policy optimization algorithms": "1707.06347", "very deep convolutional networks for large scale image recognition": "1409.1556", "neural machine translation by jointly learning to align and translate": "1409.0473", "distilling the knowledge in a neural network": "1503.02531", "chain of thought prompting elicits reasoning in large language models": "2201.11903", "training language models to follow instructions with human feedback": "2203.02155", "scaling laws for neural language models": "2001.08361", "llama open and efficient foundation language models": "2302.13971", "an image is worth 16x16 words transformers for image recognition at scale": "2010.11929", "batch normalization accelerating deep network training by reducing internal covariate shift": "1502.03167", "u net convolutional networks for biomedical image segmentation": "1505.04597", "efficient estimation of word representations in vector space": "1301.3781", "retrieval augmented generation for knowledge intensive nlp tasks": "2005.11401", "lora low rank adaptation of large language models": "2106.09685" };
export const preprintOf = (title) => TITLES[String(title || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()] || null;
// codes a paper is known by (LK-99, GFAJ-1): a paper that names none of them is another paper
export const codesIn = (text) => [...new Set((String(text).replace(/\b10\.\d{4,9}\/\S+/g, " ").match(/\b[A-Z][A-Za-z]{0,6}-\d{1,4}[A-Za-z]?\b/g) || []).filter((x) => !/^(covid|sars|cov|omega|type|phase|gpt|h\d)/i.test(x)))];
export const nickname = (text) => (/["“][^"“”]{12,}["”]|\b10\.\d{4,9}\/|\bpapers\b/.test(text) ? null : KNOWN.find(([re]) => re.test(text))?.[1] || null);
// "Which is stronger evidence: A or B?": study designs by how far they guard against bias
const RANK = [[/\b(?:systematic review|meta-?analys[ei]s)\b[^,;]*\b(?:randomi[sz]ed|RCTs?|controlled)\b/i, 7, "a meta-analysis of randomized trials"], [/\b(?:systematic review|meta-?analys[ei]s)\b/i, 6, "a systematic review or meta-analysis"], [/\b(?:randomi[sz]ed|RCT|double-blind)\b/i, 5, "a randomized trial"], [/\bcohort|prospective\b/i, 4, "a cohort study"], [/\bcase-?control\b/i, 3, "a case-control study"], [/\bcross-?sectional|observational|retrospective|survey\b/i, 2.5, "an observational study"], [/\bcase (?:series|reports?)\b/i, 2, "a case report or series"], [/\b(?:expert opinion|editorial|commentary|anecdot\w+)\b/i, 1, "an opinion"], [/\b(?:in vitro|cell (?:line|culture)|mouse|mice|animal|rat)\b/i, 1.5, "a laboratory or animal study"]];
const people = (s) => { const m = [...s.matchAll(/\b(\d{1,3}(?:,\d{3})+|\d+)\s+(?:[\p{L}-]+ )?(?:patients|participants|subjects|people|adults|children|women|men)\b/giu)].map((x) => Number(x[1].replace(/,/g, ""))); return m.length ? Math.max(...m) : null; };
export function evidence(text) {
  const s = clean(text); if (!/\b(?:strong(?:er|est)?|better|weigh|higher|more (?:reliable|weight|convincing|trustworthy)|trust|quality)\b/i.test(s) || !/\bevidence\b|\btrust\b|\breliable\b|\bweight\b/i.test(s)) return null;
  const m = s.match(/(?:[:,?]|\b(?:evidence|trust more|reliable|weight|between|is)\b)\s*((?:an?|one|the)\s.{10,260}?),?\s+(?:or|versus|vs\.?|and|than)\s+((?:an?|one|the)\s.{10,260}?)(?:\?|\.(?:\s|$)|$)/i); if (!m) return null;
  const P = [m[1], m[2]].map((x) => { const r = RANK.find(([re]) => re.test(x)); return r && { said: x.replace(/,? (?:reporting|showing|finding|with) (?:the )?(?:opposite|contrary|same|no|a different)\b.*$/i, "").trim(), r: r[1], kind: r[2], n: people(x) }; }); if (!P[0] || !P[1]) return null;
  const same = P[0].r === P[1].r, [a, b] = same ? [...P].sort((x, y) => (y.n || 0) - (x.n || 0)) : [...P].sort((x, y) => y.r - x.r); if (same && (a.n || 0) === (b.n || 0)) return null; const The = (x) => x.replace(/^(?:an?|one|the)\s/i, "the "), n = (x) => x.toLocaleString("en-US");
  const why = same ? `both are ${a.kind.replace(/^an? /, "")} evidence, and it has more people (${n(a.n)}${b.n ? ` against ${n(b.n)}` : ""})` : a.r >= 6 ? `it pools several studies${a.r === 7 ? " in which chance decided who got the treatment, so confounding is far smaller" : ""}${a.n && b.n && a.n > b.n ? `, and it covers ${n(a.n)} people against ${n(b.n)}` : ""}` : a.r === 5 ? "chance decided who got the treatment, so confounding is far smaller" : `${a.kind} guards better against bias than ${b.kind}`;
  return { stronger: a.said, answer: `${The(a.said).replace(/^t/, "T")}: ${why}.${!same && b.r <= 4 ? ` ${The(b.said).replace(/^t/, "T")} ${b.r <= 2 ? "can raise the question but not settle it" : "can show an association but not rule out other causes"}.` : ""} The better design still has to be well done: check the risk of bias${a.r >= 6 ? " in its trials and how far their results agree" : ", the dropouts and the size of the effect"}.` };
}
// "How many papers has X published?", "What is X's h-index?"
export const authorAsked = (text) => (text.match(/\b[Hh]ow many (?:papers|articles|works|publications|citations)[^?]*?\b(?:has|have|did|does|by|from) (?:Dr\.? |Prof(?:essor)?\.? )?((?:[\p{Lu}][\p{L}'.-]* ){1,3}[\p{Lu}][\p{L}'-]+)/u) || text.match(/\b((?:[\p{Lu}][\p{L}'.-]* ){1,3}[\p{Lu}][\p{L}'-]+?)(?:['’]s)? h-?index\b/u) || text.match(/\bh-?index (?:of|for) (?:Dr\.? |Prof(?:essor)?\.? )?((?:[\p{Lu}][\p{L}'.-]* ){1,3}[\p{Lu}][\p{L}'-]+)/u) || [])[1]?.replace(/^(?:What|Is|The|Give|Tell|Find) /, "") || null;
