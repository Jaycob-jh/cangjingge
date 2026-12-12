"""Refresh external locators without changing curated catalog or reading progress.
Run from the project root, with a private output folder outside the repository.
"""

import argparse
import json
from pathlib import Path
import re
import subprocess
import time
import unicodedata
from urllib.parse import urlencode
from xml.etree import ElementTree as ET


def norm(s):
    return "".join(
        ch for ch in unicodedata.normalize("NFKC", s).casefold() if ch.isalnum()
    )


def pubmed(r):
    found = re.search(r"pubmed\.ncbi\.nlm\.nih\.gov/(\d+)", r.get("url", ""))
    return str(r.get("pmid") or (found[1] if found else ""))


def get(endpoint, **params):
    url = (
        "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"
        + endpoint
        + ".fcgi?"
        + urlencode(params)
    )
    for attempt in range(3):
        time.sleep(0.42 + attempt)
        try:
            args = ["curl", "-fsS", "--max-time", "22", "--compressed"]
            if __import__("os").name == "nt":
                args.extend(["--ssl-revoke-best-effort", "--noproxy", "*"])
            return ET.fromstring(subprocess.check_output(args + [url]))
        except (ET.ParseError, subprocess.CalledProcessError):
            if attempt == 2:
                return ET.Element("unavailable")


def batches(rows, size):
    for i in range(0, len(rows), size):
        yield rows[i : i + size]


def verify(r, article):
    if article.tag == "PubmedBookArticle":
        book = article.find("BookDocument")
        if book is None:
            return
        pid = book.findtext("PMID", "")
        doi = book.findtext("./ArticleIdList/ArticleId[@IdType='doi']", "").lower()
        title = book.find("ArticleTitle")
        if (
            pid != pubmed(r)
            or not pid
            or not doi
            or doi != (r.get("doi") or "").lower()
        ):
            return
        if title is None or norm("".join(title.itertext())) != norm(r["title"]):
            return
        return dict(
            pmid=pid,
            doi=doi,
            types=["Book Chapter"],
            hasAbstract=bool(book.findtext("Abstract/AbstractText")),
        )
    ids = {
        n.get("IdType"): n.text or ""
        for n in article.findall("./PubmedData/ArticleIdList/ArticleId")
    }
    pid = article.findtext("./MedlineCitation/PMID", "")
    if not pid.isdigit() or (pubmed(r) and pubmed(r) != pid):
        return
    doi = (r.get("doi") or "").strip().lower()
    title = article.find("./MedlineCitation/Article/ArticleTitle")
    reported = ids.get("doi", "").strip().lower()
    if doi and reported and reported != doi:
        return
    if not reported:
        journal_year = article.findtext(
            "./MedlineCitation/Article/Journal/JournalIssue/PubDate/Year", ""
        )
        surname = article.findtext(
            "./MedlineCitation/Article/AuthorList/Author/LastName", ""
        )
        first = (r.get("authors") or [""])[0]
        if (
            not pubmed(r)
            or not surname
            or norm(surname) not in norm(first)
            or journal_year != str(r.get("year"))
        ):
            return
    if not doi or not pubmed(r) or not reported:
        if (
            title is None
            or not norm(r["title"])
            or norm("".join(title.itertext())) != norm(r["title"])
        ):
            return
    result = dict(
        pmid=pid,
        doi=doi,
        hasAbstract=any(
            "".join(n.itertext()).strip()
            for n in article.findall("./MedlineCitation/Article/Abstract/AbstractText")
        ),
    )
    if re.fullmatch(r"PMC\d+", ids.get("pmc", "")):
        result["pmcid"] = ids["pmc"]
    kinds = [
        n.text
        for n in article.findall(
            "./MedlineCitation/Article/PublicationTypeList/PublicationType"
        )
        if n.text
        and n.text != "Journal Article"
        and not n.text.startswith("Research Support")
    ]
    if kinds:
        result["types"] = kinds
    return result


license_pattern = re.compile(
    r"https?://creativecommons\.org/(?:licenses/by/[1-4]\.0(?:/[a-z-]+)?|publicdomain/zero/1\.0)/?",
    re.I,
)


