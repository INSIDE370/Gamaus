/** Présente le paiement par carte et les moyens acceptés. */
export function LogoVisa() {
  return (
    <svg viewBox="0 0 48 16" className="h-4 w-10" aria-hidden="true">
      <text x="0" y="13" fill="#1A1F71" fontFamily="Arial, sans-serif" fontSize="14" fontWeight="700" fontStyle="italic">
        VISA
      </text>
    </svg>
  );
}

export function LogoMastercard() {
  return (
    <svg viewBox="0 0 36 22" className="h-5 w-8" aria-hidden="true">
      <circle cx="13" cy="11" r="8" fill="#EB001B" />
      <circle cx="23" cy="11" r="8" fill="#F79E1B" />
      <path d="M18 5.2a8 8 0 0 1 0 11.6 8 8 0 0 1 0-11.6Z" fill="#FF5F00" />
    </svg>
  );
}

export function CardChoice() {
  return (
    <div className="border-2 border-ink bg-paper px-4 py-3 shadow-[4px_4px_0_#ff4a1c]" role="group" aria-label="Paiement par carte">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1">
          <LogoMastercard />
          <LogoVisa />
        </span>
        <span className="flex-1 text-sm font-semibold">Paiement par carte</span>
        <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-ink bg-fire text-paper" aria-hidden="true">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3.5 8.2 6.4 11 12.5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-sm text-ink/70">
        <li>Visa et Mastercard acceptées.</li>
        <li>Des frais de paiement en ligne (1,5 % + 0,25 €) s’ajoutent au total carte.</li>
        <li>Le numéro, la date et le cryptogramme se saisissent sur la page sécurisée Stripe.</li>
      </ul>
    </div>
  );
}
