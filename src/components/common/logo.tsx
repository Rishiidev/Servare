import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/constants";

/** Servare mark, rendered from the brand PNG's alpha so it takes the current text colour. */
export function LogoMark({ className }: { className?: string }) {
  return <span role="img" aria-label={APP_NAME} className={cn("brand-mark inline-block size-8", className)} />;
}

/** Lime tile with the deep-green mark: the app icon. */
export function LogoTile({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-[11px] bg-brand text-brand-ink", className)}>
      <LogoMark className="size-[62%]" />
    </span>
  );
}
