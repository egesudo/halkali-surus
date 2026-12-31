# Halkalı Serbest Sürüş

Gerçek Halkalı haritasında tarayıcıda oynanan serbest sürüş oyunu. Next.js, Three.js, Rapier.

- Tasarım: `docs/superpowers/specs/`
- Yapım planı: `docs/superpowers/plans/`
- Alınan kararlar: `docs/superpowers/kararlar.md`
- Yeni kopyada önce `npm install`, `npm run varlik`, `npm run tasit`, `npm run yasam`, `npm run harita` (model ve harita dosyaları git dışında üretilir)
- `npm run dev` geliştirme, `npm run build` sunucusuz çıktı (`out/`), `npm run yayin` tek klasörlük paket (`yayin/`)
- `npx vitest run` ve `npx playwright test --trace off` sınamalar

Harita verisi © OpenStreetMap katkıcıları (ODbL). OSM'de eksik olan 2.262 bina izi: Overture Maps Foundation, Microsoft (ODbL), `veri/ek-binalar.json` (`araclar/ek-bina.py` ile yenilenir).
