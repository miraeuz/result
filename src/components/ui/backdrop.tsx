import { useReducedMotion } from "framer-motion";

export function Backdrop() {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className={`absolute -left-[12%] -top-[22%] h-[62vmax] w-[62vmax] rounded-full bg-primary/[0.16] blur-[6.875rem] dark:bg-primary/[0.2] ${reduce ? "" : "animate-float-slow"}`} />
      <div className={`absolute -bottom-[28%] -right-[10%] h-[56vmax] w-[56vmax] rounded-full bg-accent/[0.14] blur-[7.5rem] dark:bg-accent/[0.14] ${reduce ? "" : "animate-float-slow"}`} style={{ animationDelay: "-9s" }} />
      <div
        className="absolute inset-0 opacity-[0.5] dark:opacity-[0.35]"
        style={{
          backgroundImage: "linear-gradient(hsl(var(--border)/0.55) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)/0.55) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, black, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 55% at 50% 30%, black, transparent 75%)",
        }}
      />
      <div className="noise absolute inset-0 opacity-[0.035] mix-blend-overlay" />
    </div>
  );
}
