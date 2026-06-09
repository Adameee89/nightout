import { Music2 } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-surface px-6 py-16 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-surface-elevated text-primary">
        {icon ?? <Music2 className="h-6 w-6" />}
      </div>
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">{title}</h3>
        {subtitle ? <p className="text-sm text-muted-foreground max-w-sm">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
