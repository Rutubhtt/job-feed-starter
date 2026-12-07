# NOTES

- **What broke:** `normalize_city` looked up aliases with the original case, so "Bangalore" was missed. `min_years` took the last number, so "0-2 yrs" counted as 2 and freshers dropped out. `dedupe` was case-sensitive ("DATA ANALYST" vs "Data Analyst", "pune" vs "Pune").
- **Also broke (no test for it):** `fresher_feed` removed duplicates before filtering, so a senior post could knock out a fresher post with the same company + title + city. That lost 12 fresher jobs.
- **What I changed:** lowercase alias lookup, smallest number in `min_years`, dedupe key = lowercase company + title + normalized city, and filter freshers first, then dedupe. Tests not edited, 3/3 pass, feed has 176 jobs.
- **Frontend:** `build_feed.py` writes `docs/fresher.json` (newest first) from `fresher_feed()`, so the rules live only in Python. `docs/` is a mobile-first HTML/CSS/Bootstrap page with a city filter and search (title or company), served by GitHub Pages.
- **Threw away:** rewriting the cleaning in JS (two copies would drift), an Angular build (too heavy for one page), and fancier ticket-style CSS (kept it simple).
- **Limits:** backend track not done. Deduping by URL without `?utm_` would match the 25 real copies better (206 jobs), but it changes what `dedupe` means, so I kept the documented key. That key merges 30 posts that are actually different.
- **Left as is:** 17 "Senior Software Engineer" posts are tagged Fresher/Internship in the data, and `load()` only works when run from the repo root.
