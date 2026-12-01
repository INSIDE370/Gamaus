/** Illustration vectorielle de plat, déclinée selon plusieurs univers culinaires. */
import type { Visual } from "../modeles";

const scenes: Record<Visual, { bg: string; plate: string; food: string; accent: string }> = {
  grill: { bg: "#241c17", plate: "#3a2d24", food: "#c46a32", accent: "#e7a83b" },
  yassa: { bg: "#3c2b18", plate: "#f3e2c4", food: "#e7a83b", accent: "#24513d" },
  thieb: { bg: "#6a2d22", plate: "#f6efe4", food: "#b13322", accent: "#e7a83b" },
  mafe: { bg: "#4e341f", plate: "#f0d7ae", food: "#c47a32", accent: "#24513d" },
  plantain: { bg: "#c47a2c", plate: "#f6e7c8", food: "#e7a83b", accent: "#171513" },
  pastel: { bg: "#efe0c8", plate: "#f7f1e6", food: "#e7c48a", accent: "#b9532f" },
  wings: { bg: "#171513", plate: "#2c241e", food: "#b9532f", accent: "#e7a83b" },
  fries: { bg: "#2a2118", plate: "#f4e7d2", food: "#e7a83b", accent: "#b9532f" },
  rice: { bg: "#7a341f", plate: "#f8f1e6", food: "#d4532f", accent: "#24513d" },
  bucket: { bg: "#1c1916", plate: "#3a3128", food: "#d06a34", accent: "#e7a83b" },
  drink: { bg: "#17352a", plate: "#f5efe5", food: "#8c2f3a", accent: "#e7a83b" },
};

type FoodArtProps = {
  variant: Visual;
  className?: string;
};

export function FoodArt({ variant, className = "" }: FoodArtProps) {
  const scene = scenes[variant];

  return (
    <svg viewBox="0 0 400 320" className={className} aria-hidden="true">
      <rect width="400" height="320" fill={scene.bg} />
      <circle cx="318" cy="46" r="28" fill={scene.accent} opacity="0.9" />
      <circle cx="200" cy="176" r="126" fill={scene.plate} />
      <circle cx="200" cy="176" r="108" fill="#f7f1e8" opacity="0.16" />
      {variant === "grill" || variant === "wings" || variant === "bucket" ? (
        <>
          <ellipse cx="168" cy="168" rx="46" ry="28" fill={scene.food} transform="rotate(-18 168 168)" />
          <ellipse cx="214" cy="186" rx="42" ry="24" fill="#8c3d20" transform="rotate(12 214 186)" />
          <ellipse cx="236" cy="150" rx="28" ry="16" fill={scene.accent} transform="rotate(-8 236 150)" />
          <circle cx="150" cy="214" r="7" fill={scene.accent} />
          <circle cx="168" cy="226" r="4" fill="#24513d" />
        </>
      ) : null}
      {variant === "yassa" || variant === "rice" || variant === "thieb" ? (
        <>
          <ellipse cx="200" cy="184" rx="78" ry="46" fill={scene.food} />
          <ellipse cx="176" cy="168" rx="34" ry="16" fill="#f5efe5" opacity="0.85" />
          <ellipse cx="228" cy="176" rx="22" ry="12" fill={scene.accent} />
          <circle cx="154" cy="198" r="8" fill="#24513d" />
          <circle cx="248" cy="150" r="6" fill="#171513" opacity="0.55" />
        </>
      ) : null}
      {variant === "mafe" ? (
        <>
          <ellipse cx="200" cy="182" rx="74" ry="42" fill={scene.food} />
          <ellipse cx="200" cy="176" rx="48" ry="24" fill="#f3e2c4" opacity="0.55" />
          <circle cx="236" cy="160" r="16" fill="#8c3d20" />
          <circle cx="164" cy="196" r="6" fill="#24513d" />
        </>
      ) : null}
      {variant === "plantain" ? (
        <>
          <rect x="132" y="150" width="54" height="18" rx="9" fill="#171513" transform="rotate(-16 159 159)" />
          <rect x="168" y="168" width="62" height="18" rx="9" fill={scene.accent} transform="rotate(8 199 177)" />
          <rect x="150" y="192" width="70" height="16" rx="8" fill="#8c3d20" transform="rotate(-6 185 200)" />
          <circle cx="250" cy="150" r="8" fill="#24513d" />
        </>
      ) : null}
      {variant === "pastel" ? (
        <>
          <ellipse cx="156" cy="176" rx="28" ry="40" fill={scene.food} transform="rotate(-20 156 176)" />
          <ellipse cx="206" cy="168" rx="28" ry="40" fill="#f3d7a2" transform="rotate(8 206 168)" />
          <ellipse cx="246" cy="188" rx="26" ry="36" fill={scene.accent} transform="rotate(18 246 188)" />
          <circle cx="132" cy="214" r="6" fill={scene.accent} />
        </>
      ) : null}
      {variant === "fries" ? (
        <>
          <rect x="158" y="132" width="16" height="78" rx="6" fill={scene.food} transform="rotate(-8 166 171)" />
          <rect x="182" y="126" width="16" height="86" rx="6" fill="#f0c14d" />
          <rect x="206" y="134" width="16" height="74" rx="6" fill={scene.accent} transform="rotate(7 214 171)" />
          <rect x="228" y="142" width="14" height="62" rx="6" fill="#c48a22" transform="rotate(12 235 173)" />
        </>
      ) : null}
      <circle cx="86" cy="78" r="3" fill={scene.accent} />
      <circle cx="104" cy="96" r="2" fill="#f5efe5" opacity="0.7" />
      <circle cx="70" cy="108" r="2" fill={scene.accent} />
    </svg>
  );
}
