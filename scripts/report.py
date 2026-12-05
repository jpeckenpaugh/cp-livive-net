#!/usr/bin/env python3
"""Generate the CI build report (report.md, index.html, report.pdf).

Reads:
  * the pytest JUnit XML (artifacts/junit.xml, written by ``pytest --junitxml``),
  * the screenshots in ``artifacts/screenshots/*.png`` (from scripts/screenshots.py),
  * the plain-text DOM snapshots in ``artifacts/text/*.txt`` (report.md only),
  * build metadata from ``GITHUB_*`` env vars (plus timestamp and node/python
    versions captured live).

Produces, in ``artifacts/``:
  * ``report.md``   — Markdown report (title/timestamp, build table, test
                      results, embedded screenshots, text snapshots).
  * ``index.html``  — the same report as standalone, print-friendly HTML
                      (screenshots only, no text-snapshot appendix).
  * ``report.pdf``  — ``index.html`` rendered to PDF via Playwright Chromium.

Usage:
    python scripts/report.py
"""

import os
import subprocess
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

try:
    import markdown as md_lib
except ImportError:  # pragma: no cover
    md_lib = None

REPO_ROOT = Path(__file__).resolve().parent.parent
ARTIFACTS = REPO_ROOT / "artifacts"
SCREENSHOTS_DIR = ARTIFACTS / "screenshots"
TEXT_DIR = ARTIFACTS / "text"
JUNIT_XML = ARTIFACTS / "junit.xml"
PAGES_BASE = "https://lok.livive.net/cp-livive-net/latest/"

# PDF must be at least this many bytes to be considered non-trivial.
MIN_PDF_BYTES = 1000


def env(name: str, default: str = "") -> str:
    return os.environ.get(name, default) or default


def sh(*args: str) -> str:
    try:
        return subprocess.run(args, capture_output=True, text=True, check=True).stdout.strip()
    except Exception:  # noqa: BLE001
        return "unknown"


def iso_timestamp() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_junit(path: Path):
    """Return (totals dict, list of test-case dicts) from a JUnit XML file."""
    totals = {"tests": 0, "failures": 0, "errors": 0, "skipped": 0, "time": 0.0}
    cases = []
    root = ET.parse(path).getroot()
    for suite in root.iter("testsuite"):
        totals["tests"] += int(suite.get("tests", 0) or 0)
        totals["failures"] += int(suite.get("failures", 0) or 0)
        totals["errors"] += int(suite.get("errors", 0) or 0)
        totals["skipped"] += int(suite.get("skipped", 0) or 0)
        totals["time"] += float(suite.get("time", 0) or 0.0)
        for case in suite.iter("testcase"):
            status = "passed"
            if case.find("failure") is not None:
                status = "failed"
            elif case.find("error") is not None:
                status = "error"
            elif case.find("skipped") is not None:
                status = "skipped"
            cases.append(
                {
                    "classname": case.get("classname", ""),
                    "name": case.get("name", ""),
                    "status": status,
                    "time": float(case.get("time", 0) or 0.0),
                }
            )
    totals["passed"] = (
        totals["tests"] - totals["failures"] - totals["errors"] - totals["skipped"]
    )
    return totals, cases


def list_screenshots() -> list[Path]:
    if not SCREENSHOTS_DIR.is_dir():
        return []
    return sorted(SCREENSHOTS_DIR.glob("*.png"))


def list_text_snapshots() -> list[Path]:
    if not TEXT_DIR.is_dir():
        return []
    return sorted(TEXT_DIR.glob("*.txt"))


def label_for(filename: str) -> str:
    stem = Path(filename).stem
    return stem.replace("-", " ").replace("_", " ")


def build_markdown(
    totals: dict,
    cases: list,
    screenshots: list[Path],
    text_snapshots: list[Path] | None = None,
) -> str:
    lines: list[str] = []
    lines.append("# cp.livive.net — Build report")
    lines.append("")
    lines.append(f"**Generated:** {iso_timestamp()}")
    lines.append("")

    lines.append("## Build")
    lines.append("")
    lines.append("| Key | Value |")
    lines.append("|---|---|")
    rows = [
        ("Commit SHA", env("GITHUB_SHA", "(local)")),
        ("Branch / ref", env("GITHUB_REF", "(local)")),
        ("Run ID", env("GITHUB_RUN_ID", "(local)")),
        ("Run number", env("GITHUB_RUN_NUMBER", "(local)")),
        ("Actor", env("GITHUB_ACTOR", "(local)")),
        ("Node version", sh("node", "--version")),
        ("Python version", sys.version.split()[0]),
        ("Timestamp", iso_timestamp()),
    ]
    for key, value in rows:
        lines.append(f"| {key} | `{value}` |")
    lines.append("")

    lines.append("## Test results")
    lines.append("")
    if cases:
        passed = totals["passed"]
        summary = (
            f"**{passed} passed, {totals['failures']} failed, "
            f"{totals['errors']} errored, {totals['skipped']} skipped "
            f"({totals['tests']} total) in {totals['time']:.2f}s**"
        )
    else:
        summary = "**No test results available.**"
    lines.append(summary)
    lines.append("")

    if cases:
        lines.append("| Status | Test | Duration (s) |")
        lines.append("|---|---|---|")
        for case in cases:
            name = f"{case['classname']}::{case['name']}" if case["classname"] else case["name"]
            lines.append(
                f"| {case['status']} | `{name}` | {case['time']:.3f} |"
            )
        lines.append("")

    lines.append("## Screenshots")
    lines.append("")
    if screenshots:
        for shot in screenshots:
            rel = f"screenshots/{shot.name}"
            lines.append(f"### {label_for(shot.name)}")
            lines.append("")
            lines.append(f"![{label_for(shot.name)}]({rel})")
            lines.append("")
    else:
        lines.append("_No screenshots captured._")
        lines.append("")

    # These snapshots make report.md useful without rendering the PNGs. They
    # are intentionally omitted from the HTML/PDF report, which shows the
    # screenshots instead.
    if text_snapshots:
        lines.append("## Text snapshots")
        lines.append("")
        lines.append("_Plain-text DOM extraction, one snapshot per captured view._")
        lines.append("")
        for snapshot in text_snapshots:
            lines.append(f"### {label_for(snapshot.name)}")
            lines.append("")
            content = snapshot.read_text(encoding="utf-8").rstrip()
            lines.append("~~~text")
            lines.append(content)
            lines.append("~~~")
            lines.append("")

    lines.append("---")
    lines.append("")
    lines.append(f"Published to [GitHub Pages]({PAGES_BASE}).")
    lines.append("")
    return "\n".join(lines)


