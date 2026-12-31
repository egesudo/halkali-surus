/** Ayni anahtara ayni nesneyi verir; son kullanan birakinca nesneyi atar. Gezilen mahallelerin levhalari bellekte birikmez. */
export class SayacliDepo<T> {
  private l = new Map<string, { v: T; n: number }>();
  private ters = new Map<T, string>();
  constructor(private at: (v: T) => void) {}
  al(ad: string, kur: () => T): T {
    let k = this.l.get(ad);
    if (!k) {
      this.l.set(ad, (k = { v: kur(), n: 0 }));
      this.ters.set(k.v, ad);
    }
    k.n++;
    return k.v;
  }
  /** Depodan gelmeyen nesneye dokunmaz. */
  birak(v: T) {
    const ad = this.ters.get(v),
      k = ad === undefined ? undefined : this.l.get(ad);
    if (!k || --k.n > 0) return;
    this.l.delete(ad!);
    this.ters.delete(v);
    this.at(v);
  }
  get boy() {
    return this.l.size;
  }
  kapat() {
    for (const k of this.l.values()) this.at(k.v);
    this.l.clear();
    this.ters.clear();
  }
}
