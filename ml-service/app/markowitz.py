"""
Markowitz Mean-Variance Portfolio Optimizer untuk 5 kelas aset Indonesia.

Menggunakan scipy.optimize.minimize (SLSQP) di atas ekspektasi return tahunan,
volatilitas historis, dan matriks kovarians 5x5 yang selaras dengan mesin
Monte Carlo Tabungin.
"""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple
import numpy as np
from scipy.optimize import minimize

ASSET_CLASSES: Tuple[str, ...] = (
    "RDPU",
    "Deposito/SBN",
    "RDPT",
    "Emas",
    "Saham/Indeks",
)

EXPECTED_RETURNS = np.array([0.0475, 0.0600, 0.0750, 0.0700, 0.1100], dtype=float)
VOLATILITIES = np.array([0.0120, 0.0350, 0.0550, 0.1400, 0.2000], dtype=float)
CORRELATION_MATRIX = np.array(
    [
        [1.00, 0.25, 0.20, 0.00, 0.05],
        [0.25, 1.00, 0.65, 0.05, 0.15],
        [0.20, 0.65, 1.00, 0.10, 0.25],
        [0.00, 0.05, 0.10, 1.00, -0.05],
        [0.05, 0.15, 0.25, -0.05, 1.00],
    ],
    dtype=float,
)
COVARIANCE_MATRIX = np.outer(VOLATILITIES, VOLATILITIES) * CORRELATION_MATRIX
RISK_FREE_RATE = 0.0475


def _portfolio_stats(weights: np.ndarray) -> Tuple[float, float, float]:
    """Hitung (expected_return, volatility, sharpe_ratio) untuk vektor bobot w."""
    ret = float(np.dot(weights, EXPECTED_RETURNS))
    var = float(np.dot(weights, np.dot(COVARIANCE_MATRIX, weights)))
    vol = float(np.sqrt(max(0.0, var)))
    sharpe = float((ret - RISK_FREE_RATE) / vol) if vol > 1e-6 else 0.0
    return ret, vol, sharpe


def _round_weights_to_100(weights: np.ndarray, active_indices: List[int]) -> Dict[str, int]:
    """Bulatkan bobot aktif ke persentase bilangan bulat dengan total tepat 100%."""
    pcts = np.maximum(0.0, weights[active_indices]) * 100.0
    floors = np.floor(pcts).astype(int)
    remainder = int(100 - np.sum(floors))
    fracs = pcts - floors
    order = np.argsort(-fracs)
    for k in range(max(0, remainder)):
        floors[order[k % len(order)]] += 1

    result: Dict[str, int] = {}
    for pos, idx in enumerate(active_indices):
        if floors[pos] > 0:
            result[ASSET_CLASSES[idx]] = int(floors[pos])
    return result


def _allowed_indices(horizon_months: int, selected_instruments: Optional[List[str]]) -> List[int]:
    if selected_instruments:
        chosen = [i for i, name in enumerate(ASSET_CLASSES) if name in selected_instruments]
        if chosen:
            return chosen
    if horizon_months < 24:
        # Horizon pendek: prioritaskan instrumen likuid & rendah volatilitas.
        return [0, 1]
    return [0, 1, 2, 3, 4]


def _bounds_for_profile(risk_profile: str, active: List[int]) -> List[Tuple[float, float]]:
    if len(active) == 1:
        return [(1.0, 1.0)]

    bounds: List[Tuple[float, float]] = []
    for idx in active:
        name = ASSET_CLASSES[idx]
        if risk_profile == "Konservatif":
            if name == "Saham/Indeks":
                bounds.append((0.0, 0.25))
            elif name == "Emas":
                bounds.append((0.0, 0.35))
            else:
                bounds.append((0.0, 1.0))
        elif risk_profile == "Agresif":
            bounds.append((0.0, 0.75 if len(active) > 1 else 1.0))
        else:
            bounds.append((0.0, 0.60 if len(active) > 1 else 1.0))
    return bounds


