import type { ReactNode } from "react";
import { CircleHelp } from "lucide-react";

export default function ContextHelp({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="my-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-slate-800">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg font-bold text-sky-950 outline-none focus-visible:ring-2 focus-visible:ring-sky-700 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
        <CircleHelp size={19} aria-hidden="true" />
        <span>{title}</span>
      </summary>
      <div className="mt-3 space-y-3 border-t border-sky-200 pt-3 text-sm leading-7">
        {children}
      </div>
    </details>
  );
}
