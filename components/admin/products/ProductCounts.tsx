import { adminCardClass } from "@/components/admin/AdminUi";

type ProductCountsProps = {
  total: number;
  active: number;
  draft: number;
  retired: number;
};

const countStyles = [
  { label: "Total", valueKey: "total", color: "text-[#332A2E]" },
  { label: "Active", valueKey: "active", color: "text-[#3F7355]" },
  { label: "Draft", valueKey: "draft", color: "text-[#846348]" },
  { label: "Retired", valueKey: "retired", color: "text-[#6C625E]" },
] as const;

export function renderProductCounts({
  total,
  active,
  draft,
  retired,
}: ProductCountsProps) {
  const values = { total, active, draft, retired };

  return (
    <section
      aria-label="Product counts"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {countStyles.map((item) => (
        <div key={item.label} className={`${adminCardClass} px-4 py-3.5`}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#786761]">
            {item.label}
          </p>
          <p
            className={`mt-1.5 font-serif text-2xl font-semibold ${item.color}`}
          >
            {values[item.valueKey]}
          </p>
        </div>
      ))}
    </section>
  );
}
