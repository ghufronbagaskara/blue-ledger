# ml — model training (automated)

The MRV API runs **without** any model: `segment.py` falls back to an NDVI+NDWI
threshold. Training is an *upgrade* that backs the "AI buatan sendiri" claim —
do it once before the pitch. The moment `rf.joblib` exists, the API uses it.

## When

- **Not a blocker.** Demo works on the baseline today.
- Train **before judging** to show the metrics slide (IoU / F1 vs ground truth).
- U-Net (Phase B) is optional; only if time remains.

## Run (one command, unattended)

```bash
cd services/api && pip install -r requirements.txt   # sklearn already listed
cd ../.. && python ml/train_rf.py
```

It fetches real Sentinel-2 scenes for the demo AOIs, trains, evaluates on a
held-out AOI, then writes:

- `services/api/app/mrv/models/rf.joblib` → auto-activates in `segment.py`
- `ml/metrics.json` → IoU / F1 / accuracy for the pitch

Runs in seconds–minutes (pixels are capped/balanced). Offline-safe: if
Planetary Computer is unreachable it trains on synthetic scenes and logs the
source, so it never dead-ends.

## Honest labels (GMW) — for a real originality claim

Default labels are **weak** (derived from the scene) so the pipeline always
runs; reported IoU is then optimistic. For ground truth, use Global Mangrove
Watch:

1. Download GMW v3 mangrove extent for the AOIs (vector/raster) from the
   [GMW data portal](https://www.globalmangrovewatch.org/) / Zenodo.
2. Point `GMW_LABELS` at the file and implement the rasterize step inside
   `load_labels()` (align GMW polygons to the scene grid). The hook is there.

```bash
GMW_LABELS=/path/to/gmw_idn.gpkg python ml/train_rf.py
```

Feature space is **(NDVI, NDWI)** to match inference exactly — keep it 2-D, or
extend `segment.py` in lockstep.
