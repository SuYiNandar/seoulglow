import { ADMIN_ORDER_STATUSES, type AdminOrderStatus } from "@/data/admin-demo";
import {
  adminOrderStatusLabels,
  type AdminDashboardMetrics,
} from "@/lib/admin-demo";
import { adminCardClass } from "@/components/admin/AdminUi";

const pipelineStyles: Record<AdminOrderStatus, string> = {
  pending: "bg-[#D6A64C]",
  confirmed: "bg-[#6799B3]",
  shipped: "bg-[#8580C0]",
  delivered: "bg-[#5F9C78]",
  cancelled: "bg-[#C97770]",
};

export default function OrderPipelineCard({
  metrics,
}: {
  metrics: AdminDashboardMetrics;
}) {
  const maxPipelineCount = Math.max(
    1,
    ...ADMIN_ORDER_STATUSES.map((status) => metrics.statusCounts[status]),
  );

  return (
    <section className={`${adminCardClass} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#332A2E]">
            Order pipeline
          </h2>
          <p className="mt-1 text-sm text-[#7B6C67]">
            Current demo order states.
          </p>
        </div>
        <span className="rounded-full bg-[#F5ECE8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8A6A75]">
          {metrics.orderCount} total
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {ADMIN_ORDER_STATUSES.map((status) => {
          const count = metrics.statusCounts[status];
          const width =
            count === 0
              ? 0
              : Math.max(8, Math.round((count / maxPipelineCount) * 100));
          return (
            <div key={status}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-[#5C4A50]">
                  {adminOrderStatusLabels[status]}
                </span>
                <span className="font-semibold tabular-nums text-[#3A3034]">
                  {count}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F0E7E3]">
                <div
                  className={`h-full rounded-full ${pipelineStyles[status]}`}
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 rounded-xl bg-[#FBF3EF] px-4 py-3 text-sm leading-6 text-[#725E63]">
        <span className="font-semibold text-[#593B47]">
          {metrics.pendingOrderCount} awaiting review.
        </span>{" "}
        Status changes are limited to valid demo transitions.
      </div>
    </section>
  );
}
