import type {
  AdminCustomerStatus,
  AdminOrderStatus,
  AdminProductStatus,
} from "@/data/admin-demo";
import {
  adminCustomerStatusLabels,
  adminOrderStatusLabels,
  adminProductStatusLabels,
} from "@/lib/admin-demo";

type AdminDisplayStatus =
  | AdminProductStatus
  | AdminOrderStatus
  | AdminCustomerStatus
  | "visible"
  | "hidden";

const statusLabels: Record<AdminDisplayStatus, string> = {
  ...adminProductStatusLabels,
  ...adminOrderStatusLabels,
  ...adminCustomerStatusLabels,
  visible: "Visible",
  hidden: "Hidden",
};

const statusStyles: Record<AdminDisplayStatus, string> = {
  active: "border-[#B9D8C7] bg-[#EDF7F1] text-[#2F6A49]",
  draft: "border-[#DCCBAF] bg-[#F8F1E5] text-[#745B35]",
  retired: "border-[#D8D2CE] bg-[#F3F0EE] text-[#6C625E]",
  inactive: "border-[#D8D2CE] bg-[#F3F0EE] text-[#6C625E]",
  pending: "border-[#E8D1A6] bg-[#FDF5E5] text-[#805A1C]",
  confirmed: "border-[#BFD6E4] bg-[#EEF6FA] text-[#34647B]",
  shipped: "border-[#C9C7E3] bg-[#F3F2FC] text-[#57518F]",
  delivered: "border-[#B9D8C7] bg-[#EDF7F1] text-[#2F6A49]",
  cancelled: "border-[#E8BBB6] bg-[#FFF3F2] text-[#963E37]",
  visible: "border-[#B9D8C7] bg-[#EDF7F1] text-[#2F6A49]",
  hidden: "border-[#D8D2CE] bg-[#F3F0EE] text-[#6C625E]",
};

export default function AdminStatusBadge({
  status,
}: {
  status: AdminDisplayStatus;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${statusStyles[status]}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full bg-current opacity-70"
        aria-hidden="true"
      />
      {statusLabels[status]}
    </span>
  );
}
