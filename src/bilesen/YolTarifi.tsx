import type { Durum } from "@/oyun/oyun";
import s from "./YolTarifi.module.css";

const OK: Record<NonNullable<Durum["yol"]>["tur"], string> = {
  duz: "M20 36V8M9 18 20 6l11 12",
  sag: "M12 36V20q0-6 6-6h14M23 4l10 10-10 10",
  sol: "M28 36V20q0-6-6-6H8M17 4 7 14l10 10",
  geri: "M28 36V16a8 8 0 0 0-16 0v16M3 23l9 10 9-10",
};
/** Siradaki donus ve kalan yol; kahverengi levhada onunden gecilen yerin adi. */
export default function YolTarifi({ yol, yer, birak }: Pick<Durum, "yol" | "yer"> & { birak(): void }) {
  return (
    <>
      {yol && (
        <div className={s.yol}>
          <svg viewBox="0 0 40 40" aria-hidden>
            <path d={OK[yol.tur]} />
          </svg>
          <p>
            <b>{yol.metin}</b>
            <span>{yol.sokak && yol.tur !== "duz" ? yol.sokak : yol.hedef}</span>
          </p>
          <button
            type="button"
            aria-label="Tarifi bırak"
            onClick={(e) => {
              e.currentTarget.blur();
              birak();
            }}
          >
            ×
          </button>
        </div>
      )}
      {yer && (
        <p className={s.yer} role="status">
          <b>{yer.ad}</b>
          <span>{yer.tur}</span>
          {yer.yeni && <em>Deftere girdi</em>}
        </p>
      )}
    </>
  );
}
