import { notFound } from "next/navigation";
import AddToCartButton from "@/components/AddToCartButton";
import ProductGallery from "@/components/ProductGallery";
import ProductRating from "@/components/ProductRating";
import ProductReviews from "@/components/ProductReviews";
import RelatedProducts from "@/components/RelatedProducts";
import WishlistButton from "@/components/WishlistButton";
import { readActiveProducts } from "@/lib/catalog/server";

type ProductDetailsProps = {
  params: Promise<{ id: string }>;
};

// Resolve URL data below Suspense so every product can share the same shell.
export default async function ProductDetails({ params }: ProductDetailsProps) {
  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const products = await readActiveProducts();

  const product = products.find(
    (item) => item.id === Number(id)
  );

  if (!product) {
    notFound();
  }

  return (
    <>
      <section aria-labelledby="product-heading" className="mt-3 grid min-w-0 items-start gap-4 rounded-[28px] border border-[#EADBD5] bg-[#F2E8E3] p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] lg:gap-6">
        <ProductGallery productId={product.id} key={product.id} name={product.name} image={product.image} images={product.images} />
        <div className="min-w-0 rounded-2xl border border-[#EFE2DC] bg-[#FFFCF8] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A94D6B]">
              {product.category}
            </p>
            <span aria-hidden="true" className="h-3 w-px bg-[#D9BCC6]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-600">
              {product.brand}
            </p>
          </div>
          <h1 id="product-heading" className="mt-3 break-words font-serif text-3xl font-medium leading-tight tracking-tight text-[#29252A] sm:text-[2rem]">
            {product.name}
          </h1>
          <ProductRating productId={product.id} />
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[#A94D6B]">
            ฿{product.price.toLocaleString()}
          </p>
          <section aria-labelledby="product-description-heading" className="mt-3">
            <h2 id="product-description-heading" className="sr-only">
              About this product
            </h2>
            <p className="max-w-prose text-sm leading-6 text-gray-600">
              {product.description}
            </p>
          </section>
          <div className="mt-4 border-t border-[#E8D8D0] pt-4">
            <AddToCartButton
              product={{
                id: product.id,
                name: product.name,
                price: product.price,
              }}
            />
          </div>
          <div className="mt-3">
            <WishlistButton
              productId={product.id}
              productName={product.name}
            />
          </div>
          <details className="group mt-4 border-t border-[#E8D8D0]">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-medium text-[#29252A] focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A94D6B] [&::-webkit-details-marker]:hidden">
              Product details
              <span aria-hidden="true" className="text-xl font-normal text-[#A94D6B] group-open:hidden">+</span>
              <span aria-hidden="true" className="hidden text-xl font-normal text-[#A94D6B] group-open:inline">−</span>
            </summary>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 border-t border-[#EFE2DC] py-3 text-sm">
              <dt className="text-gray-600">Brand</dt>
              <dd className="break-words text-right font-medium text-[#29252A]">{product.brand}</dd>
              <dt className="text-gray-600">Category</dt>
              <dd className="break-words text-right font-medium text-[#29252A]">{product.category}</dd>
            </dl>
          </details>
        </div>
      </section>
      <ProductReviews productId={product.id} />
      <RelatedProducts
        products={products}
        currentProductId={product.id}
        category={product.category}
      />
    </>
  );
}
