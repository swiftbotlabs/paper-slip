// What the words of this subject mean, for questions that name nothing to look up.
export const TERMS = [
  ["(?:DOI|digital object identifier)(?: \\(DOI\\))?", "A DOI, or Digital Object Identifier, is a permanent code for a paper or other work, such as 10.1000/182. Putting https://doi.org/ in front of it leads to the work even if its page moves."],
  ["preprint", "A preprint is a paper shared publicly before peer review, for example on arXiv or bioRxiv. Its findings have not been checked by referees."],
  ["(?:paper )?retraction|retracted paper", "A retraction withdraws a published paper because its findings are no longer considered reliable, through error or misconduct. The paper stays online, marked as retracted, and should not be cited as evidence."],
  ["(?:retraction) (?:and|vs\\.?|versus|or) (?:correction|erratum)|(?:correction|erratum) (?:and|vs\\.?|versus|or) (?:retraction)", "A correction fixes an error and the paper stands. A retraction withdraws the paper because its findings can no longer be relied on."],
  ["peer review", "Peer review is the check of a paper by independent experts in its field before a journal publishes it. They judge the method and the reasoning; they do not repeat the work."],
  ["(?:systematic review) (?:and|vs\\.?|versus|or) (?:meta-?analysis)|(?:meta-?analysis) (?:and|vs\\.?|versus|or) (?:systematic review)", "A systematic review finds and judges all studies on a question by a set method. A meta-analysis is the statistics that pools their results into one estimate. Many systematic reviews contain one, but not all."],
  ["meta-?analysis", "A meta-analysis pools the results of several studies of the same question into one estimate, giving larger and more precise studies more weight."],
  ["h-?index", "An author's h-index is the largest number h such that h of their papers have each been cited at least h times."],
  ["impact factor|journal impact factor", "A journal's impact factor for a year is the number of citations that year to what it published in the two years before, divided by the number of citable items in those two years. It describes the journal, not a single paper."],
  ["arXiv", "arXiv is a free archive of preprints, mainly in physics, mathematics and computer science, run by Cornell University. Papers there are moderated but not peer reviewed."],
];
