export type Product = {
  id: number;
  name: string;
  // Optional compact card heading; name remains the full product/order identity.
  cardName?: string;
  brand: string;
  price: number;
  category: string;
  image: string;
  images?: string[];
  description: string;
};

// Illustrative demo prices in Thai baht, not verified retail prices.
export const PRODUCT_IMAGE_PLACEHOLDER = "/products/image-unavailable.svg";

// User-supplied product photos in public/products; keep their existing filenames.
// Missing files are handled by the image components; no photos are fabricated.
export const PRODUCT_IMAGES = {
  101: "/products/anua.jpeg",
  102: "/products/cen.jpeg",
  103: "/products/torriden.jpeg",
  104: "/products/roung.jpeg",
  105: "/products/isntree.jpeg",
  106: "/products/ink.jpeg",
  107: "/products/sugar.jpeg",
} as const;

export const products: Product[] = [
  {
    id: 101,
    brand: "ANUA",
    name: "Heartleaf 77 Soothing Toner, 250ml",
    category: "Skincare",
    price: 590,
    image: PRODUCT_IMAGES[101],
    description: "A facial toner with heartleaf extract for lightweight hydration after cleansing.",
  },
  {
    id: 102,
    brand: "SKIN1004",
    name: "Madagascar Centella Ampoule, 100ml",
    category: "Skincare",
    price: 690,
    image: PRODUCT_IMAGES[102],
    description: "A lightweight facial ampoule with Centella asiatica extract for a simple hydrating routine.",
  },
  {
    id: 103,
    brand: "Torriden",
    name: "DIVE-IN Low Molecular Hyaluronic Acid Serum, 50ml",
    cardName: "DIVE-IN Serum, 50ml",
    category: "Skincare",
    price: 550,
    image: PRODUCT_IMAGES[103],
    description: "A lightweight hyaluronic acid serum that helps skin feel hydrated.",
  },
  {
    id: 104,
    brand: "ROUND LAB",
    name: "1025 Dokdo Cleanser, 150ml",
    category: "Skincare",
    price: 490,
    image: PRODUCT_IMAGES[104],
    description: "A foaming facial cleanser for washing away everyday impurities and excess oil.",
  },
  {
    id: 105,
    brand: "Isntree",
    name: "Hyaluronic Acid Watery Sun Gel, 50ml",
    category: "Sun Care",
    price: 550,
    image: PRODUCT_IMAGES[105],
    description: "A water-based sunscreen gel with hyaluronic acid and a lightweight finish.",
  },
  {
    id: 106,
    brand: "Peripera",
    name: "Ink Mood Glowy Tint — #03 Rose In Mind",
    category: "Makeup",
    price: 350,
    image: PRODUCT_IMAGES[106],
    description: "A glossy lip tint in shade #03 Rose In Mind from the original Ink Mood Glowy Tint range.",
  },
  {
    id: 107,
    brand: "dasique",
    name: "Shadow Palette #01 Sugar Brownie",
    category: "Makeup",
    price: 990,
    image: PRODUCT_IMAGES[107],
    description: "A nine-shade eyeshadow palette with brown tones and matte, shimmer and glitter finishes.",
  },
];

export const productCategories = Array.from(new Set(products.map((product) => product.category)));

// Explicit order keeps homepage curation independent of catalog ordering.
export const featuredProducts = [101, 103, 106, 107].map((id) => products.find((product) => product.id === id)!);
