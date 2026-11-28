import type { DemoOrder } from "@/data/orders";

export function renderOrderCard(order: DemoOrder) {
  return (
    <div
      key={order.orderId}
      className="min-w-0 rounded-2xl bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-pink-100 pb-5 sm:flex-row">
        <div className="min-w-0">
          <p className="text-sm text-gray-600">Order Number</p>
          <h2 className="mt-1 break-all font-semibold text-[#29252A]">
            {order.orderId}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <div>
          <span className="inline-block rounded-full bg-pink-50 px-4 py-2 text-sm font-medium text-[#A94D6B]">
            {order.status}
          </span>
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex justify-between gap-4 text-sm">
            <span className="min-w-0 break-words text-gray-600">
              {item.name} × {item.quantity}
            </span>
            <span className="shrink-0 font-medium text-[#29252A]">
              ฿{(item.price * item.quantity).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex justify-between border-t border-pink-100 pt-5">
        <span className="font-semibold text-[#29252A]">
          Total ({order.totalItems} items)
        </span>
        <span className="text-lg font-bold text-[#A94D6B]">
          ฿{order.total.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
