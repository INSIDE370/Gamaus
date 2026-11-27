/** Champ caché anti-bots. S’il est rempli, le formulaire est rejeté. */
export function ChampHoneypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0">
      <label>
        Site web
        <input
          tabIndex={-1}
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </div>
  );
}

export function estSpamHoneypot(valeur: string) {
  return valeur.trim().length > 0;
}
