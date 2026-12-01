/** Petite pastille visuelle utilisée pour signaler une information produit. */
export function Badge({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-safran px-2.5 py-1 text-[11px] font-bold tracking-[0.08em] text-charbon uppercase">
      {children}
    </span>
  );
}
