
export type OrderItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
};

export type DemoOrder = {
  orderId: string;
  createdAt: string;
  items: OrderItem[];
  totalItems: number;
  total: number;
  status: "Demo Confirmed";
};

export const ORDERS_STORAGE_KEY = "seoulglow-orders";
