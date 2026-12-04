/** Logo de la marque, disponible en version compacte et sur fond clair ou sombre. */
type LogoProps = {
  compact?: boolean;
  tone?: "light" | "dark";
};

export function Logo({ compact = false, tone = "dark" }: LogoProps) {
  const color = tone === "light" ? "text-paper" : "text-ink";

  return (
    <span className={`inline-flex items-center gap-2.5 ${color}`}>
      <img
        src="/logo-gamaus.png"
        alt=""
        width={40}
        height={40}
        className="h-10 w-10 object-contain"
      />
      {compact ? (
        <span className="sr-only">GAMAUS</span>
      ) : (
        <span className="font-display text-[34px] leading-none tracking-[0.12em]">
          GAMAUS<span className="text-fire">.</span>
        </span>
      )}
    </span>
  );
}
