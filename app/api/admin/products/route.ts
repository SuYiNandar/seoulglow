import {
  getAdminProductsResponse,
  retireAdminProductResponse,
  saveAdminProductResponse,
} from "@/lib/product-images/admin-api";

export async function GET() {
  return getAdminProductsResponse();
}

export async function POST(request: Request) {
  return saveAdminProductResponse(request);
}

export async function PATCH(request: Request) {
  return retireAdminProductResponse(request);
}
