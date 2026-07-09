import { cn } from "@/lib/utils";

export function Card({
  className,
  hover,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { hover?: boolean }) {
  return (
    <div
      className={cn(
        "relative rounded-xl2 border border-line bg-surface shadow-soft",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-px before:rounded-t-xl2 before:bg-gradient-to-r before:from-transparent before:via-line-strong before:to-transparent",
        hover &&
          "transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift hover:border-line-strong",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  icon,
  title,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 px-5 pt-5 pb-3", className)}>
      <h2 className="flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.14em] text-muted">
        {icon ? (
          <span className="grid h-7 w-7 place-items-center rounded-lg border border-line bg-surface2 text-muted">
            {icon}
          </span>
        ) : null}
        {title}
      </h2>
      {action}
    </div>
  );
}

export function CardBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...props} />;
}
