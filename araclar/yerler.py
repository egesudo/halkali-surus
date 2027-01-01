"""Oyun alanindaki dukkanlarin turunu, adini ve yerini Overture Maps'in acik verisinden ceker: veri/yerler.json

pip install pyarrow; python araclar/yerler.py [surum]
Telefon, e-posta, adres ve web alanlari istenmez; dukkan olmayan kayitlar yazilmaz. Eslemeler: veri/yer-turleri.json
"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor

import pyarrow.fs as fs
import pyarrow.parquet as pq

SURUM = sys.argv[1] if len(sys.argv) > 1 else "2026-12-16.0"
B, G, D, K = 28.7625, 41.0145, 28.8118, 41.0465  # ortak/geo.ts'teki KUTU
SUTUN = ["id", "names", "taxonomy", "brand", "confidence", "operating_status", "bbox", "sources"]
s3 = fs.S3FileSystem(anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"),
                     **({"tls_ca_file_path": os.environ["SSL_CERT_FILE"]} if os.environ.get("SSL_CERT_FILE") else {}))
t = json.load(open("veri/yer-turleri.json", encoding="utf-8"))
kategori = {k: tur for tur, l in t["kategori"].items() for k in l}


def sade(s):
    return " ".join(s.replace("İ", "i").replace("I", "ı").lower().translate(str.maketrans("çğıöşüâî", "cgiosuai")).split())


def duzelt(s):
    """Iki kez kodlanmis Turkce harfleri onarir."""
    try:
        s = s.encode("cp1252").decode("utf-8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        pass
    return " ".join(s.split())


def satirlar(yol):
    f = pq.ParquetFile(s3.open_input_file(yol))
    sutun = {f.metadata.schema.column(i).path: i for i in range(f.metadata.num_columns)}
    aralik = lambda g, ad: f.metadata.row_group(g).column(sutun[f"bbox.{ad}"]).statistics
    grup = [g for g in range(f.metadata.num_row_groups)
            if aralik(g, "xmin").min <= D and aralik(g, "xmax").max >= B and aralik(g, "ymin").min <= K and aralik(g, "ymax").max >= G]
    return f.read_row_groups(grup, columns=SUTUN).to_pylist() if grup else []


def turu(ad, kat):
    a = sade(ad)
    if any(f" {w}" in f" {a}" for w in t["disla"]):
        return None
    return next((tur for w, tur in t["ad"] if f" {w}" in f" {a}"), kategori.get(kat))


dosyalar = [q.path for q in s3.get_file_info(fs.FileSelector(f"overturemaps-us-west-2/release/{SURUM}/theme=places/type=place/")) if q.size]
cikti = []
with ThreadPoolExecutor(32) as havuz:
    for liste in havuz.map(satirlar, dosyalar):
        for r in liste:
            x, y, ad = r["bbox"]["xmin"], r["bbox"]["ymin"], duzelt((r["names"] or {}).get("primary") or "")
            if not (B < x < D and G < y < K) or not ad or (r["confidence"] or 0) <= 0.7 or (r["operating_status"] or "open") != "open":
                continue
            tur = turu(ad, (r["taxonomy"] or {}).get("primary"))
            if not tur:
                continue
            marka = r["brand"] or {}
            zincir = bool(marka.get("wikidata") or (marka.get("names") or {}).get("primary")) or any(
                f"{sade(ad)} ".startswith(f"{w} ") or f"{sade(ad)} ".startswith(f"{w}'") for w in t["zincir"])
            cikti.append([r["id"], ad, tur, round(y, 6), round(x, 6), round(r["confidence"], 2), r["sources"][0]["dataset"], int(zincir)])
cikti.sort()
with open("veri/yerler.json", "w", encoding="utf-8") as f:
    f.write('{"kaynak":"Overture Maps %s: Meta, Microsoft ve Uberall (CDLA-Permissive-2.0), Foursquare (Apache-2.0), AllThePlaces (CC0-1.0)","yerler":[\n%s\n]}\n'
            % (SURUM, ",\n".join(json.dumps(q, separators=(",", ":"), ensure_ascii=False) for q in cikti)))
print(len(cikti), "yer,", sum(q[7] for q in cikti), "zincir")
