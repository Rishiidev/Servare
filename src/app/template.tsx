/** Subtle route transition (fade + 4px rise). Disabled automatically for reduced-motion users via globals.css. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-in fade-in-0 slide-in-from-bottom-1 duration-300">{children}</div>;
}
