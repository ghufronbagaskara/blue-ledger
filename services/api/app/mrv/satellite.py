"""Sentinel-2 L2A -> NDVI/NDWI for a project polygon.

Source: Microsoft Planetary Computer STAC (anonymous, no key). Reads the
10 m bands (B04 red, B08 NIR, B03 green) windowed + clipped to the polygon.

Robustness: real fetch is primary; if PC is slow/unreachable at demo time
we return a deterministic synthetic scene (source='synthetic') so the MRV
flow never dead-ends. Plan risk table calls for exactly this fallback.
"""

from __future__ import annotations

import datetime as dt

import numpy as np
from shapely.geometry import shape

STAC_URL = "https://planetarycomputer.microsoft.com/api/stac/v1"
COLLECTION = "sentinel-2-l2a"


def _bbox(geojson: dict) -> tuple[float, float, float, float]:
    return shape(geojson).bounds  # minx, miny, maxx, maxy


def _pixel_area_ha(geojson: dict, shape_px: tuple[int, int]) -> float:
    """Approx ground area per pixel (ha) from the polygon bbox extent."""
    minx, miny, maxx, maxy = _bbox(geojson)
    lat = (miny + maxy) / 2
    m_per_deg_lat = 111_320.0
    m_per_deg_lon = 111_320.0 * np.cos(np.radians(lat))
    h, w = shape_px
    px_w_m = (maxx - minx) * m_per_deg_lon / max(w, 1)
    px_h_m = (maxy - miny) * m_per_deg_lat / max(h, 1)
    return abs(px_w_m * px_h_m) / 10_000.0


def _indices(red, nir, green) -> tuple[np.ndarray, np.ndarray]:
    red, nir, green = (a.astype("float32") for a in (red, nir, green))
    ndvi = (nir - red) / (nir + red + 1e-6)
    ndwi = (green - nir) / (green + nir + 1e-6)
    return np.clip(ndvi, -1, 1), np.clip(ndwi, -1, 1)


def _synthetic(geojson: dict, date: dt.date, seed: int) -> dict:
    """Deterministic stand-in scene. A vegetated blob (mangrove-like) over a
    darker water/soil background so segmentation + NDVI look plausible."""
    rng = np.random.default_rng(seed)
    n = 96
    yy, xx = np.mgrid[0:n, 0:n]
    # sigma=n/7 -> ~13% of bbox classifies as mangrove, matching the order of
    # magnitude of real Sentinel-2 segmentation so a fallback frame in the
    # time-lapse doesn't spike the chart.
    blob = np.exp(-(((xx - n / 2) ** 2 + (yy - n / 2) ** 2) / (2 * (n / 7.0) ** 2)))
    veg = 0.15 + 0.65 * blob + rng.normal(0, 0.04, (n, n))
    ndvi = np.clip(veg, -0.2, 0.95).astype("float32")
    ndwi = np.clip(0.2 - 0.6 * blob + rng.normal(0, 0.04, (n, n)), -1, 1).astype("float32")
    return {
        "ndvi": ndvi,
        "ndwi": ndwi,
        "valid": np.ones((n, n), bool),
        "pixel_area_ha": _pixel_area_ha(geojson, (n, n)),
        "date": date.isoformat(),
        "source": "synthetic",
    }


def fetch_scene(geojson: dict, date: dt.date | None = None, *, window_days: int = 30,
                max_cloud: int = 20) -> dict:
    """Best low-cloud Sentinel-2 scene near `date`, clipped to the polygon.

    Returns ndvi/ndwi 2D arrays, valid mask, pixel_area_ha, scene date, source.
    Falls back to a synthetic scene on any error.
    """
    date = date or dt.date.today()
    seed = abs(hash((round(_bbox(geojson)[0], 3), date.toordinal()))) % (2**31)
    try:
        import planetary_computer as pc
        import rioxarray  # noqa: F401  (registers .rio accessor)
        from pystac_client import Client

        start = date - dt.timedelta(days=window_days)
        end = date + dt.timedelta(days=window_days)
        cat = Client.open(STAC_URL)
        search = cat.search(
            collections=[COLLECTION],
            bbox=list(_bbox(geojson)),
            datetime=f"{start.isoformat()}/{end.isoformat()}",
            query={"eo:cloud_cover": {"lt": max_cloud}},
            sortby=[{"field": "properties.eo:cloud_cover", "direction": "asc"}],
        )
        items = list(search.items())
        if not items:
            return _synthetic(geojson, date, seed)
        item = pc.sign(items[0])

        import rioxarray

        def band(asset: str) -> "np.ndarray":
            da = rioxarray.open_rasterio(item.assets[asset].href).rio.clip(
                [geojson], crs="EPSG:4326", from_disk=True, drop=True
            )
            return da.squeeze().values

        red, nir, green = band("B04"), band("B08"), band("B03")
        ndvi, ndwi = _indices(red, nir, green)
        valid = (red > 0) & (nir > 0)
        return {
            "ndvi": ndvi,
            "ndwi": ndwi,
            "valid": valid,
            "pixel_area_ha": _pixel_area_ha(geojson, ndvi.shape),
            "date": item.properties["datetime"][:10],
            "source": "sentinel-2-l2a",
        }
    except Exception:
        # ponytail: blanket catch — any PC/GDAL hiccup must not break demo.
        return _synthetic(geojson, date, seed)
