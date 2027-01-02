// Oyundaki olaylari sese cevirir.
import type { Girdi } from "../fizik/arac";
import type { Baglam } from "./baglam";

/** Bir karede gelen carpmalarin en serti duyulur; kol da onunla titrer. */
export function carpmaDuyumu(b: Baglam) {
  let guc = 0;
  b.kapatilacak.push(b.olaylar.dinle("carpma", (v) => void (guc = Math.max(guc, v.guc))));
  return () => {
    const v = Math.max(guc, b.trafik?.carpma() ?? 0);
    guc = 0;
    if (!v) return;
    b.ses.carp(v);
    b.kol.titret(v / 9, 220);
  };
}

export function sesAdimi(b: Baglam, dt: number, g: Girdi, surtme = false) {
  const { ses, trafik, yasam, girdi, insanlar, takip, k } = b,
    { konum: K, arac: a, kimlik, yuruyen } = b.oy,
    uzak = (q: { x: number; z: number }) => Math.hypot(q.x - K.x, q.z - K.z);
  if (trafik) {
    for (const q of trafik.korna.splice(0)) {
      const { x, y: kot, z } = trafik.t.kutu(q),
        y = b.cevre.katta(x, z, kot);
      if (uzak({ x, z }) < 70) ses.trafikKornasi({ ad: q.ad, x, y, z });
    }
    const s = trafik.t.liste.find((q) => q.siren),
      K = s && trafik.t.kutu(s);
    ses.sirenCal(K && uzak(K) < 260 ? { x: K.x, y: b.cevre.katta(K.x, K.z, K.y ?? 0) + 1.8, z: K.z } : undefined, dt);
  }
  // Kayan lastik ve bozuk zemin kolu hafifce titretir
  if (a && a.hizKmh > 12) {
    const t = a.tekerler.reduce(
      (s, q) => Math.max(s, (q.temas ? Math.min(1, Math.max(0, q.kayma - 1) * 0.35) : 0) + (q.tutus < 0.6 ? 0.12 : 0)),
      0,
    );
    b.kol.titret(t * 0.6, 90);
  }
  if (yasam.kalkan) ses.kanat();
  const yakin = (trafik?.t.liste ?? [])
    .map((q) => {
      const { x, y, z } = trafik!.t.kutu(q);
      return { id: q.id, ad: q.ad, x, y, z, v: q.v, u: uzak({ x, z }) };
    })
    .filter((q) => q.u < 60)
    // Kutu goreli kot verir; ses mutlak yukseklikte durur
    .map((q) => ({ ...q, y: b.cevre.katta(q.x, q.z, q.y) }))
    .sort((q, w) => q.u - w.u);
  ses.guncelle(
    {
      ad: a ? kimlik.ad : undefined,
      devir: a?.motor.devir ?? 0,
      gaz: a ? (a.vites === "R" ? g.fren : g.gaz) : 0,
      hiz: a?.ileriHiz ?? 0,
      kayma: a ? Math.max(...a.tekerler.map((q) => q.kayma)) : 0,
      korna: girdi.korna && !!a,
      yuruyus: yuruyen?.gercek ?? 0,
      konum: k.position,
      bakis: takip.bakisYonu,
      yakin,
      surtme,
      yagmur: b.hava.yagmur,
      islak: b.hava.islak,
      kalabalik: insanlar?.yuruyus.liste.filter((y) => uzak(y) < 25).length ?? 0,
    },
    dt,
  );
}
