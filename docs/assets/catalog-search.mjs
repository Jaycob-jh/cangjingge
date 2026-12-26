import {publicationYear,electrode} from './search-intent.mjs';
import {normalize,readingQuery,splitKeywords} from './reading-query.mjs';
// Search helpers for the public bibliography. Identifiers are matched exactly;
// title, author and journal terms remain substring-searchable.

const DOI_PREFIX_RE = /^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i;
const DOI_TOKEN_RE = /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,9}\/[^\s"']+)/ig;
const PUBMED_URL_RE = /https?:\/\/(?:www\.)?pubmed\.ncbi\.nlm\.nih\.gov\/([1-9]\d{0,8})(?!\d)(?:[/?#][^\s"'<>]*)?/ig;
const PMID_LABEL_RE = /\bpmid\s*[:#]?\s*([1-9]\d{0,8})\b/ig;

export function stripHtml(text) {
  return String(text ?? '').replace(/<\/?[a-z][^>]*>/gi, '').replace(/\s+/g, ' ').trim();
}
export const fold = value => String(value || "").normalize("NFKC").toLocaleLowerCase();

const removeUnpairedClosing = value => {
  let result = value;
  for (const [opening, closing] of [["(", ")"], ["[", "]"], ["{", "}"]]) {
    let opens = [...result].filter(char => char === opening).length;
    let closes = [...result].filter(char => char === closing).length;
    while (closes > opens && result.endsWith(closing)) {
      result = result.slice(0, -1);
      closes -= 1;
    }
  }
  return result;
};

export const normalizeDoi = value => {
  const raw = fold(value).trim();
  const isDoiUrl = /^https?:\/\/(?:dx\.)?doi\.org\//i.test(raw);
  let result = raw.replace(DOI_PREFIX_RE, "");
  if (isDoiUrl) {
    const queryIndex = result.indexOf("?");
    if (queryIndex >= 0) result = result.slice(0, queryIndex);
    const fragmentIndex = result.indexOf("#");
    if (fragmentIndex >= 0 && fragmentIndex < result.length - 1) result = result.slice(0, fragmentIndex);
  }
  try {
    result = decodeURIComponent(result);
  } catch {
    // Keep a malformed percent escape searchable rather than rejecting the DOI.
  }
  result = result.replace(/[.,;:，。；：、！？]+$/, "");
  return removeUnpairedClosing(result);
};

export const extractPubmedIds = value => {
  const text = String(value || "");
  const ids = [];
  if (/^\s*[1-9]\d{0,8}\s*$/.test(text)) ids.push(text.trim());
  for (const match of text.matchAll(PUBMED_URL_RE)) ids.push(match[1]);
  for (const match of text.matchAll(PMID_LABEL_RE)) ids.push(match[1]);
  return [...new Set(ids)];
};

export const identityText = record => fold([
  record.title,
  ...(record.authors || []),
  record.doi || "",
  record.journal || "",
  record.year || "",
  ...(record.aliases || []).filter(t=>!/^paper-/i.test(t)),
  normalizeDoi(record.doi || ""),
  record.url || "",
  ...extractPubmedIds(record.url),
  ...extractPubmedIds(record.pmid)
].join(" "));

// Match the vocabulary used by the public topic labels. Keep identifiers literal.
export function catalogTerms(text) {
  return splitKeywords(normalize(text).replace(/脑电图/g,'脑电'))
    .replace(/经颅光(?:生物调节|生物调控|刺激)|\bt[- ]?pbm\b|\btranscranial photo[- ]?biomodulation\b/g,' tpbm ')
    .replace(/经颅磁刺激|\btms\b|\btranscranial magnetic stimulation\b/g,' 经颅磁刺激 ')
    .replace(/经颅电刺激|\btranscranial electrical stimulation\b|\btes\b/g,' 经颅电刺激 ')
    .replace(/经颅直流电刺激/g,' tdcs ').replace(/经颅交流电刺激/g,' tacs ')
    .replace(/右侧?\s*前额叶/g,' right prefrontal ').replace(/左侧?\s*前额叶/g,' left prefrontal ')
    .replace(/前额叶/g,' prefrontal ')
    .replace(/[，、,；;]+/g,' ').trim().split(/\s+/).filter(Boolean);
}

const exactTerm = term => term.startsWith('paper-') || publicationYear(term) || electrode.test(term);
export const parseQuery = value => {
  const raw = fold(value).trim();
  const dois = [...raw.matchAll(DOI_TOKEN_RE)]
    .map(match => normalizeDoi(match[0]))
    .filter(Boolean);
  const pmids = [
    ...[...raw.matchAll(PUBMED_URL_RE)].map(match => match[1]),
    ...[...raw.matchAll(PMID_LABEL_RE)].map(match => match[1])
  ];
  const withoutIdentifiers = raw
    .replace(DOI_TOKEN_RE, " ")
    .replace(PUBMED_URL_RE, " ")
    .replace(PMID_LABEL_RE, " ");
  const textTerms = [];
  for (const term of catalogTerms(withoutIdentifiers)) {
    if (/^\d{6,9}$/.test(term)) pmids.push(term);
    else textTerms.push(term);
  }
  return {
    textTerms: [...new Set(textTerms)],
    matchText: textTerms.length ? readingQuery(textTerms.filter(term=>!exactTerm(term)).join(' ')) : null,
    dois: [...new Set(dois)],
    pmids: [...new Set(pmids)]
  };
};

// A collection label can list several interventions or diagnoses. Only use a
// single unambiguous modality as keyword evidence. Full labels stay in filters.
const modalities = {'02.04':'tpbm', '02.02':'经颅磁刺激', '02.03':'经颅电刺激'};
export const buildSearchIndex = records => new Map(records.map(record => [
  record.id,
  {
    id:fold(record.id),year:String(record.year),title:fold(record.title),
    text: normalize([identityText(record), ...(record.topics||[]).map(id=>modalities[id])].join(' ')),
    dois: new Set(record.doi ? [normalizeDoi(record.doi)] : []),
    pmids: new Set([
      ...extractPubmedIds(record.url),
      ...extractPubmedIds(record.pmid)
    ])
  }
]));

export const matchesQuery = (entry, parsedQuery) => {
  if (!entry) return false;
  const query = typeof parsedQuery === "string" ? parseQuery(parsedQuery) : parsedQuery;
  return query.dois.every(doi => entry.dois.has(doi)) &&
    query.pmids.every(pmid => entry.pmids.has(pmid)) &&
    query.textTerms.every(term => {
      if(term.startsWith('paper-'))return entry.id===term;
      if(publicationYear(term))return entry.year===term;
      if(electrode.test(term))return new RegExp('(?:^|[^a-z0-9])'+term+'(?![a-z0-9])','i').test(entry.title);
      return true;
    }) && (!query.matchText || query.matchText(entry.text));
};

export {structured} from './search-intent.mjs';
