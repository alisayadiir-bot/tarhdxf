import { INITIAL_PRODUCTS } from "./mockData";

export const PUBLISHED_PRODUCT_IDS = new Set([
  "laser-ghab-001",
  "laser-panel-001",
  "laser-gol-001",
  "laser-gol-002",
  "laser-panel-002",
]);

export const PUBLISHED_PRODUCTS = INITIAL_PRODUCTS.filter((product) =>
  PUBLISHED_PRODUCT_IDS.has(product.id)
);
