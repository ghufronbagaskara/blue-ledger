"""Blue-carbon engine. tCO2e = area_ha x (AGB + BGB + SOC) x co2_ratio.

Factors come from methodology_configs (admin-tunable Tier-1 blue-carbon
placeholders). Uncertainty band via light Monte-Carlo over the factors.
Not ML — deterministic mean + sampled interval.
"""

from __future__ import annotations

import numpy as np

DEFAULT_FACTORS = {
    "agb_t_per_ha": 120.0,  # above-ground biomass carbon (tC/ha)
    "bgb_ratio": 0.49,      # below-ground = AGB x ratio (root:shoot)
    "soc_t_per_ha": 250.0,  # soil organic carbon (tC/ha)
    "co2_ratio": 3.67,      # C -> CO2 (44/12)
}

# ponytail: fixed 20% CV on factors. Swap for per-factor stdev from
# methodology_configs when admin wants calibrated uncertainty.
_CV = 0.20


def carbon_density(f: dict) -> float:
    """tC-equivalent CO2 per hectare (point estimate)."""
    agb = f["agb_t_per_ha"]
    bgb = agb * f["bgb_ratio"]
    return (agb + bgb + f["soc_t_per_ha"]) * f["co2_ratio"]


def estimate(area_ha: float, factors: dict | None = None, *, samples: int = 5000,
             seed: int = 42) -> dict:
    """Return tCO2e mean + p5/p95 interval for a mangrove area.

    area_ha is the *mangrove* area (post-segmentation), not raw polygon.
    """
    f = {**DEFAULT_FACTORS, **(factors or {})}
    mean = area_ha * carbon_density(f)

    rng = np.random.default_rng(seed)
    agb = rng.normal(f["agb_t_per_ha"], f["agb_t_per_ha"] * _CV, samples).clip(min=0)
    soc = rng.normal(f["soc_t_per_ha"], f["soc_t_per_ha"] * _CV, samples).clip(min=0)
    dens = (agb * (1 + f["bgb_ratio"]) + soc) * f["co2_ratio"]
    dist = area_ha * dens

    return {
        "tco2e": round(mean, 2),
        "tco2e_low": round(float(np.percentile(dist, 5)), 2),
        "tco2e_high": round(float(np.percentile(dist, 95)), 2),
        "tco2e_per_ha": round(carbon_density(f), 2),
    }


def demo() -> None:
    r = estimate(10.0)
    # 10 ha x [(120 + 120*0.49 + 250) * 3.67] = 10 x 1573.70 = 15736.96
    assert abs(r["tco2e"] - 15736.96) < 1.0, r
    assert r["tco2e_low"] < r["tco2e"] < r["tco2e_high"], r
    assert estimate(0.0)["tco2e"] == 0.0
    # scales linearly
    assert abs(estimate(20.0)["tco2e"] - 2 * r["tco2e"]) < 1.0
    print("carbon.demo OK", r)


if __name__ == "__main__":
    demo()
