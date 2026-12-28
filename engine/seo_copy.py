"""Write the SEO summary + FAQ for each published book.

Reads each book's lesson narration (engine-data/<dir>/lesson-*/script.txt) and
asks Claude for an original, written summary grounded in it. Facts the site
controls (lesson count, minutes, free lesson, trial) are added by code, not by
the model, so they are always right. Output: site/seo-copy.json, keyed by book
id, in the shape the website's prerender reads (src/seo.copy.json).

  python -m engine.seo_copy                 # every published book not yet written
  python -m engine.seo_copy --only deep-work,grit --force
  python -m engine.seo_copy --skip atomic-habits --workers 4 --commit
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed

from .config import CONFIG, log
from .llm import LLM, cost_usd, new_usage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
OUT = os.path.join(SITE, "seo-copy.json")

SYSTEM = """You write the written summary that sits under an animated book summary on VisualGrowth, a site of short narrated, animated lessons.

The page must win the search "<book title> summary" by being genuinely useful: clear, specific, well organised and accurate.

Rules:
- Ground every claim in the lesson narration you are given. Do not invent statistics, dates, studies, names or quotes that are not in it. If no narration is given, stay with the book's central, widely known ideas as described in the outline, and keep specifics general.
- Write entirely in your own words. Never reproduce the book's text. No quotations longer than six words, and use at most two short quotes in the whole summary.
- American English, plain and warm, like a smart friend explaining the book. No hype, no filler, no "In this summary we will".
- Attribute ideas to the author ("Clear argues", "Housel suggests") rather than stating contested claims as fact.
- Structure: 5 to 7 sections that follow the book's main ideas in order. Each section has a short descriptive heading (not a question, no numbering) and 1 to 3 paragraphs of 50 to 110 words. Total 750 to 1,150 words.
- metaDescription: 120 to 155 characters, includes the book title and the author's surname, says what the reader learns, ends with "Lesson 1 is free." Count carefully.
- faq: exactly 2 questions people actually search about this book's ideas (for example "What is <book> about?" and one on its best-known concept). Answers 30 to 60 words each.

