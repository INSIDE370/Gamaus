/** Liste de questions-réponses dépliables, numérotées pour faciliter le repérage. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <ul className="overflow-hidden border-2 border-ink bg-paper">
      {items.map((item, index) => (
        <li key={item.q} className="border-b-2 border-ink last:border-b-0">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4 md:gap-4 md:px-5 md:py-5 [&::-webkit-details-marker]:hidden">
              <span className="w-8 shrink-0 font-sans text-sm font-extrabold tracking-wide text-fire">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="flex-1 font-sans text-[15px] leading-snug font-bold text-ink md:text-base">
                {item.q}
              </span>
              <span className="grid h-9 w-9 shrink-0 place-items-center border-2 border-ink bg-sun text-lg leading-none font-bold text-ink transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="border-t border-ink/15 bg-white px-4 py-4 text-sm leading-relaxed text-ink/80 md:px-5 md:pb-5 md:pl-[3.25rem]">
              {item.a}
            </p>
          </details>
        </li>
      ))}
    </ul>
  );
}
