/** Repère visuel des principales étapes du parcours de commande. */
import { Link } from "react-router-dom";

const steps = [
  { href: "/#plats", label: "Découvrir", detail: "Les plats" },
  { href: "/panier", label: "Mode", detail: "Livraison ou retrait" },
  { href: "/carte", label: "Carte", detail: "Tes plats" },
  { href: "/commander", label: "Payer", detail: "Créneau et règlement" },
];

export function Journey() {
  return (
    <nav aria-label="Parcours de commande" className="border-b border-charbon/10 bg-ivoire">
      <ol className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.href} className="border-charbon/10 border-t md:border-t-0 md:border-l first:border-l-0">
            <Link to={step.href} className="flex min-h-20 items-center gap-3 px-4 py-4 hover:bg-white">
              <span className="font-display text-sm font-extrabold text-terre">{String(index + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-sm font-bold">{step.label}</span>
                <span className="block text-xs text-charbon/60">{step.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
