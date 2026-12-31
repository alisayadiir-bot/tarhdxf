import type { DxfProduct } from "@/types";
import { productImageAlt } from "@/lib/productImageAlt";
import DxfSvgThumb from "./DxfSvgThumb";
import styles from "./ProductArtwork.module.css";

type Props = {
  product: Pick<DxfProduct, "id" | "title" | "previewImage" | "pattern" | "formats" | "cutReady">;
  alt?: string;
  priority?: boolean;
};

export default function ProductArtwork({ product, alt, priority }: Props) {
  const formats = Array.from(new Set(product.formats || []));
  return (
    <span className={styles.frame} data-artwork={product.id}>
      <span className={styles.window}>
        {product.previewImage ? (
          <img src={product.previewImage} alt={alt || productImageAlt(product)}
            width={800} height={530} loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined} decoding="async" />
        ) : <DxfSvgThumb pattern={product.pattern} />}
      </span>
      <span className={styles.ribbon} dir="ltr">
        {formats.length > 0 && formats.length <= 4 ? formats.map(format => (
          <span className={styles.file} key={format}>
            <svg viewBox="0 0 52 66" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <path d="M35 2H7Q2 2 2 7V59Q2 64 7 64H45Q50 64 50 59V17L35 2V12Q35 17 40 17H50"/>
            </svg>
            {format}
          </span>
        )) : <span className={styles.many}>{formats.join(" · ") || product.id}</span>}
      </span>
      {!product.cutReady && <span dir="ltr" className={styles.code}>{product.id}</span>}
    </span>
  );
}
