interface ComingSoonProps {
  title: string;
  description: string;
  /** Playground day this section arrives, e.g. "Day 3 · Thu 17 Dec". */
  arrives: string;
}

export default function ComingSoon({ title, description, arrives }: ComingSoonProps) {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        {description}
      </p>
      <div className="mt-6 rounded-xl border border-dashed border-nexora-300 bg-nexora-50 px-5 py-8 text-center">
        <p className="text-sm font-semibold text-nexora-800">
          Coming in the playground
        </p>
        <p className="mt-1 text-sm text-slate-500">
          This section is being built day by day as a replica of the Nexora
          platform. It arrives on {arrives}.
        </p>
      </div>
    </section>
  );
}