def abstract(item, xml):
    record_id, expected = item
    pmc = expected["pmcid"]
    for node in xml.iter():
        node.tag = node.tag.split("}", 1)[-1]
    m = xml.find("./front/article-meta")
    if m is None:
        return record_id, None, "article-metadata-missing"
    ids = {
        n.get("pub-id-type"): n.text.strip().lower()
        for n in m.findall("article-id")
        if n.text
    }
    if ids.get("doi") != expected["doi"] or (
        ids.get("pmid") and ids["pmid"] != expected["pmid"]
    ):
        return record_id, None, "jats-id-mismatch"
    licenses = []
    permissions = m.find("permissions")
    if permissions is not None:
        for child in permissions.iter():
            for value in child.attrib.values():
                if license_pattern.fullmatch(value):
                    licenses.append(value)
    if len(set(licenses)) != 1:
        return record_id, None, "license-unconfirmed"
    content = next(
        (
            n
            for n in m.findall("abstract")
            if not n.get("abstract-type")
            and not any(a != "en" for k, a in n.attrib.items() if k.endswith("}lang"))
        ),
        None,
    )
    if content is None or content.find(".//permissions") is not None:
        return record_id, None, "abstract-not-eligible"

    def flatten(n):
        return " ".join("".join(n.itertext()).split())

    paragraphs = []
    for n in content.iter():
        if n.tag in {"title", "p"}:
            t = flatten(n)
            if t:
                paragraphs.append(t)
    text = "\n\n".join(paragraphs) if paragraphs else flatten(content)
    if not 100 <= len(text) <= 8000:
        return record_id, None, "abstract-length"
    author_list = []
    for author in m.findall("./contrib-group/contrib[@contrib-type='author']"):
        name = author.find("name")
        if name is not None:
            author_name = " ".join(
                filter(None, [name.findtext("given-names"), name.findtext("surname")])
            )
            if author_name:
                author_list.append(author_name)
        elif author.findtext("collab"):
            author_list.append(author.findtext("collab"))
    if not author_list:
        return record_id, None, "jats-authors-missing"
    return (
        record_id,
        dict(
            pmcid=pmc,
            doi=expected["doi"],
            license=licenses[0].replace("http://", "https://"),
            authors=author_list,
            text=text,
        ),
        None,
    )


def batch_abstracts(items):
    time.sleep(0.45)
    ids = ",".join(
        hit["pmcid"][3:] for _, hit in items if re.fullmatch(r"PMC\d+", hit["pmcid"])
    )
    endpoint = (
        "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=" + ids
    )
    for attempt in range(2):
        try:
            result = subprocess.run(
                (
                    ["curl", "-fsS", "--compressed", "--max-time", "25", endpoint]
                    if __import__("os").name != "nt"
                    else [
                        "curl.exe",
                        "--noproxy",
                        "*",
                        "--ssl-revoke-best-effort",
                        "--compressed",
                        "-fsS",
                        "--max-time",
                        "25",
                        endpoint,
                    ]
                ),
                capture_output=True,
                check=True,
            )
            xml = ET.fromstring(result.stdout)
            break
        except (subprocess.CalledProcessError, ET.ParseError):
            if attempt:
                return [(key, None, "jats-batch-unavailable") for key, _ in items]
            time.sleep(1.5)
    for element in xml.iter():
        element.tag = element.tag.split("}", 1)[-1]
    articles = [xml] if xml.tag == "article" else xml.findall("article")
    records = {}
    for article in articles:
        for node in article.findall("./front/article-meta/article-id"):
            if node.get("pub-id-type") in {"pmc", "pmcid"} and node.text:
                raw = node.text.strip().upper()
                records[raw if raw.startswith("PMC") else "PMC" + raw] = article
    return [
        (
            abstract(item, records[item[1]["pmcid"]])
            if item[1]["pmcid"] in records
            else (item[0], None, "jats-id-missing")
        )
        for item in items
    ]


def dump(path, obj):
    path.write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8"
    )


