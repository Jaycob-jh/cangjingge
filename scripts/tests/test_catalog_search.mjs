import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildSearchIndex,
  identityText,
  matchesQuery,
  normalizeDoi,
  parseQuery
} from "../../assets/catalog-search.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const record = {
  id: "paper-abc",
  aliases: ["legacy-id"],
  title: "A human tPBM study",
  authors: ["Doe J"],
  doi: "10.1234/Example(foo)",
  journal: "Example Journal",
  year: 2026,
  url: "https://pubmed.ncbi.nlm.nih.gov/31223106/?utm_source=test#abstract"
};
const index = buildSearchIndex([record]);
const entry = index.get(record.id);

assert.equal(normalizeDoi("https://doi.org/10.1234/Example(foo)?utm_source=test#abstract"), "10.1234/example(foo)");
assert.equal(normalizeDoi("doi:10.1234/Example(foo)."), "10.1234/example(foo)");
assert.equal(normalizeDoi("doi:10.1234/Example(foo).。"), "10.1234/example(foo)");
assert.equal(normalizeDoi("10.1234/Example)"), "10.1234/example");
assert.equal(normalizeDoi("10.1234/Example(foo))"), "10.1234/example(foo)");
assert.match(identityText(record), /31223106/);
assert.equal(matchesQuery(entry, parseQuery("https://doi.org/10.1234/Example(foo)")), true);
assert.equal(matchesQuery(entry, parseQuery("10.1234/example(fo")), false);
assert.equal(matchesQuery(entry, parseQuery("https://pubmed.ncbi.nlm.nih.gov/31223106/?utm_source=test#abstract")), true);
assert.equal(matchesQuery(entry, parseQuery("PMID: 3122310")), false);
assert.equal(matchesQuery(entry, parseQuery("31223106")), true);
assert.ok(matchesQuery(entry, parseQuery("human Doe")));
assert.ok(matchesQuery(entry, parseQuery("legacy-id")));

const doiOnly = {
  id: "doi-only",
  title: "Numeric DOI",
  authors: [],
  doi: "10.9999/31223106",
  journal: "Example",
  year: 2026
};
assert.equal(matchesQuery(buildSearchIndex([doiOnly]).get(doiOnly.id), parseQuery("PMID: 31223106")), false);

const catalog = JSON.parse(
  fs.readFileSync(path.join(root, "data/catalog.json"), "utf8"),
);
const catalogIndex = buildSearchIndex(catalog.records);
for (const item of catalog.records.filter((item) => item.doi)) {
  assert.equal(
    matchesQuery(catalogIndex.get(item.id), parseQuery("https://doi.org/" + item.doi)),
    true,
    "DOI should resolve exactly: " + item.doi,
  );
}
for (const item of catalog.records.filter((item) => /pubmed\.ncbi\.nlm\.nih\.gov\/\d+/.test(item.url || ""))) {
  assert.equal(
    matchesQuery(catalogIndex.get(item.id), parseQuery(item.url)),
    true,
    "PubMed URL should resolve exactly: " + item.url,
  );
}

for (const item of catalog.records.filter(record => record.pmid)) {
  const query = parseQuery('PMID: '+item.pmid);
  const matches = [...catalogIndex].filter(([, entry]) => matchesQuery(entry, query));
  assert.deepEqual(matches.map(([id]) => id), [item.id]);
}
console.log("catalog search identity tests passed");
