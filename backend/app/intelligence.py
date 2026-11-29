import json
import os
import re
from typing import Annotated
from urllib.error import URLError
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, StringConstraints

from .analytics import month_data
from .datasets import active_dataset
from .pilot import FINDINGS, report
from .pilot_data import DEMO, SourceBundle
from .workspace import actor

router = APIRouter(prefix="/api/v1/agent", dependencies=[Depends(actor)])
MODEL = "openai/gpt-oss-20b"


class Question(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
    ]


def rank_with_groq(question: str, candidates: list[dict]) -> list[str]:
    key = os.getenv("GROQ_API_KEY")
    if not key:
        return []
    content = json.dumps(
        {
            "question": question,
            "options": [
                {"id": item["id"], "title": item["title"]} for item in candidates
            ],
        }
    )
    request = Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=json.dumps(
            {
                "model": MODEL,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "Select up to two relevant evidence IDs from options. "
                            "Return only JSON with an ids array. Return an empty array if none."
                        ),
                    },
                    {"role": "user", "content": content},
                ],
                "response_format": {"type": "json_object"},
                "max_completion_tokens": 400,
                "reasoning_effort": "low",
            }
        ).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    try:
        with urlopen(request, timeout=4) as response:
            result = json.loads(response.read(48_000))
        ids = json.loads(result["choices"][0]["message"]["content"])["ids"]
    except (URLError, TimeoutError, ValueError, KeyError, IndexError, TypeError):
        return []
    allowed = {item["id"] for item in candidates}
    if not isinstance(ids, list) or not 1 <= len(ids) <= 2:
        return []
    if any(not isinstance(id_, str) or id_ not in allowed for id_ in ids):
        return []
    return list(dict.fromkeys(ids))


def uploaded_reply(bundle: SourceBundle, question: str) -> dict:
    analysis = report(bundle, "active")
    query = question.casefold()
    links = {row["id"]: row for row in analysis["links"]}
    candidates = []
    for item in analysis["findings"]:
        terms = next(entry[-1] for entry in FINDINGS if entry[0] == item["id"])
        relevance = sum(term in query for term in terms)
        candidates.append((relevance, item))
    candidates.sort(key=lambda entry: (entry[0], entry[1]["matches"]), reverse=True)
    channels = ", ".join(
        f"{row['label']} {row['returned']}/{row['delivered']}"
        for row in analysis["channels"]
    )
    if re.search(r"rto|return.to.origin|pincode|prepaid|\bcod\b", query):
        summary = (
            ", ".join(
                f"{row['label']} {row['rto']}/{row['attempted']}"
                for row in analysis["payment"]
            )
            or "No website shipments were supplied."
        )
        answer = f"Website RTO per attempted shipment · {summary}"
    elif re.search(r"attribution|utm|survey|unknown source", query):
        summary = ", ".join(
            f"{method} {value}" for method, value in analysis["attribution"].items()
        )
        answer = f"Uploaded delivered orders by attribution method · {summary}."
    elif re.search(r"margin|leakage|pickup cost|reverse inventory", query):
        ledger = analysis["ledger"]
        margin = (
            f"{ledger['margin']}%"
            if ledger["margin"] is not None
            else "unavailable with the supplied costs"
        )
        answer = f"Retained revenue ₹{ledger['retained']:,}. Contribution margin {margin}. {ledger['inTransit']} returns in reverse transit."
    elif "roas" in query:
        roas = ", ".join(
            f"{row['label']} {row['retainedRoas']:.2f}×"
            for row in analysis["creatives"]
            if row["retainedRoas"] is not None
        )
        answer = (
            f"Retained ROAS · {roas}."
            if roas
            else "Retained ROAS is unavailable without creative spend."
        )
    else:
        answer = f"Uploaded post-delivery returns per delivered order · {channels}."
    findings = [
        {
            "title": item["title"],
            "hypothesis": item["hypothesis"],
            "sources": [
                {"id": id_, "text": links[id_]["ticket"], "grade": links[id_]["grade"]}
                for id_ in item["evidence"][:3]
            ],
        }
        for _, item in candidates[:2]
    ]
    kind = (
        "Uploaded simulation data"
        if bundle.data_kind == "synthetic"
        else "Uploaded account data"
    )
    return {"answer": answer, "findings": findings, "method": kind}


