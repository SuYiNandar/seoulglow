// Reference only: these products are not available for new purchases.
// Keep their original identity so existing browser data can be shown safely.
export const retiredProducts = [
  { id: 1, name: "Juicy Lasting Tint", price: 390 },
  { id: 2, name: "Relief Sun Sunscreen", price: 590 },
  { id: 3, name: "Advanced Snail 96 Essence", price: 650 },
  { id: 4, name: "Lip Sleeping Mask", price: 790 },
  { id: 5, name: "Ceramide Ato Lotion", price: 690 },
  { id: 6, name: "Ceramide Ato Concentrate Cream", price: 590 },
  { id: 7, name: "Ceramide Ato Top to Toe Wash", price: 490 },
];

export function isRetiredProductId(id: unknown): id is number {
  return retiredProducts.some((product) => product.id === id);
}
