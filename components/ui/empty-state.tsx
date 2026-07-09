import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center",
        className
      )}
    >
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface2 text-muted shadow-soft">
        {icon}
      </div>
      <div>
        <h3 className="text-[15px] font-bold">{title}</h3>
        <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-muted">
          {body}
        </p>
      </div>
      {action && <div className="mt-2 flex items-center gap-2.5">{action}</div>}
    </div>
  );
}
