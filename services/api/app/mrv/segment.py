"""Mangrove segmentation over Sentinel-2 indices.

Baseline (always works): NDVI threshold + NDWI gate — dense vegetation that
isn't open water. If a trained RandomForest is dropped at models/rf.joblib it
is used instead (per-pixel features = ndvi, ndwi). The pitch claims an
*own* model: train the RF (see ml/) and it auto-takes over here.
"""

from __future__ import annotations

import pathlib

import numpy as np

_MODEL_PATH = pathlib.Path(__file__).parent / "models" / "rf.joblib"
_rf = None
_rf_tried = False

# ponytail: NDVI>0.4 & NDWI<0.0 baseline. RF replaces this once trained;
# the threshold stays as the guaranteed fallback.
NDVI_MANGROVE = 0.40
NDWI_WATER = 0.0


def _load_rf():
    global _rf, _rf_tried
    if not _rf_tried:
        _rf_tried = True
        if _MODEL_PATH.exists():
            import joblib

            _rf = joblib.load(_MODEL_PATH)
    return _rf


def segment(ndvi: np.ndarray, ndwi: np.ndarray, valid: np.ndarray) -> dict:
    rf = _load_rf()
    if rf is not None:
        feats = np.stack([ndvi.ravel(), ndwi.ravel()], axis=1)
        pred = rf.predict(feats).reshape(ndvi.shape).astype(bool)
        mask = pred & valid
        method = f"randomforest:{getattr(rf, 'n_estimators', '?')}"
    else:
        mask = (ndvi > NDVI_MANGROVE) & (ndwi < NDWI_WATER) & valid
        method = "ndvi-threshold"

    n_valid = int(valid.sum())
    ndvi_mean = float(ndvi[mask].mean()) if mask.any() else 0.0
    return {
        "mask": mask,
        "method": method,
        "mangrove_px": int(mask.sum()),
        "valid_px": n_valid,
        "ndvi_mean": round(ndvi_mean, 4),
    }


def health_class(ndvi_mean: float, thresholds: dict | None = None) -> str:
    t = thresholds or {}
    healthy = t.get("health_healthy", 0.6)
    degraded = t.get("health_degraded", 0.35)
    if ndvi_mean >= healthy:
        return "healthy"
    if ndvi_mean >= degraded:
        return "moderate"
    return "degraded"


def demo() -> None:
    ndvi = np.array([[0.8, 0.1], [0.5, -0.1]], "float32")
    ndwi = np.array([[-0.3, 0.4], [-0.2, 0.3]], "float32")
    valid = np.ones((2, 2), bool)
    r = segment(ndvi, ndwi, valid)
    assert r["mangrove_px"] == 2, r  # the two NDVI>0.4 & NDWI<0 pixels
    assert health_class(0.7) == "healthy"
    assert health_class(0.4) == "moderate"
    assert health_class(0.2) == "degraded"
    print("segment.demo OK", r)


if __name__ == "__main__":
    demo()
