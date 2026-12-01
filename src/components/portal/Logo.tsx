/** Logo slots. Drop logo-dark.png and logo-light.png into /public. */
export function Logo({ variant = "dark", className = "h-8" }: { variant?: "dark" | "light"; className?: string }) {
  return <img src={variant === "dark" ? "/logo-dark.png" : "/logo-light.png"} alt="Yavrio" className={className} />;
}
