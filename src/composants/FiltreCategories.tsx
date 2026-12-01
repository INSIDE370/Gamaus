/** Filtre horizontal des catégories de la carte, défilable sur mobile. */
import { useCatalogue } from "../hooks/useCarte";

export function CategoryFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { categories } = useCatalogue();
  const items = [{ id: "tout", name: "Tout" }, ...categories.map((categorie) => ({ id: categorie.id, name: categorie.name }))];

  return (
    <div
      role="tablist"
      aria-label="Catégories de la carte"
      className="-mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-3 pb-0.5 touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] sm:-mx-4 sm:px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0 md:snap-none [&::-webkit-scrollbar]:hidden"
    >
      {items.map((category) => {
        const selected = value === category.id;
        return (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`chip shrink-0 snap-start whitespace-nowrap text-ink ${selected ? "is-active" : ""}`}
            onClick={() => onChange(category.id)}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
