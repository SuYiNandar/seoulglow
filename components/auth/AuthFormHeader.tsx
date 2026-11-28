type AuthFormHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export default function AuthFormHeader({
  eyebrow,
  title,
  description,
}: AuthFormHeaderProps) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A94D6B]">
        {eyebrow}
      </p>
      <h2 className="mt-2 font-serif text-3xl text-[#29252A]">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-gray-600">{description}</p>
    </div>
  );
}
