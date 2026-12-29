import SettingsPanel from "@/components/SettingsPanel";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Settings
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Workspace profile, approval policy, team roles and billing for this
        tenant — what you can change depends on your role in the workspace,
        and UC-10 itself can never be switched off.
      </p>
      <div className="mt-6">
        <SettingsPanel />
      </div>
    </section>
  );
}
