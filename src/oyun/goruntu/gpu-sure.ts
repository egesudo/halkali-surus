// Karenin ekran kartinda gecen suresi, is is. Cevap birkac kare sonra gelir; kart desteklemiyorsa deger hic olusmaz.
const TIME_ELAPSED = 0x88bf,
  DISJOINT = 0x8fbb,
  EN_COK = 30;
export class GpuSure {
  private yolda: { q: WebGLQuery; ad: string }[] = [];
  private acik = false;
  private var: boolean;
  /** Bitmis olcumler: isin adi, ms; okuyan bosaltir. */ readonly ms: [ad: string, ms: number][] = [];
  constructor(private gl: WebGL2RenderingContext) {
    this.var = !!gl.getExtension("EXT_disjoint_timer_query_webgl2");
  }
  /** Yeni ise gecer; onceki is varsa orada biter. */
  basla(ad: string) {
    if (!this.var) return;
    if (this.acik) this.gl.endQuery(TIME_ELAPSED);
    this.acik = false;
    // Cevabi gelmeyen sorgu birikmez
    if (this.yolda.length >= EN_COK) return;
    const q = this.gl.createQuery();
    if (!q) return;
    this.gl.beginQuery(TIME_ELAPSED, q);
    this.yolda.push({ q, ad });
    this.acik = true;
  }
  bitir() {
    const { gl, yolda } = this;
    if (this.acik) gl.endQuery(TIME_ELAPSED);
    this.acik = false;
    // Kart saat degistirdiyse yoldaki olcumler guvenilmez
    const kopuk = this.var && gl.getParameter(DISJOINT);
    while (yolda.length && gl.getQueryParameter(yolda[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const { q, ad } = yolda.shift()!;
      if (!kopuk) this.ms.push([ad, gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6]);
      gl.deleteQuery(q);
    }
  }
  kapat() {
    this.yolda.forEach(({ q }) => this.gl.deleteQuery(q));
    this.yolda = [];
  }
}
