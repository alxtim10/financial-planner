"""
FastAPI entrypoint untuk Tabungin Quant & ML Microservice.
Menyediakan optimasi portofolio Markowitz, parser NLP pengeluaran Bahasa
Indonesia, serta caching Redis opsional.
"""

from __future__ import annotations

import json
import os
from typing import List, Literal, Optional

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from app.markowitz import optimize_portfolio
from app.nlp_expense import parse_indonesian_expenses

try:
    import redis
except ImportError:  # pragma: no cover
    redis = None

app = FastAPI(
    title="Tabungin Quant & ML Service",
    version="1.0.0",
    description="Microservice optimasi portofolio Markowitz dan NLP kategorisasi pengeluaran Bahasa Indonesia.",
)

REDIS_URL = os.getenv("REDIS_URL", "").strip()
_redis_client = None
if REDIS_URL and redis is not None:
    try:
        _redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True, socket_timeout=0.5)
    except Exception:
        _redis_client = None


class OptimizePortfolioRequest(BaseModel):
    riskProfile: Literal["Konservatif", "Moderat", "Agresif"]
    horizonMonths: int = Field(gt=0)
    selectedInstruments: Optional[List[str]] = None


class ParseExpensesRequest(BaseModel):
    text: str = Field(min_length=2, max_length=2000)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "redisEnabled": _redis_client is not None}


@app.post("/v1/optimize-portfolio")
def api_optimize_portfolio(body: OptimizePortfolioRequest) -> dict:
    cache_key = (
        f"markowitz:{body.riskProfile}:{body.horizonMonths}:"
        f"{','.join(sorted(body.selectedInstruments or []))}"
    )
    if _redis_client is not None:
        try:
            cached = _redis_client.get(cache_key)
            if cached:
                data = json.loads(cached)
                data["cached"] = True
                return data
        except Exception:
            pass

    try:
        result = optimize_portfolio(
            risk_profile=body.riskProfile,
            horizon_months=body.horizonMonths,
            selected_instruments=body.selectedInstruments,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if _redis_client is not None:
        try:
            _redis_client.setex(cache_key, 3600, json.dumps(result))
        except Exception:
            pass

    result["cached"] = False
    return result


@app.post("/v1/parse-expenses")
def api_parse_expenses(body: ParseExpensesRequest) -> dict:
    return parse_indonesian_expenses(body.text)
