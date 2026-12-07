"""Build docs/fresher.json (the data the web page shows) from data/jobs.json.

Run it from the project folder:  python build_feed.py
The cleaning rules live only in jobfeed/feed.py, so the page and the tests always agree.
"""
import json
from pathlib import Path

from jobfeed.feed import load, fresher_feed

ROOT = Path(__file__).parent

jobs = fresher_feed(load(ROOT / "data" / "jobs.json"))
jobs.sort(key=lambda j: j["posted_on"], reverse=True)  # newest first (dates are YYYY-MM-DD)

out = ROOT / "docs" / "fresher.json"
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(jobs, indent=2))
print(f"Wrote {len(jobs)} jobs to {out}")
