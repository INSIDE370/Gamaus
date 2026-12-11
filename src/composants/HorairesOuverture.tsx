/** État d’ouverture actuel, avec détail facultatif des horaires de la semaine. */
import { openingHours, type DayHours } from "../donnees/horairesOuverture";
import { useOuverture } from "../hooks/useOuverture";
import { scheduleLabel } from "../outils/horaires";

export function OpeningHours({
  detailed = false,
  tone = "dark",
  hours = openingHours,
}: {
  detailed?: boolean;
  tone?: "dark" | "light";
  hours?: DayHours[];
}) {
  const status = useOuverture(hours);
  const pill = tone === "light" ? "bg-sable text-charbon" : "bg-white/10";
  const line = tone === "light" ? "border-charbon/10" : "border-white/10";

  return (
    <div>
      <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${pill}`}>
        <span className={`h-2.5 w-2.5 rounded-full ${status?.open ? "bg-emerald-400" : "bg-red-500"}`} aria-hidden="true" />
        <span>{status ? (status.open ? "Ouvert" : "Fermé") : "Horaires"}</span>
        {status ? <span className="font-normal opacity-80">{status.detail}</span> : null}
      </p>
      {detailed ? (
        <ul className="mt-4 space-y-1 text-sm">
          {hours.map((entry) => (
            <li key={entry.day} className={`flex justify-between gap-6 border-b py-2 ${line}`}>
              <span>{entry.label}</span>
              <span>{scheduleLabel(entry)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