def optimize_portfolio(
    risk_profile: str,
    horizon_months: int,
    selected_instruments: Optional[List[str]] = None,
) -> dict:
    """
    Optimasi bobot portofolio menggunakan SLSQP dan susun 12 titik Efficient Frontier.
    """
    if risk_profile not in ("Konservatif", "Moderat", "Agresif"):
        raise ValueError("risk_profile harus Konservatif, Moderat, atau Agresif.")
    if horizon_months <= 0:
        raise ValueError("horizon_months harus lebih besar dari 0.")

    active = _allowed_indices(horizon_months, selected_instruments)
    k = len(active)
    sub_returns = EXPECTED_RETURNS[active]
    sub_cov = COVARIANCE_MATRIX[np.ix_(active, active)]
    bounds = _bounds_for_profile(risk_profile, active)
    constraints = ({"type": "eq", "fun": lambda w: np.sum(w) - 1.0},)
    x0 = np.full(k, 1.0 / k, dtype=float)

    def objective(w: np.ndarray) -> float:
        ret = float(np.dot(w, sub_returns))
        vol = float(np.sqrt(max(1e-12, float(np.dot(w, np.dot(sub_cov, w))))))
        if risk_profile == "Konservatif":
            # Minimalkan varians dengan insentif return ringan.
            return float(np.dot(w, np.dot(sub_cov, w))) - 0.10 * ret
        if risk_profile == "Agresif":
            # Utamakan return tinggi dengan penalti risiko moderat.
            return -ret + 0.35 * float(np.dot(w, np.dot(sub_cov, w)))
        # Moderat: maksimalkan Sharpe Ratio.
        return -((ret - RISK_FREE_RATE) / vol)

    res = minimize(
        objective,
        x0,
        method="SLSQP",
        bounds=bounds,
        constraints=constraints,
        options={"ftol": 1e-9, "maxiter": 200},
    )

    best_sub_w = res.x if res.success else x0
    best_sub_w = np.maximum(0.0, best_sub_w)
    best_sub_w /= np.sum(best_sub_w)

    full_w = np.zeros(len(ASSET_CLASSES), dtype=float)
    full_w[active] = best_sub_w
    weights_pct = _round_weights_to_100(full_w, active)

    # Hitung ulang statistik dari bobot bulat agar konsisten dengan tampilan UI.
    rounded_w = np.array([weights_pct.get(name, 0) / 100.0 for name in ASSET_CLASSES])
    exp_ret, vol, sharpe = _portfolio_stats(rounded_w)

    # Bangun 12 titik Efficient Frontier sepanjang rentang return yang layak.
    min_r = float(np.min(sub_returns))
    max_r = float(np.max(sub_returns))
    frontier: List[dict] = []
    targets = np.linspace(min_r, max_r, 12) if max_r > min_r else [min_r]

    for target_r in targets:
        f_cons = (
            {"type": "eq", "fun": lambda w: np.sum(w) - 1.0},
            {"type": "eq", "fun": lambda w, tr=target_r: np.dot(w, sub_returns) - tr},
        )
        f_res = minimize(
            lambda w: float(np.dot(w, np.dot(sub_cov, w))),
            x0,
            method="SLSQP",
            bounds=[(0.0, 1.0)] * k,
            constraints=f_cons,
            options={"ftol": 1e-8, "maxiter": 150},
        )
        if f_res.success:
            fw = np.zeros(len(ASSET_CLASSES), dtype=float)
            fw[active] = np.maximum(0.0, f_res.x)
            fw /= np.sum(fw)
            fr, fv, fs = _portfolio_stats(fw)
            frontier.append(
                {
                    "volatility": round(fv, 4),
                    "expectedReturn": round(fr, 4),
                    "sharpeRatio": round(fs, 2),
                }
            )

    composition = [
        {"instrument": name, "percentage": pct}
        for name, pct in weights_pct.items()
    ]

    return {
        "composition": composition,
        "expectedReturn": round(exp_ret, 4),
        "volatility": round(vol, 4),
        "sharpeRatio": round(sharpe, 2),
        "efficientFrontier": frontier,
    }