@router.post("/ask")
def ask(data: Question, subject: Annotated[str, Depends(actor)]):
    bundle = active_dataset(subject)
    if bundle:
        return uploaded_reply(bundle, data.question)
    question = data.question
    query = question.casefold()
    demo = report(DEMO, "synthetic")
    links = {row["id"]: row for row in demo["links"]}
    candidates = [
        item
        for item in demo["findings"]
        if all(id_ in links and links[id_]["ticket"] for id_ in item["evidence"])
    ]
    if re.search(
        r"compare.*channels|all.channel|highest.*return|where should we investigate",
        query,
    ):
        month = month_data("Aug 2026")
        ranked = sorted(month.channels, key=lambda row: row.rate or 0, reverse=True)
        rates = ", ".join(
            f"{'Self website' if row.name == 'Shopify' else row.name} {row.rate:g}% "
            f"({row.returns}/{row.orders})"
            for row in ranked
        )
        answer = (
            f"{ranked[0].name} has the highest return rate in the August synthetic dashboard. "
            f"{rates}. Overall {month.totals.rate:g}%."
        )
        ids, method = ["marketplace"], "Backend fixture calculation"
    elif re.search(r"rto|return.to.origin|pincode|prepaid|\bcod\b", query):
        rows = "; ".join(
            f"{row['label']} {row['rto']}/{row['attempted']}" for row in demo["payment"]
        )
        return {
            "answer": f"Website RTO in the pilot sample · {rows}.",
            "findings": [],
            "method": "Backend fixture calculation",
        }
    elif re.search(r"attribution|utm|survey|unknown source", query):
        breakdown = ", ".join(
            f"{method} {value}" for method, value in demo["attribution"].items()
        )
        return {
            "answer": f"Pilot attribution by delivered order · {breakdown}. "
            "The discovery call reported proper source attribution on roughly 40% of Shopify orders.",
            "findings": [],
            "method": "Backend fixture calculation",
        }
    elif re.search(r"margin|leakage|pickup cost|reverse inventory", query):
        ledger = demo["ledger"]
        return {
            "answer": f"Pilot sample · ₹{ledger['retained']:,} retained revenue, "
            f"₹{ledger['pickup']:,} reverse pickup, ₹{ledger['handling']:,} handling, "
            f"{ledger['margin']}% contribution margin and {ledger['inTransit']} units in reverse transit.",
            "findings": [],
            "method": "Backend fixture calculation",
        }
    else:
        ids = rank_with_groq(question, candidates)
        method = "Groq evidence selection" if ids else "Fixture search"
        if not ids:
            matches = [
                (sum(term in query for term in terms), id_)
                for id_, _, _, _, terms in FINDINGS
            ]
            matches.sort(key=lambda entry: entry[0], reverse=True)
            ids = [id_ for score, id_ in matches[:2] if score > 0]
        if not ids and re.search(r"evidence|change|next action", query):
            ids = ["fit", "colour"]
        answer = (
            "These synthetic records support the following checks."
            if ids
            else "No matching evidence was found. Try a question about fit, capacity, colour, listing versions or RTO."
        )
    evidence = [
        {
            "title": item["title"],
            "hypothesis": item["hypothesis"],
            "sources": [
                {"id": id_, "text": links[id_]["ticket"], "grade": links[id_]["grade"]}
                for id_ in item["evidence"]
            ],
        }
        for id_ in ids
        for item in candidates
        if item["id"] == id_
    ]
    return {"answer": answer, "findings": evidence, "method": method}