HTML_TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>cp.livive.net — Build report</title>
<style>
  :root {{
    --ink: #1a1a2e;
    --muted: #6b7280;
    --rule: #e5e7eb;
    --accent: #2563eb;
  }}
  * {{ box-sizing: border-box; }}
  body {{
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica,
      Arial, sans-serif;
    color: var(--ink);
    max-width: 900px;
    margin: 0 auto;
    padding: 2rem 1.5rem 4rem;
    line-height: 1.5;
  }}
  h1 {{ font-size: 1.75rem; margin-top: 0; }}
  h2 {{ font-size: 1.3rem; margin-top: 2rem; border-bottom: 1px solid var(--rule);
       padding-bottom: 0.35rem; }}
  h3 {{ font-size: 1.05rem; margin-top: 1.5rem; }}
  p, li {{ font-size: 0.95rem; }}
  code {{
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    background: #f3f4f6; padding: 0.1rem 0.3rem; border-radius: 4px;
    font-size: 0.85em; word-break: break-all;
  }}
  table {{ border-collapse: collapse; width: 100%; margin: 1rem 0; }}
  th, td {{ border: 1px solid var(--rule); padding: 0.45rem 0.6rem; text-align: left;
           font-size: 0.9rem; vertical-align: top; }}
  th {{ background: #f9fafb; }}
  img {{ max-width: 100%; height: auto; border: 1px solid var(--rule);
        border-radius: 6px; margin: 0.5rem 0 1rem; }}
  hr {{ border: none; border-top: 1px solid var(--rule); margin: 2rem 0; }}
  a {{ color: var(--accent); }}
  @media print {{
    body {{ max-width: none; padding: 0; }}
    h1, h2 {{ break-after: avoid; }}
    img, table {{ break-inside: avoid; }}
    a {{ color: inherit; text-decoration: none; }}
  }}
  @page {{ margin: 1.5cm; }}
</style>
</head>
<body>
{body}
</body>
</html>
"""


def render_html(markdown_text: str) -> str:
    if md_lib is None:
        raise RuntimeError("The 'markdown' package is required — install scripts/requirements.txt")
    body = md_lib.markdown(markdown_text, extensions=["tables"])
    return HTML_TEMPLATE.format(body=body)


def render_pdf(html_path: Path, pdf_path: Path) -> int:
    from playwright.sync_api import sync_playwright

    file_url = html_path.resolve().as_uri()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(file_url, wait_until="load")
        # Give images a moment to decode before the PDF snapshot.
        page.wait_for_timeout(500)
        page.pdf(path=str(pdf_path), format="A4", print_background=True)
        browser.close()
    return pdf_path.stat().st_size


def main() -> int:
    ARTIFACTS.mkdir(parents=True, exist_ok=True)

    totals = {"tests": 0, "failures": 0, "errors": 0, "skipped": 0, "passed": 0, "time": 0.0}
    cases: list = []
    if JUNIT_XML.exists():
        try:
            totals, cases = parse_junit(JUNIT_XML)
        except Exception as exc:  # noqa: BLE001
            print(f"[warn] could not parse {JUNIT_XML}: {exc}", file=sys.stderr)
    else:
        print(f"[warn] {JUNIT_XML} not found — reporting no test results", file=sys.stderr)

    screenshots = list_screenshots()
    text_snapshots = list_text_snapshots()
    markdown_text = build_markdown(totals, cases, screenshots)
    markdown_with_text = build_markdown(totals, cases, screenshots, text_snapshots)

    report_md = ARTIFACTS / "report.md"
    report_md.write_text(markdown_with_text, encoding="utf-8")
    print(f"wrote {report_md}")

    index_html = ARTIFACTS / "index.html"
    index_html.write_text(render_html(markdown_text), encoding="utf-8")
    print(f"wrote {index_html}")

    pdf_path = ARTIFACTS / "report.pdf"
    size = render_pdf(index_html, pdf_path)
    print(f"wrote {pdf_path} ({size} bytes)")
    if size < MIN_PDF_BYTES:
        print(f"[warn] PDF looks suspiciously small ({size} bytes)", file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
