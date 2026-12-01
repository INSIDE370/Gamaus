/** Séparateur décoratif inspiré de formes géométriques africaines. */
export function AfricanMotif() {
  return (
    <div className="flex items-center gap-4 px-4 md:px-8" aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-terre/30 to-terre/50" />
      <span className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 rotate-45 bg-terre" />
        <span className="h-2.5 w-2.5 bg-safran" />
        <span className="h-0 w-0 border-x-[7px] border-b-[11px] border-x-transparent border-b-terracotta" />
        <span className="h-2.5 w-2.5 rounded-full border-2 border-terre" />
        <span className="h-2.5 w-2.5 rotate-45 bg-safran" />
        <span className="h-2.5 w-2.5 bg-terre" />
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-terracotta/30 to-terracotta/50" />
    </div>
  );
}
