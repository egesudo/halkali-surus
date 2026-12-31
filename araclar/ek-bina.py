"""OSM'de bulunmayan binalarin izlerini Overture Maps'in acik verisinden ceker (ODbL): veri/ek-binalar.json

pip install pyarrow shapely; python araclar/ek-bina.py [surum]
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor

import pyarrow.fs as fs
import pyarrow.parquet as pq
import shapely

SURUM = sys.argv[1] if len(sys.argv) > 1 else "2026-12-16.0"
B, G, D, K = 28.755, 41.011, 28.823, 41.055  # indir.ts ile ayni alan
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"),
                     **({"tls_ca_file_path": os.environ["SSL_CERT_FILE"]} if os.environ.get("SSL_CERT_FILE") else {}))


def satirlar(yol):
    f = pq.ParquetFile(s3.open_input_file(yol))
    sutun = {f.metadata.schema.column(i).path: i for i in range(f.metadata.num_columns)}
    aralik = lambda g, ad: f.metadata.row_group(g).column(sutun[f"bbox.{ad}"]).statistics
    grup = [g for g in range(f.metadata.num_row_groups)
            if aralik(g, "xmin").min <= D and aralik(g, "xmax").max >= B and aralik(g, "ymin").min <= K and aralik(g, "ymax").max >= G]
    return f.read_row_groups(grup, columns=["id", "geometry", "bbox", "sources"]).to_pylist() if grup else []


dosyalar = [q.path for q in s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{SURUM}/theme=buildings/type=building/")) if q.size]
cikti = []
with ThreadPoolExecutor(32) as havuz:
    for liste in havuz.map(satirlar, dosyalar):
        for r in liste:
            k = r["bbox"]
            if k["xmax"] < B or k["xmin"] > D or k["ymax"] < G or k["ymin"] > K or r["sources"][0]["dataset"] == "OpenStreetMap":
                continue
            g = shapely.from_wkb(r["geometry"])
            for p in getattr(g, "geoms", [g]):
                cikti.append([1_000_000_000_000 + int(r["id"].replace("-", "")[:10], 16), [[round(x, 6), round(y, 6)] for x, y in p.exterior.coords[:-1]]])
cikti.sort()
with open("veri/ek-binalar.json", "w") as f:
    f.write('{"kaynak":"Overture Maps %s, Microsoft ML Buildings (ODbL)","binalar":[\n%s\n]}\n' % (SURUM, ",\n".join(json.dumps(q, separators=(",", ":")) for q in cikti)))
print(len(cikti))
