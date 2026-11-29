import { Shirt, ShoppingBag } from "lucide-react";
import type { Product } from "../core/model";
export function ProductIcon({ product }: { product: Product }) {
  if (product === "tote") return <ShoppingBag size={31} />;
  if (product === "pants" || product === "shorts")
    return (
      <svg
        width="31"
        height="31"
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <path
          d={
            product === "pants"
              ? "M8 3H24L27 29H18L16 14L14 29H5Z"
              : "M7 5H25L28 24H18L16 14L14 24H4Z"
          }
        />
        <path d="M8 8H24M16 4V12" />
      </svg>
    );
  return <Shirt size={31} strokeWidth={product === "tee" ? 1.2 : 2} />;
}