def supplemental(folder, fetch):
    verified = json.loads((folder / "verified.json").read_text("utf8"))
    root = Path("assets/catalog-abstracts")
    index = json.loads((root / "index.json").read_text("utf8"))
    catalog = json.loads(Path("assets/catalog.json").read_text("utf8"))["records"]
    records = {r["id"]: r for r in catalog}
    if fetch:
        todo = [
            (k, v)
            for k, v in verified.items()
            if k not in index
            and v.get("pmcid")
            and v.get("doi")
            and v.get("hasAbstract")
        ]
        collected = {"records": {}, "deferred": {}}
        for batch in batches(todo, 16):
            for key, item, error in batch_abstracts(batch):
                if error:
                    collected["deferred"][key] = error
                else:
                    collected["records"][key] = item
            dump(folder / "abstract-batch-checked.json", collected)
        return
    checked = json.loads((folder / "abstract-batch-checked.json").read_text("utf8"))[
        "records"
    ]
    added = []
    for digit in "0123456789abcdef":
        path = root / (digit + ".json")
        shard = json.loads(path.read_text("utf8"))
        previous = len(shard)
        info_path = root / ("info-" + digit + ".json")
        info = json.loads(info_path.read_text("utf8")) if info_path.exists() else {}
        for key, hit in verified.items():
            if not key.startswith("paper-" + digit) or key not in records:
                continue
            row = records[key]
            if (
                pubmed(row) != hit["pmid"]
                or (row.get("doi") or "").strip().lower() != hit["doi"]
            ):
                continue
            if key in info and info[key]["pmid"] != hit["pmid"]:
                continue
            info[key] = {
                k: hit[k]
                for k in ("pmid", "doi", "hasAbstract", "types", "pmcid")
                if k in hit
            }
            if (
                key not in checked
                or key in index
                or key in shard
                or row.get("abstract")
            ):
                continue
            item = checked[key]
            if not (
                item["doi"]
                and hit["doi"] == item["doi"]
                and hit.get("pmcid") == item["pmcid"]
                and license_pattern.fullmatch(item["license"])
                and item["authors"]
                and item["text"]
            ):
                raise ValueError("Mismatch in verified abstract " + key)
            shard[key] = {
                k: item[k] for k in ("doi", "pmcid", "license", "authors", "text")
            }
            index[key] = digit
            added.append(key)
        if len(shard) > previous:
            dump(path, shard)
        dump(info_path, info)
    if added:
        dump(root / "index.json", index)
    print("New abstracts", len(added), "total", len(index))
    if added:
        dump(folder / "added-abstracts.json", added)


def run(folder):
    records = json.loads(Path("assets/catalog.json").read_text("utf8"))["records"]
    known = {pubmed(r): r for r in records if pubmed(r)}
    missing = {r["doi"].lower(): r for r in records if not pubmed(r) and r.get("doi")}
    extra = set()
    for group in batches(list(missing), 16):
        term = " OR ".join('"' + d.replace('"', "") + '"[AID]' for d in group)
        extra.update(
            n.text
            for n in get("esearch", db="pubmed", term=term, retmax=100).findall(
                "./IdList/Id"
            )
        )
    hits, ambiguous = {}, set()
    for group in batches(sorted(set(known) | extra), 55):
        xml = get("efetch", db="pubmed", id=",".join(group), retmode="xml")
        for article in list(xml.findall("PubmedArticle")) + list(
            xml.findall("PubmedBookArticle")
        ):
            pid = article.findtext("./MedlineCitation/PMID") or article.findtext(
                "./BookDocument/PMID"
            )
            doi = article.findtext(
                "./PubmedData/ArticleIdList/ArticleId[@IdType='doi']", ""
            ).lower()
            record = known.get(pid) or missing.get(doi)
            if not record or pid not in group:
                continue
            hit = verify(record, article)
            if hit:
                key = record["id"]
                if key in hits and hits[key] != hit:
                    ambiguous.add(key)
                hits[key] = hit
        print("verified", len(hits), flush=True)
        (folder / "progress.json").write_text(json.dumps(hits), "utf8")
    for key in ambiguous:
        hits.pop(key, None)
    unresolved = [r["id"] for r in records if r["id"] not in hits]
    (folder / "unresolved.json").write_text(json.dumps(unresolved), "utf8")
    (folder / "verified.json").write_text(json.dumps(hits, ensure_ascii=False), "utf8")
    print("unresolved", len(unresolved), "verified", len(hits))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument(
        "--step",
        choices=["lookup", "verify-xml", "supplement"],
        default="lookup",
        help="Run in order. Only supplement writes the public shards after review.",
    )
    args = parser.parse_args()
    path = args.output.resolve()
    if path.is_relative_to(Path.cwd().resolve()):
        parser.error("Keep audit files outside the public repository")
    path.mkdir(exist_ok=True, parents=True)
    if args.step == "lookup":
        run(path)
    else:
        supplemental(path, args.step == "verify-xml")
