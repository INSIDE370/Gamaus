/** Carte complète organisée en sections par catégorie de plats. */
import { useCatalogue } from "../hooks/useCarte";
import type { Product } from "../modeles";
import { ProductCard } from "./CartePlat";

export function MenuSheet({ products }: { products: Product[] }) {
  const { categories } = useCatalogue();
  const sections = categories
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: products.filter((product) => product.category === category.id),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <div className="space-y-8 sm:space-y-12 md:space-y-16">
      {sections.map((section, sectionIndex) => (
        <section key={section.id} id={section.id} className="scroll-mt-28 sm:scroll-mt-40 md:scroll-mt-56">
          <header
            className="menu-rise flex items-end justify-between gap-3 border-b border-charbon/10 pb-2.5 sm:gap-4 sm:pb-3"
            style={{ animationDelay: `${sectionIndex * 80}ms` }}
          >
            <h2 className="font-display text-2xl font-bold tracking-[0.08em] sm:text-3xl md:text-4xl">{section.name}</h2>
            <p className="shrink-0 pb-1 text-[10px] font-bold tracking-[0.14em] text-terre uppercase sm:text-xs sm:tracking-[0.16em]">
              {section.items.length} plat{section.items.length > 1 ? "s" : ""}
            </p>
          </header>
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {section.items.map((product, itemIndex) => (
              <li
                key={product.id}
                className="menu-rise"
                style={{ animationDelay: `${sectionIndex * 80 + Math.min(itemIndex, 7) * 45}ms` }}
              >
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
