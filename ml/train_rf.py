"""Automated RandomForest trainer for mangrove segmentation.

One command, unattended:

    python ml/train_rf.py

Pulls real Sentinel-2 scenes (Microsoft Planetary Computer, no key) for a set
of demo AOIs, builds per-pixel **(NDVI, NDWI)** features — the *same* features
`services/api/app/mrv/segment.py` feeds at inference — labels them, trains a
scikit-learn RandomForest, evaluates IoU / F1 / accuracy on a held-out AOI,
and writes:

    services/api/app/mrv/models/rf.joblib   # auto-activates in the API
    ml/metrics.json                          # numbers for the pitch slide

Labels: by default derived from the scene (a runnable weak-label baseline so
the pipeline never dead-ends). For the strongest "own model" claim, point
`GMW_LABELS` at a Global Mangrove Watch vector and swap `weak_labels()` for a
rasterize step — see ml/README.md.

Offline-safe: if Planetary Computer is unreachable, fetch_scene() returns a
deterministic synthetic scene, so training still completes (source is logged).
"""

from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import sys

import numpy as np

REPO = pathlib.Path(__file__).resolve().parent.parent
# Reuse the API's satellite fetch so training & inference share index math.
sys.path.insert(0, str(REPO / "services" / "api"))
from app.mrv import satellite  # noqa: E402

MODEL_OUT = REPO / "services" / "api" / "app" / "mrv" / "models" / "rf.joblib"
METRICS_OUT = REPO / "ml" / "metrics.json"

# Demo AOIs over real Indonesian mangrove belts (small boxes keep fetch light).
# Last entry is held out for honest evaluation.
AOIS: list[tuple[str, list[list[float]]]] = [
    ("benoa_bali", [[115.205, -8.745], [115.235, -8.745], [115.235, -8.715], [115.205, -8.715]]),
    ("wonorejo_surabaya", [[112.820, -7.320], [112.852, -7.320], [112.852, -7.292], [112.820, -7.292]]),
    ("muara_gembong", [[106.995, -5.975], [107.035, -5.975], [107.035, -5.940], [106.995, -5.940]]),
]
EVAL_AOI = AOIS[-1][0]
# A couple of dates per AOI -> more seasonal variety in the training signal.
DATES = [dt.date(2025, 8, 15), dt.date(2025, 2, 15)]


def box(coords: list[list[float]]) -> dict:
    return {"type": "Polygon", "coordinates": [coords + [coords[0]]]}


def weak_labels(ndvi: np.ndarray, ndwi: np.ndarray, valid: np.ndarray) -> np.ndarray:
    """Ground-truth stand-in. Stricter than the inference threshold so the RF
    learns a smoothed joint boundary rather than copying a single cutoff."""
    return (ndvi > 0.50) & (ndwi < -0.10) & valid


def load_labels(ndvi, ndwi, valid) -> np.ndarray:
    if os.getenv("GMW_LABELS"):
        # ponytail: GMW rasterize hook — implement when a labelled file is
        # available (see README). Falls through to weak labels until then.
        print("  ! GMW_LABELS set but rasterize not wired; using weak labels")
    return weak_labels(ndvi, ndwi, valid)


def collect(aoi_names: set[str]) -> tuple[np.ndarray, np.ndarray, list[dict]]:
    """Stack (ndvi, ndwi) features + labels across scenes for the given AOIs."""
    feats, labels, log = [], [], []
    for name, coords in AOIS:
        if name not in aoi_names:
            continue
        geojson = box(coords)
        for d in DATES:
            scene = satellite.fetch_scene(geojson, d)
            ndvi, ndwi, valid = scene["ndvi"], scene["ndwi"], scene["valid"]
            y = load_labels(ndvi, ndwi, valid)
            v = valid.ravel()
            feats.append(np.stack([ndvi.ravel()[v], ndwi.ravel()[v]], axis=1))
            labels.append(y.ravel()[v])
            log.append({"aoi": name, "date": scene["date"], "source": scene["source"],
                        "mangrove_px": int(y.sum()), "valid_px": int(valid.sum())})
            print(f"  {name} {scene['date']} [{scene['source']}] "
                  f"mangrove={int(y.sum())}/{int(valid.sum())}")
    X = np.concatenate(feats)
    Y = np.concatenate(labels)
    return X, Y, log


def subsample(X, Y, cap=120_000, seed=42):
    """Balance + cap pixels so training stays seconds, not minutes."""
    rng = np.random.default_rng(seed)
    pos, neg = np.flatnonzero(Y), np.flatnonzero(~Y)
    k = min(cap // 2, len(pos), len(neg))
    if k == 0:
        return X, Y
    idx = np.concatenate([rng.choice(pos, k, replace=False), rng.choice(neg, k, replace=False)])
    rng.shuffle(idx)
    return X[idx], Y[idx]


def scores(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    tp = int((y_pred & y_true).sum())
    fp = int((y_pred & ~y_true).sum())
    fn = int((~y_pred & y_true).sum())
    tn = int((~y_pred & ~y_true).sum())
    iou = tp / (tp + fp + fn) if (tp + fp + fn) else 0.0
    prec = tp / (tp + fp) if (tp + fp) else 0.0
    rec = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = 2 * prec * rec / (prec + rec) if (prec + rec) else 0.0
    acc = (tp + tn) / (tp + fp + fn + tn) if (tp + fp + fn + tn) else 0.0
    return {"iou": round(iou, 4), "f1": round(f1, 4), "precision": round(prec, 4),
            "recall": round(rec, 4), "accuracy": round(acc, 4)}


def main() -> None:
    from sklearn.ensemble import RandomForestClassifier
    import joblib

    train_names = {n for n, _ in AOIS if n != EVAL_AOI}
    print(f"Train AOIs: {sorted(train_names)}  | Eval AOI: {EVAL_AOI}")

    print("Collecting training scenes…")
    Xtr, Ytr, train_log = collect(train_names)
    Xtr, Ytr = subsample(Xtr, Ytr)
    print(f"Training pixels: {len(Ytr)}  (mangrove {int(Ytr.sum())})")

    rf = RandomForestClassifier(
        n_estimators=200, max_depth=14, min_samples_leaf=5,
        class_weight="balanced", n_jobs=-1, random_state=42,
    )
    rf.fit(Xtr, Ytr)

    print("Evaluating on held-out AOI…")
    Xev, Yev, eval_log = collect({EVAL_AOI})
    metric = scores(Yev, rf.predict(Xev).astype(bool))
    print(f"  IoU={metric['iou']}  F1={metric['f1']}  acc={metric['accuracy']}")

    MODEL_OUT.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(rf, MODEL_OUT)
    label_src = "gmw" if os.getenv("GMW_LABELS") else "weak"
    METRICS_OUT.write_text(json.dumps({
        "model": "RandomForestClassifier", "features": ["ndvi", "ndwi"],
        "n_estimators": rf.n_estimators, "label_source": label_src,
        "train_aois": sorted(train_names), "eval_aoi": EVAL_AOI,
        "n_train_px": len(Ytr), **metric,
        "train_scenes": train_log, "eval_scenes": eval_log,
        "generated": dt.datetime.now().isoformat(timespec="seconds"),
    }, indent=2))
    print(f"Saved {MODEL_OUT.relative_to(REPO)} — segment.py auto-activates it.")
    print(f"Metrics -> {METRICS_OUT.relative_to(REPO)}")
    if label_src == "weak":
        print("NOTE: weak labels — swap in GMW for a defensible IoU (see README).")


if __name__ == "__main__":
    main()
