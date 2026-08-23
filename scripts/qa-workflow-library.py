#!/usr/bin/env python3
"""Validate the structural completeness of the generated workflow library."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path("/home/ubuntu/workflow-library-tutoriais-de-ia/workflows")
REPORT = ROOT.parent / "qa-report.json"


def words(path: Path) -> int:
    return len(path.read_text(encoding="utf-8").split())


def has_six_steps(text: str) -> bool:
    numeric_steps = len(re.findall(r"(?m)^\s*(?:#+\s*)?(?:Etapa\s*)?[1-6][.)]\s", text))
    named_steps = len(re.findall(r"(?im)^\s*(?:#+\s*)?Etapa\s+[1-6]\b", text))
    return max(numeric_steps, named_steps) >= 6


def has_human_review(text: str) -> bool:
    normalized = text.casefold().replace("ã", "a").replace("á", "a").replace("ç", "c")
    return "revisao humana" in normalized or ("revis" in normalized and "humana" in normalized)


report = {"total": 0, "passed": 0, "failed": []}
for workflow_path in sorted(ROOT.rglob("workflow.md")):
    workflow_dir = workflow_path.parent
    prompt_path = workflow_dir / "prompt.md"
    skill_path = workflow_dir / "skill.md"
    qa_path = workflow_dir / "qa-checks.md"
    text = workflow_path.read_text(encoding="utf-8")
    reasons = []
    if not prompt_path.exists() or words(prompt_path) < 300:
        reasons.append("prompt ausente ou abaixo de 300 palavras")
    if not skill_path.exists() or words(skill_path) < 300:
        reasons.append("skill ausente ou abaixo de 300 palavras")
    if not qa_path.exists() or words(qa_path) < 20:
        reasons.append("checklist editorial ausente")
    if words(workflow_path) < 500:
        reasons.append("workflow abaixo de 500 palavras")
    if not has_six_steps(text):
        reasons.append("não foram encontradas seis etapas")
    if not has_human_review(text):
        reasons.append("revisão humana não foi identificada")
    report["total"] += 1
    if reasons:
        report["failed"].append({"path": str(workflow_path), "reasons": reasons})
    else:
        report["passed"] += 1

REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"total": report["total"], "passed": report["passed"], "failed": len(report["failed"])}, ensure_ascii=False))
for item in report["failed"][:20]:
    print(f"FAIL {item['path']}: {'; '.join(item['reasons'])}")
