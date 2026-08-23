#!/usr/bin/env python3
"""Refine generated workflow files with case-specific structured content."""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import re
import sys
import time
from pathlib import Path

import requests

ROOT = Path("/home/ubuntu/workflow-library-tutoriais-de-ia")
MANIFEST = ROOT / "workflow-manifest.json"
API_BASE = os.environ["OPENAI_API_BASE"].rstrip("/")
API_KEY = os.environ["OPENAI_API_KEY"]
MODEL = "gpt-5-mini"

SYSTEM = """Você é um designer sênior de workflows de IA para profissionais brasileiros.
Escreva em português do Brasil, com precisão operacional e sem hype.
Cada workflow deve ser específico ao caso de uso descrito. Não repita um modelo genérico:
as seis etapas precisam nomear ações, decisões, entradas, saídas e critérios próprios daquele caso.
Não invente fatos, números, políticas, resultados de clientes, bases legais ou promessas.
Para jurídico, finanças, RH, dados ou segurança, deixe explícita a revisão humana responsável.
Não recomende uma ferramenta única: sempre apresente alternativas equivalentes quando fizer sentido.
"""

SCHEMA = {
    "type": "object",
    "properties": {
        "workflowMarkdown": {"type": "string"},
        "promptMarkdown": {"type": "string"},
        "skillMarkdown": {"type": "string"},
        "qualityChecks": {
            "type": "array",
            "items": {"type": "string"},
            "minItems": 5,
            "maxItems": 8,
        },
    },
    "required": ["workflowMarkdown", "promptMarkdown", "skillMarkdown", "qualityChecks"],
    "additionalProperties": False,
}


def existing_context(item: dict) -> str:
    workflow_path = ROOT / item["files"]["workflow"]
    text = workflow_path.read_text(encoding="utf-8")
    artifact = re.search(r"\*\*Resultado:\*\* (.+?)\.", text)
    replaced = re.search(r"## O trabalho que este workflow substitui ou acelera\n\n(.+?)\.", text, re.S)
    tools = re.search(r"## Ferramentas: escolha seu caminho\n\n(.+?)\n\n>", text, re.S)
    return json.dumps(
        {
            "id": item["id"],
            "title": item["title"],
            "category": item["category"],
            "estimated_minutes": item["estimatedMinutes"],
            "artifact": artifact.group(1) if artifact else item["artifact"],
            "work_replaced": replaced.group(1).strip() if replaced else "tarefa profissional recorrente",
            "tool_baseline": tools.group(1).strip() if tools else "Use uma IA principal, uma fonte de contexto e um documento compartilhado.",
        },
        ensure_ascii=False,
    )


def prompt_for(item: dict) -> str:
    return f"""Crie um pacote editorial completo e específico para o workflow abaixo.

Dados do workflow:
{existing_context(item)}

Entregue os três arquivos em Markdown:

1. `workflowMarkdown`: use frontmatter YAML e as seções: Resultado; Trabalho substituído ou acelerado; Quando usar e quando não usar; Entradas mínimas; Ferramentas intercambiáveis (tabela de 4 camadas); Fluxo completo com EXATAMENTE 6 etapas. Cada etapa deve conter subtítulos **Objetivo**, **Ação**, **Decisão ou critério**, **Saída registrada**. Inclua Checklist final, Revisão humana e Limites. O fluxo deve refletir especificamente o título, não a categoria de modo genérico.

2. `promptMarkdown`: forneça um prompt copiável. Deve conter campos explícitos a preencher, instruções para separar fatos/hipóteses/lacunas, formato de saída adequado ao artefato final e guardrails específicos ao domínio.

3. `skillMarkdown`: especificação operacional para implementação. Deve conter identidade, papel da IA, entradas, fluxo de 6 etapas resumido, ferramentas alternativas, automação opcional, critérios de qualidade, sinais de falha e revisão humana obrigatória.

O workflow precisa permitir caminho mínimo (IA + documento) e caminho integrado (IA + contexto + workspace + automação). Aponte alternativas de ferramentas sem fingir integração ou acesso a dados. Não use depoimentos, avaliações, métricas inventadas nem alegações legais/financeiras individualizadas.
"""


def call_model(item: dict) -> dict:
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM},
            {"role": "user", "content": prompt_for(item)},
        ],
        "max_completion_tokens": 5200,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "workflow_package", "strict": True, "schema": SCHEMA},
        },
    }
    for attempt in range(4):
        try:
            response = requests.post(
                f"{API_BASE}/chat/completions",
                headers={"Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json"},
                json=payload,
                timeout=180,
            )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
            data = json.loads(content)
            if not all(len(data[key]) > 600 for key in ("workflowMarkdown", "promptMarkdown", "skillMarkdown")):
                raise ValueError("Structured response is too short")
            return data
        except Exception as exc:  # retry transient provider and length failures
            if attempt == 3:
                raise RuntimeError(f"{item['id']}: {exc}") from exc
            time.sleep(2 ** attempt)
    raise RuntimeError("unreachable")


def save(item: dict, data: dict) -> None:
    for key, relative_path in item["files"].items():
        source_key = {"workflow": "workflowMarkdown", "prompt": "promptMarkdown", "skill": "skillMarkdown"}[key]
        (ROOT / relative_path).write_text(data[source_key].strip() + "\n", encoding="utf-8")
    qa_path = ROOT / item["files"]["workflow"].replace("workflow.md", "qa-checks.md")
    qa = "# QA editorial\n\n" + "\n".join(f"- [ ] {check}" for check in data["qualityChecks"]) + "\n"
    qa_path.write_text(qa, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0, help="Refine only the first N entries")
    parser.add_argument("--workers", type=int, default=5)
    parser.add_argument("--ids-file", type=Path, help="File with one workflow ID per line to refine selectively")
    args = parser.parse_args()

    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if args.ids_file:
        requested_ids = {line.strip() for line in args.ids_file.read_text(encoding="utf-8").splitlines() if line.strip()}
        items = [item for item in manifest["workflows"] if item["id"] in requested_ids]
        missing_ids = requested_ids.difference(item["id"] for item in items)
        if missing_ids:
            raise SystemExit(f"Workflow IDs not found: {', '.join(sorted(missing_ids))}")
    else:
        items = manifest["workflows"][: args.limit] if args.limit else manifest["workflows"]
    errors: list[str] = []

    def process(item: dict) -> str:
        data = call_model(item)
        save(item, data)
        return item["id"]

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
        futures = {executor.submit(process, item): item for item in items}
        for index, future in enumerate(concurrent.futures.as_completed(futures), start=1):
            item = futures[future]
            try:
                completed = future.result()
                print(f"[{index}/{len(items)}] {completed}", flush=True)
            except Exception as exc:
                errors.append(str(exc))
                print(f"[{index}/{len(items)}] ERROR {exc}", file=sys.stderr, flush=True)

    (ROOT / "refinement-report.json").write_text(
        json.dumps({"model": MODEL, "requested": len(items), "failed": len(errors), "errors": errors}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    if errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
