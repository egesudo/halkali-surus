// Ilk kareden sonra inen varliklar: gok, agac, insan, trafik agi, kroki, tasit modelleri. Biri inmezse oyun onsuz surer.
import { AmbulansGorseli } from "../trafik/ambulans";
import * as THREE from "three";
import type { Kroki } from "../../ortak/bicim";
import type { DizinKaydi } from "../../ortak/dizin";
import { haritaCiz } from "../kroki";
import { sokakBulucu } from "../rota";
import { TasitCizer, TasitModelleri } from "../arac/tasit";
import type { TrafikAgi } from "../trafik/serit";
import { Insanlar } from "../yaya/insanlar";
import { dene, ikili, json, model, sikisik } from "../yukle";
import type { Baglam } from "./baglam";

export function varliklariYukle(b: Baglam, sinyal: AbortSignal, hazir: Promise<unknown>, trafikKur: (ag: TrafikAgi) => void) {
  const { kok, doku: d, oy, cevre, yasam } = b,
    yuksek = d === "yuksek",
    glb = (ad: string) => model(`${kok}varlik/model/${ad}.glb`, sinyal);
  const agac = async () => {
    const [yakin, orta, yaprak] = await Promise.all([
      glb(`agac-${d}`),
      glb(`agac-${yuksek ? "dusuk" : "uzak"}`),
      dene<THREE.Texture>(
        () =>
          sikisik(`${kok}varlik/doku/yaprak.ktx2`).catch(() =>
            ikili(`${kok}varlik/doku/yaprak.webp`, (a) => new THREE.TextureLoader().loadAsync(a)),
          ),
        sinyal,
      ),
    ]);
    yaprak.colorSpace = THREE.SRGBColorSpace;
    yaprak.anisotropy = 4;
    if (!b.kapaliMi()) cevre.esya.agacKur(yakin.scene, orta.scene, yaprak, b.r);
    else yaprak.dispose();
  };
  const sokak = async () => {
    const [a, u] = await Promise.all([glb(`yasam-${d}`), ...(yuksek ? [glb("yasam-dusuk")] : [])]);
    if (!b.kapaliMi()) yasam.modelKur(a, u);
  };
  const insanlar = async () => {
    const y = await Insanlar.yukle(kok, d, sinyal, cevre.ag, cevre, oy.konum);
    if (b.kapaliMi()) return y.kapat();
    b.insanlar = y;
    yasam.pozKur(y.pozlar());
    b.kisi = y.kisiYap(Math.random() < 0.5 ? "genc_kadin" : "genc_erkek");
    b.kisi.grup.visible = false;
    b.s.add(y.grup, b.kisi.grup);
  };
  const trafik = async () => {
    const ag = await dene(() => json<TrafikAgi>(`${kok}harita/trafik.json`, sinyal), sinyal);
    b.serit = ag.s;
    b.rehber.ag = ag;
    trafikKur(ag);
  };
  const kroki = async () => {
    const q = await dene(() => json<Kroki>(`${kok}harita/kroki.json`, sinyal), sinyal);
    if (b.kapaliMi()) return;
    const yon = () => Math.PI - (oy.arac ? oy.arac.yon : b.takip.bakisYonu);
    b.rehber.sokak = sokakBulucu(q, cevre.temel.adlar);
    b.harita = {
      resim: haritaCiz(q, cevre.temel),
      konum: () => ({ x: oy.konum.x, z: oy.konum.z, yon: yon() }),
      rota: () => b.rehber.rota && { rota: b.rehber.rota, s: b.rehber.gidilen },
      dizin: () => b.rehber.dizin,
    };
    b.bildir({ harita: true });
  };
  const dizin = async () => {
    b.rehber.dizin = await dene(() => json<DizinKaydi[]>(`${kok}harita/dizin.json`, sinyal), sinyal);
    b.defter.dizinKoy(b.rehber.dizin);
  };
  const tasitlar = async () => {
    const g = await TasitModelleri.yukle(kok, d, sinyal);
    if (b.kapaliMi()) return g.kapat();
    b.cizer = new TasitCizer(g);
    b.cizer.gorunur = b.cevre.orten.nesne;
    b.s.add(b.cizer.grup);
    const govde = g.geo.get("minibus-opak-dusuk");
    if (govde) {
      b.ambulans = new AmbulansGorseli(govde);
      b.s.add(b.ambulans.grup);
      b.kapatilacak.push(() => b.ambulans?.kapat());
    }
  };
  const gok = dene(() => b.isik.yukle(`${kok}varlik/`, d), sinyal);
  return Promise.allSettled([gok, agac(), hazir, sokak(), insanlar(), trafik(), kroki(), dizin(), tasitlar()]);
}
