"""
Indonesian NLP Expense Categorizer & Financial Note Parser.

Menggabungkan TF-IDF + Logistic Regression (scikit-learn) dengan parser
nominal dan frekuensi Bahasa Indonesia untuk mengekstrak teks catatan bebas
menjadi draf Profil Finansial (income, expense, currentSavings).
"""

from __future__ import annotations

import re
from typing import List, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Korpus latih ringkas berbahasa Indonesia untuk 6 kategori finansial.
TRAINING_SAMPLES: List[Tuple[str, str]] = [
    ("gaji bulanan bersih", "pemasukan"),
    ("gaji kantor", "pemasukan"),
    ("penghasilan freelance", "pemasukan"),
    ("pendapatan usaha", "pemasukan"),
    ("honor proyek", "pemasukan"),
    ("uang makan harian", "kebutuhan"),
    ("belanja bahan pokok", "kebutuhan"),
    ("listrik air internet", "kebutuhan"),
    ("sewa kost kontrak rumah", "kebutuhan"),
    ("transportasi bensin ojol", "kebutuhan"),
    ("asuransi kesehatan bpjs", "kebutuhan"),
    ("cicilan kpr rumah", "cicilan"),
    ("angsuran motor kredit", "cicilan"),
    ("cicilan kartu kredit", "cicilan"),
    ("bayar pinjaman mobil", "cicilan"),
    ("nongkrong kopi hiburan", "keinginan"),
    ("langganan streaming netflix", "keinginan"),
    ("hobi belanja baju", "keinginan"),
    ("liburan akhir pekan", "keinginan"),
    ("pajak kendaraan tahunan", "pengeluaran_tahunan"),
    ("servis mobil per tahun", "pengeluaran_tahunan"),
    ("pbb rumah tahunan", "pengeluaran_tahunan"),
    ("uang pangkal sekolah tahunan", "pengeluaran_tahunan"),
    ("tabungan saat ini", "tabungan"),
    ("saldo rekening tabungan", "tabungan"),
    ("dana darurat tersimpan", "tabungan"),
    ("deposito dan rdpu tersimpan", "tabungan"),
]

_MODEL: Optional[Pipeline] = None


def _get_classifier() -> Pipeline:
    global _MODEL
    if _MODEL is None:
        texts = [t for t, _ in TRAINING_SAMPLES]
        labels = [y for _, y in TRAINING_SAMPLES]
        pipe = Pipeline(
            [
                ("tfidf", TfidfVectorizer(ngram_range=(1, 2), lowercase=True)),
                ("clf", LogisticRegression(max_iter=300, C=3.0)),
            ]
        )
        pipe.fit(texts, labels)
        _MODEL = pipe
    return _MODEL


_AMOUNT_RE = re.compile(
    r"(?:rp\.?\s*)?(\d+(?:[.,]\d+)?(?:\.\d{3})*)\s*(miliar|m|juta|jt|ribu|rb)?",
    re.IGNORECASE,
)
_ANNUAL_RE = re.compile(r"(/\s*tahun|per\s+tahun|tahunan)", re.IGNORECASE)


def _extract_amount(clause: str) -> Optional[int]:
    match = _AMOUNT_RE.search(clause)
    if not match:
        return None
    raw_num = match.group(1)
    unit = (match.group(2) or "").lower()

    # Normalisasi pemisah ribuan Indonesia (mis. 2.500.000) vs desimal (4,2 / 4.2 jt).
    if "." in raw_num and "," not in raw_num:
        parts = raw_num.split(".")
        if len(parts) > 1 and all(len(p) == 3 for p in parts[1:]):
            normalized = "".join(parts)
        else:
            normalized = raw_num
    else:
        normalized = raw_num.replace(".", "").replace(",", ".")

    try:
        base = float(normalized)
    except ValueError:
        return None

    multiplier = 1.0
    if unit in ("miliar", "m"):
        multiplier = 1_000_000_000.0
    elif unit in ("juta", "jt"):
        multiplier = 1_000_000.0
    elif unit in ("ribu", "rb"):
        multiplier = 1_000.0

    val = round(base * multiplier)
    return val if val > 0 else None


def parse_indonesian_expenses(text: str) -> dict:
    """Ekstrak dan kategorikan daftar pos keuangan dari teks bebas Bahasa Indonesia."""
    clauses = [c.strip() for c in re.split(r"[,;\n]+", text) if c.strip()]
    clf = _get_classifier()

    items = []
    suggested_income = 0
    suggested_expense = 0
    suggested_savings = 0

    for clause in clauses:
        amount = _extract_amount(clause)
        if amount is None:
            continue

        clean_label = _AMOUNT_RE.sub("", clause)
        clean_label = _ANNUAL_RE.sub("", clean_label).strip(" :-")
        label_text = clean_label if clean_label else clause

        probs = clf.predict_proba([label_text.lower()])[0]
        classes = clf.classes_
        best_idx = int(probs.argmax())
        category = str(classes[best_idx])
        confidence = float(probs[best_idx])

        is_annual = bool(_ANNUAL_RE.search(clause)) or category == "pengeluaran_tahunan"
        monthly_equivalent = round(amount / 12) if (is_annual and category not in ("pemasukan", "tabungan")) else amount

        if category == "pemasukan":
            suggested_income += monthly_equivalent
        elif category == "tabungan":
            suggested_savings += monthly_equivalent
        else:
            suggested_expense += monthly_equivalent

        items.append(
            {
                "raw": clause,
                "label": label_text,
                "amount": amount,
                "monthlyEquivalent": monthly_equivalent,
                "isAnnual": is_annual,
                "category": category,
                "confidence": round(confidence, 2),
            }
        )

    return {
        "items": items,
        "suggestedIncome": suggested_income,
        "suggestedExpense": suggested_expense,
        "suggestedSavings": suggested_savings,
    }
