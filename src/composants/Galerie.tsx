/** Galerie de plats et d’ambiances avec légendes superposées. */
import { gallery } from "../donnees/galerie";
import { dishImage } from "../donnees/visuels";

export function Gallery() {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {gallery.map((item, index) => (
        <li key={item.id} className={`reveal overflow-hidden rounded-[1.4rem] ${index === 0 ? "col-span-2 md:col-span-2" : ""}`}>
          <figure className="relative h-full min-h-52">
            <img src={item.image ?? dishImage(item)} alt={item.caption} loading="lazy" decoding="async" className="h-full min-h-52 w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-charbon/80 to-transparent p-4 text-ivoire">
              <p className="font-display text-2xl font-bold">{item.title}</p>
              <p className="text-sm text-ivoire/80">{item.caption}</p>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}
