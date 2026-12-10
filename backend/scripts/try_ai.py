"""Manual verification script to run the 3 core samples against live Gemini."""
import json
import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

import django  # noqa: E402

django.setup()

from analysis.pipeline import run  # noqa: E402


def main() -> None:
    """Load the first 3 sample fixtures and print analysis summaries."""
    fixtures_path = BACKEND_DIR / "analysis" / "tests" / "fixtures" / "samples.json"
    samples = json.loads(fixtures_path.read_text(encoding="utf-8"))[:3]

    for sample in samples:
        result = run(sample["text"], use_ai=True)
        counts = {
            status: sum(1 for it in result["items"] if it["status"] == status)
            for status in ("confirmed", "unclear", "missing")
        }
        print("=" * 60)
        print(f"Sample: {sample['id']} ({sample['label']})")
        print(f"Mode: {result['mode']} | Meta: {result['meta']}")
        if result["notice"]:
            print(f"Notice: {result['notice']}")
        print(f"Counts: {counts}")
        print("Questions:")
        for q in result["questions"]:
            print(f"  - [{q['priority']}] {q['text']}")


if __name__ == "__main__":
    main()
