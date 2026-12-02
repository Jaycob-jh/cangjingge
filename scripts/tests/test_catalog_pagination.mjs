import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const page = fs.readFileSync(path.join(root, "library/index.qmd"), "utf8");
const script = fs.readFileSync(path.join(root, "assets/catalog.js"), "utf8");
const styles = fs.readFileSync(path.join(root, "assets/styles.css"), "utf8");

const topPagination = page.match(/<nav class="zk-catalog-pagination zk-catalog-pagination-top"[\s\S]*?<\/nav>/)?.[0];
assert.ok(topPagination, "mobile pagination should appear before the result list");
assert.match(topPagination, /data-catalog-pagination="top"/);
assert.match(topPagination, /aria-label="文献分页（结果前）"/);
assert.match(topPagination, /data-catalog-page="prev"/);
assert.match(topPagination, /data-catalog-page="next"/);
assert.ok(page.indexOf(topPagination) < page.indexOf('<div id="catalog-results">'));
assert.match(page, /data-catalog-pagination="bottom"/);
assert.match(script, /querySelectorAll\('\[data-catalog-page="prev"\]'\)/);
assert.match(script, /querySelectorAll\('\[data-catalog-page="next"\]'\)/);
assert.match(script, /pageNumbers\.forEach/);
assert.match(script, /previousButtons\.forEach/);
assert.match(script, /nextButtons\.forEach/);
assert.match(script, /topPagination\.hidden = pages <= 1/);
assert.match(styles, /@media \(max-width: 767px\)[\s\S]*?zk-catalog-pagination-top:not\(\[hidden\]\) \{ display: flex/);
assert.match(styles, /zk-catalog-pagination-top \{ display: none/);
assert.match(styles, /zk-catalog-pagination\[hidden\] \{ display: none !important/);
console.log("catalog pagination source checks passed");
