"""Seed the running backend with demo data for a walkthrough.

Idempotent-ish: safe to re-run, though duplicate-key errors on events/submissions are
reported and skipped. Deterministic by default; the pitch-deck step is the only one that
spends a Gemini call and is skipped automatically if the quota is exhausted.

Usage (backend running on :8000):
    backend\\.venv\\Scripts\\python.exe backend\\seed_demo.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import httpx

BASE = "http://localhost:8000/api/v1"
SAMPLES = Path(__file__).resolve().parents[1] / "samples"
PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation"
EVENT = "logic-loop-2026"

# Two teams describe their work almost identically, which is what makes the
# cross-submission overlap signal visible in the demo.
SHARED_PROBLEM = (
    "Rural primary health centres in Maharashtra see 180 patients per doctor per day. "
    "Triage is manual and paper based, and an audit of four centres found 34% of critical "
    "cases were escalated more than two hours late."
)
SHARED_SOLUTION = (
    "An offline-first Android app scores patient severity in under two seconds from six "
    "vitals plus a twelve question intake, using a quantised model that runs on device."
)

SUBMISSIONS = [
    {
        "submission_key": "team-meditriage",
        "team_name": "Midnight Ciphers",
        "project_title": "MediTriage AI",
        "problem_statement": SHARED_PROBLEM,
        "solution_summary": SHARED_SOLUTION,
        "tech_stack": "Python, TensorFlow Lite, FastAPI, Postgres, SQLite",
        "repo_url": "https://github.com/octocat/Spoon-Knife",
    },
    {
        "submission_key": "team-triagemedic",
        "team_name": "Copy Cats",
        "project_title": "TriageMedic AI",
        "problem_statement": SHARED_PROBLEM,
        "solution_summary": SHARED_SOLUTION,
        "tech_stack": "Python, TensorFlow Lite, FastAPI",
        "repo_url": "",
    },
    {
        "submission_key": "team-synergyflow",
        "team_name": "SynergyFlow",
        "project_title": "SynergyFlow",
        "problem_statement": "The market is huge and every business needs a better way to work.",
        "solution_summary": "A seamless cutting edge platform leveraging next generation technology.",
        "tech_stack": "React, TypeScript, Node.js",
        "repo_url": "",
    },
]

MEMBERS = [
    ("team-meditriage", "cand-aayush", "Aayush Deshpande", "ML engineer", True),
    ("team-meditriage", "cand-laukik", "Laukik Rathod", "Backend engineer", False),  # opted out
    ("team-triagemedic", "cand-copy", "Dev Kumar", "Full stack", True),
    ("team-synergyflow", "cand-sana", "Sana Iqbal", "Frontend", True),
]

# candidate -> stages walked, producing a funnel with real conversion steps
JOURNEYS = {
    "cand-aayush": ["applied", "shortlisted", "interview_scheduled", "interviewed", "offer", "hired"],
    "cand-sana": ["applied", "shortlisted", "interview_scheduled", "interviewed", "offer"],
    "cand-copy": ["applied", "shortlisted", "interview_scheduled", "rejected"],
    "cand-laukik": ["applied", "shortlisted"],
    "cand-direct": ["applied"],
}

STEPS: list[str] = []


def step(msg: str) -> None:
    STEPS.append(msg)
    print(msg, flush=True)


def main() -> int:
    with httpx.Client(timeout=400) as c:
        try:
            c.get("http://localhost:8000/health")
        except httpx.HTTPError:
            print("Backend is not reachable on :8000. Start uvicorn first.")
            return 1

        # ── Module 11: event, submissions, members ──────────────────────────
        r = c.post(f"{BASE}/hackathon/events", json={
            "slug": EVENT, "name": "Logic Loop Hackathon 2026",
            "organizer": "Data Axle", "description": "AI talent intelligence challenge",
        })
        step(f"event {EVENT}: {'created' if r.status_code == 201 else 'already exists'}")

        for payload in SUBMISSIONS:
            r = c.post(f"{BASE}/hackathon/events/{EVENT}/submissions", json=payload)
            step(f"  submission {payload['submission_key']}: "
                 f"{'created' if r.status_code == 201 else 'exists'}")

        for sub, cid, name, role, consent in MEMBERS:
            c.post(f"{BASE}/hackathon/submissions/{sub}/members", json={
                "candidate_id": cid, "display_name": name,
                "claimed_role": role, "consent_to_share": consent,
            })
        step(f"  {len(MEMBERS)} members added (1 deliberately opted out)")

        # ── Module 9: analyse the two real decks (only Gemini spend) ────────
        for key, filename in [
            ("team-meditriage", "strong-deck-meditriage.pptx"),
            ("team-synergyflow", "weak-deck-synergyflow.pptx"),
        ]:
            deck = SAMPLES / filename
            if not deck.exists():
                step(f"  pitch {key}: sample missing, skipped")
                continue
            r = c.post(f"{BASE}/pitch/analyze",
                       files={"file": (deck.name, deck.read_bytes(), PPTX)},
                       data={"submission_id": key, "event_id": EVENT,
                             "candidate_id": "cand-aayush" if "meditriage" in key else "cand-sana"})
            if r.status_code == 201:
                step(f"  pitch {key}: scored {r.json()['overall_score']}/100")
            else:
                code = r.json().get("error", {}).get("code", r.status_code)
                step(f"  pitch {key}: skipped ({code})")

        # ── Module 10: forensics, certificate, duplicates ───────────────────
        r = c.post(f"{BASE}/trust/git-forensics", json={
            "repo": "octocat/Spoon-Knife", "candidate_id": "cand-aayush",
            "submission_id": "team-meditriage", "max_commits": 5,
        })
        if r.status_code == 201:
            step(f"  git-forensics: organic {r.json()['organic_score']}/100")
        else:
            step(f"  git-forensics: skipped ({r.json().get('error', {}).get('code', r.status_code)})")

        cert = _minimal_pdf("Certificate of Completion\nAWS Certified Solutions Architect")
        r = c.post(f"{BASE}/trust/certificates",
                   files={"file": ("aws-cert.pdf", cert, "application/pdf")},
                   data={"candidate_id": "cand-aayush", "issuer": "aws", "credential_id": "AWS-DEMO-1"})
        if r.status_code == 201:
            step(f"  certificate: {r.json()['status']} (routed to manual review)")

        # Two identities that are the same person -> critical duplicate signal
        c.post(f"{BASE}/trust/duplicate-scan", json={
            "candidate_id": "cand-copy", "full_name": "Dev Kumar",
            "email": "dev.kumar@gmail.com", "phone": "+91 90000 11111"})
        r = c.post(f"{BASE}/trust/duplicate-scan", json={
            "candidate_id": "cand-copy-alt", "full_name": "Kumar Dev",
            "email": "dev.kumar+alt@googlemail.com", "phone": "090000-11111"})
        step(f"  duplicate scan: {r.json()['duplicate_count']} match "
             f"({r.json()['highest_confidence']})")

        for cid in ("cand-aayush", "cand-laukik", "cand-copy", "cand-sana", "cand-direct"):
            c.post(f"{BASE}/trust/duplicate-scan", json={"candidate_id": cid, "full_name": cid})

        # ── Module 11: rank ─────────────────────────────────────────────────
        r = c.post(f"{BASE}/hackathon/events/{EVENT}/rank")
        if r.status_code == 201:
            for row in r.json():
                step(f"  rank #{row['rank']}: project={row['project_score']} "
                     f"innovation={row['innovation_score']}")

        # ── Module 10: authenticity for everyone ────────────────────────────
        for cid in ("cand-aayush", "cand-laukik", "cand-copy", "cand-sana", "cand-direct", "cand-copy-alt"):
            c.post(f"{BASE}/trust/candidates/{cid}/authenticity")
        step("  authenticity computed for 6 candidates")

        # ── Module 12: pipeline journeys ────────────────────────────────────
        for cid, stages in JOURNEYS.items():
            c.post(f"{BASE}/analytics/pipeline", json={
                "candidate_id": cid, "job_id": "job-ml-engineer", "stage": stages[0],
                "submission_key": next(
                    (s for s, m, *_ in MEMBERS if m == cid), None
                ),
                "source": "direct" if cid == "cand-direct" else None,
                "changed_by": "recruiter@dataaxle",
            })
            for stage in stages[1:]:
                c.patch(f"{BASE}/analytics/pipeline/{cid}/job-ml-engineer",
                        json={"stage": stage, "changed_by": "recruiter@dataaxle"})
        step(f"  pipeline: {len(JOURNEYS)} candidates walked through the funnel")

        c.post(f"{BASE}/analytics/snapshots")
        step("  analytics snapshot cached")

        # ── Summary ─────────────────────────────────────────────────────────
        fn = c.get(f"{BASE}/analytics/funnel").json()
        tr = c.get(f"{BASE}/trust/overview").json()
        # Plain ASCII only: the default Windows console codepage (cp1252) cannot
        # encode box-drawing characters and would raise UnicodeEncodeError here.
        print("\n-- Seeded --")
        print(f"  funnel      : {fn['total_entered']} entered, {fn['terminal']['hired']} hired "
              f"({fn['overall_hire_rate_pct']}% hire rate)")
        print(f"  trust       : {tr['candidates_scored']} scored, {tr['total_signals']} signals, "
              f"severity {tr['by_severity']}")
        print(f"  event       : {EVENT}")
        print("\nOpen http://localhost:5173 -> switch to Recruiter (bottom-left avatar) ->")
        print("  FraudGuard / Hackathon / Analytics")
    return 0


def _minimal_pdf(text: str) -> bytes:
    ops = ["BT", "/F1 14 Tf", "72 700 Td"]
    for line in text.split("\n"):
        safe = line.replace("\\", r"\\").replace("(", r"\(").replace(")", r"\)")
        ops += [f"({safe}) Tj", "0 -22 Td"]
    ops.append("ET")
    stream = "\n".join(ops).encode("latin-1")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [4 0 R] /Count 1 >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R >>",
        b"<< /Length %d >>\nstream\n%s\nendstream" % (len(stream), stream),
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for index, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += b"%d 0 obj\n" % index + body + b"\nendobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    for offset in offsets:
        out += b"%010d 00000 n \n" % offset
    out += b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(objects) + 1, xref)
    return bytes(out)


if __name__ == "__main__":
    sys.exit(main())
