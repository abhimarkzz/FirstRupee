import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";

export default function Home() {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading workbench</p>}>
      <AppShell />
    </Suspense>
  );
}
