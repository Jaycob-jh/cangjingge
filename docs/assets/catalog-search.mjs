// Search helpers for the public bibliography. Identifiers are matched exactly;
// title, author and journal terms remain substring-searchable.

const DOI_PREFIX_RE = /^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i;
const DOI_TOKEN_RE = /(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)?(10\.\d{4,9}\/[^\s"']+)/ig;
const PUBMED_URL_RE = /https?:\/\/(?:www\.)?pubmed\.ncbi\.nlm\.nih\.gov\/([1-9]\d{0,8})(?!\d)(?:[/?#][^\s"'<>]*)?/ig;
const PMID_LABEL_RE = /\bpmid\s*[:#]?\s*([1-9]\d{0,8})\b/ig;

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
  record.id,
  ...(record.aliases || []),
  normalizeDoi(record.doi || ""),
  record.url || "",
  ...extractPubmedIds(record.url),
  ...extractPubmedIds(record.pmid)
].join(" "));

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
  for (const term of withoutIdentifiers.split(/\s+/).filter(Boolean)) {
    if (/^\d{6,9}$/.test(term)) pmids.push(term);
    else textTerms.push(term);
  }
  return {
    textTerms: [...new Set(textTerms)],
    dois: [...new Set(dois)],
    pmids: [...new Set(pmids)]
  };
};

export const buildSearchIndex = records => new Map(records.map(record => [
  record.id,
  {
    text: identityText(record),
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
    query.textTerms.every(term => entry.text.includes(term));
};
