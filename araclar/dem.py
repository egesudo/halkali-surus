"""Copernicus DEM GLO-30'dan Halkali cevresini ceker: python araclar/dem.py (gerekenler: numpy scipy rasterio).

Uydu yuzey modeli catilari da olcer: 3 x 3 acma suzgeci tek duran yukseklikleri siler, yamaci kaydirmaz; sonra yumusatilir. Cikti dm tam sayi,
satirlar kuzeyden guneye, hucre ortalari.
"""
import json
import numpy as np
import rasterio
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter, grey_opening

KAYNAK = "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N41_00_E028_00_DEM/Copernicus_DSM_COG_10_N41_00_E028_00_DEM.tif"
BATI, GUNEY, DOGU, KUZEY = 28.745, 41.0, 28.822, 41.055
with rasterio.open(KAYNAK) as d:
    p = from_bounds(BATI, GUNEY, DOGU, KUZEY, d.transform).round_offsets().round_lengths()
    z = d.read(1, window=p).astype(float)
    t = d.window_transform(p)
z = gaussian_filter(grey_opening(z, 3), 1.5)
json.dump(
    dict(
        kaynak="Copernicus DEM GLO-30, 3x3 acma + gauss 1.5",
        boylam0=round(t.c + t.a / 2, 8), enlem0=round(t.f + t.e / 2, 8), adimB=t.a, adimE=-t.e,
        en=z.shape[1], boy=z.shape[0], h=[int(v) for v in np.round(z.ravel() * 10)],
    ),
    open("veri/arazi.json", "w"), separators=(",", ":"),
)
print(z.shape, z.min().round(1), z.max().round(1))