Reply with JSON only, no code fence:
{"metaDescription": "...", "sections": [{"h": "...", "p": ["...", "..."]}], "faq": [{"q": "...", "a": "..."}]}"""


def scripts_for(book: dict) -> str:
    parts = []
    for path in sorted(glob.glob(os.path.join(ROOT, "engine-data", book["dir"], "lesson-*", "script.txt"))):
        text = open(path, encoding="utf8").read()
        text = re.sub(r"^\[[a-z0-9_]+\]\s*", "", text, flags=re.M)  # drop scene art tags
        parts.append(f"--- {os.path.basename(os.path.dirname(path))} ---\n{text.strip()}")
    return "\n\n".join(parts)


def published_lessons(book: dict) -> list[dict]:
    out = []
    for i, l in enumerate(book.get("lessons", []), start=1):
        if not os.path.exists(os.path.join(SITE, book["dir"], f"lesson-{i:02d}.html")):
            break
        out.append(l)
    return out


def parse(text: str) -> dict:
    text = text.strip()
    start, end = text.find("{"), text.rfind("}")
    return json.loads(text[start : end + 1])


def check(c: dict) -> list[str]:
    problems = []
    md = c.get("metaDescription", "")
    if not 100 <= len(md) <= 160:
        problems.append(f"metaDescription is {len(md)} chars")
    secs = c.get("sections", [])
    if not 4 <= len(secs) <= 8:
        problems.append(f"{len(secs)} sections")
    words = sum(len(p.split()) for s in secs for p in s.get("p", []))
    if not 600 <= words <= 1400:
        problems.append(f"{words} words")
    if len(c.get("faq", [])) != 2:
        problems.append("faq must have 2 entries")
    return problems


def write_one(book: dict, usage: dict) -> dict:
    lessons = published_lessons(book)
    outline = "\n".join(f"{i}. {l['t']} - {l.get('b', '')}" for i, l in enumerate(lessons, 1))
    narration = scripts_for(book)
    user = (
        f"Book: {book['title']} by {book['author']}\n\nAbout the book:\n{book.get('blurb', '')}\n\n"
        f"Lesson outline:\n{outline}\n\n"
        + (f"Lesson narration (your source of facts):\n{narration}" if narration else "No narration is available for this book.")
    )
    llm = LLM(usage)
    last = []
    for attempt in range(2):
        prompt = user if not last else user + "\n\nYour previous answer had problems: " + "; ".join(last) + ". Fix them."
        c = parse(llm.ask(SYSTEM, prompt, max_tokens=12000, label=f"seo copy {book['id']}"))
        last = check(c)
        if not last:
            break
    if last:
        raise RuntimeError(f"{book['id']}: {'; '.join(last)}")

    n = len(lessons)
    mins = max(1, round(sum(l.get("d", 0) for l in lessons) / 60))
    noun = "lesson" if n == 1 else "lessons"
    c["sections"].append(
        {
            "h": f"What these {n} animated {noun} cover",
            "p": [
                f"VisualGrowth turns {book['title']} into {n} short narrated, animated {noun}, one idea at a time, "
                f"about {mins} minutes in total. It is an independent introduction to the ideas and does not replace reading the book itself."
            ],
        }
    )
    c["faq"] += [
        {"q": f"How long is the VisualGrowth summary of {book['title']}?", "a": f"It has {n} narrated, animated {noun} totalling about {mins} minutes."},
        {
            "q": "Can I try it for free?",
            "a": "Yes. Lesson 1 plays free with no payment needed. The rest of the lessons are part of VisualGrowth Premium, which starts with a 7-day free trial.",
        },
        {
            "q": "Does this replace reading the book?",
            "a": "No. VisualGrowth gives an independent, visual introduction to the ideas. It is not affiliated with the author or publisher, and the book contains far more detail and examples.",
        },
    ]
    c["summaryHeading"] = f"{book['title']} summary: the key ideas"
    c["source"] = "narration" if narration else "outline"
    return {k: c[k] for k in ("metaDescription", "summaryHeading", "sections", "faq", "source")}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="comma-separated book ids")
    ap.add_argument("--skip", default="", help="comma-separated book ids to leave alone")
    ap.add_argument("--force", action="store_true", help="rewrite books that already have copy")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--commit", action="store_true")
    a = ap.parse_args()

    books = json.load(open(os.path.join(SITE, "books.json"), encoding="utf8"))["books"]
    done = json.load(open(OUT, encoding="utf8")) if os.path.exists(OUT) else {}
    only = {x.strip() for x in a.only.split(",") if x.strip()}
    skip = {x.strip() for x in a.skip.split(",") if x.strip()}
    todo = [
        b
        for b in books
        if published_lessons(b) and b["id"] not in skip and (not only or b["id"] in only) and (a.force or b["id"] not in done)
    ]
    log(f"seo copy: {len(todo)} books to write with {CONFIG['claude_model']}")

    usage, failed = new_usage(), []
    with ThreadPoolExecutor(max_workers=a.workers) as pool:
        jobs = {pool.submit(write_one, b, usage): b["id"] for b in todo}
        for job in as_completed(jobs):
            bid = jobs[job]
            try:
                done[bid] = job.result()
                log(f"  ok {bid} ({done[bid]['source']})")
            except Exception as e:  # keep going; report at the end
                failed.append(f"{bid}: {e}")
                log(f"  FAILED {bid}: {e}")
            with open(OUT, "w", encoding="utf8") as f:
                json.dump(dict(sorted(done.items())), f, ensure_ascii=False, indent=1)
                f.write("\n")

    log(f"seo copy: {len(todo) - len(failed)} written, {len(failed)} failed, cost about ${cost_usd(usage)}")
    for f in failed:
        log(f"  {f}")
    if a.commit and len(todo) > len(failed):
        subprocess.run(["git", "add", OUT], check=True, cwd=ROOT)
        subprocess.run(["git", "commit", "-m", f"SEO copy for {len(todo) - len(failed)} books"], check=True, cwd=ROOT)
        subprocess.run(["git", "push"], check=True, cwd=ROOT)
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
