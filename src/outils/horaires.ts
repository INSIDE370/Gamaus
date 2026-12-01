// Outils d'affichage et de calcul des horaires en heure de Paris.
import { openingHours, type DayHours } from "../donnees/horairesOuverture";

const weekdayIndex: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function parisNow(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Paris",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour = Number(read("hour")) % 24;
  const minute = Number(read("minute"));

  return {
    day: weekdayIndex[read("weekday")] ?? 0,
    minutes: hour * 60 + minute,
  };
}

function toMinutes(value: string) {
  const [hour, minute] = value.split(":").map(Number);
  return hour * 60 + minute;
}

export function midiFrance(jour: string) {
  return new Date(`${jour}T12:00:00+01:00`);
}

export function jourSemaineFrance(jour: string) {
  const date = midiFrance(jour);
  return Number.isNaN(date.getTime()) ? Number.NaN : date.getUTCDay();
}

export function formatHour(value: string) {
  const [hour, minute] = value.split(":");
  return `${hour}h${minute}`;
}

export function getOpeningStatus(date = new Date(), schedule: DayHours[] = openingHours) {
  // Le prochain créneau ouvert est recherché sur une semaine complète.
  const now = parisNow(date);
  const today = schedule.find((entry) => entry.day === now.day);

  if (today?.open && today.close) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (now.minutes >= open && now.minutes < close) {
      return {
        open: true,
        label: "Ouvert",
        detail: `Ferme à ${formatHour(today.close)}, heure de France`,
      };
    }
    if (now.minutes < open) {
      return {
        open: false,
        label: "Fermé",
        detail: `Ouvre à ${formatHour(today.open)}, heure de France`,
      };
    }
  }

  for (let step = 1; step <= 7; step += 1) {
    const nextDay = (now.day + step) % 7;
    const next = schedule.find((entry) => entry.day === nextDay && entry.open);
    if (next?.open) {
      const when = step === 1 ? "demain" : next.label.toLowerCase();
      return {
        open: false,
        label: "Fermé",
        detail: `Réouvre ${when} à ${formatHour(next.open)}, heure de France`,
      };
    }
  }

  return { open: false, label: "Fermé", detail: "Horaires à confirmer" };
}

export function scheduleLabel(entry: DayHours) {
  if (entry.closed || !entry.open || !entry.close) return "Fermé";
  return `${formatHour(entry.open)} – ${formatHour(entry.close)}`;
}

function heureCourte(valeur: string) {
  const [hour, minute] = valeur.split(":");
  if (!minute || minute === "00") return `${Number(hour)}h`;
  return `${hour}h${minute}`;
}

export function resumeHoraires(hours: DayHours[]) {
  const ordre = [1, 2, 3, 4, 5, 6, 0];
  const tries = ordre.map((day) => hours.find((item) => item.day === day)).filter((item): item is DayHours => Boolean(item));
  const ouverts = tries.filter((item) => item.open && item.close && item.closed !== true);
  if (ouverts.length === 0) return "Fermé";
  const plage = (item: DayHours) => `${heureCourte(item.open ?? "")}–${heureCourte(item.close ?? "")}`;
  const identiques = ouverts.every((item) => item.open === ouverts[0].open && item.close === ouverts[0].close);
  const dimancheFerme = tries.some((item) => item.day === 0 && (item.closed === true || !item.open));
  if (identiques && ouverts.length === 7) return `Tous les jours, ${plage(ouverts[0])}`;
  if (identiques && ouverts.length === 6 && ouverts.every((item) => item.day !== 0) && dimancheFerme) {
    return `Lundi au samedi, ${plage(ouverts[0])}`;
  }
  if (identiques) return `${ouverts.map((item) => item.label).join(", ")}, ${plage(ouverts[0])}`;
  return ouverts.map((item) => `${item.label} ${plage(item)}`).join(" · ");
}
