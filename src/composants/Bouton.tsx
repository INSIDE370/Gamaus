/** Bouton partagé qui choisit automatiquement entre action, lien interne et lien externe. */
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";

const variants = {
  primary: "btn",
  terracotta: "btn",
  fire: "btn",
  ghost: "btn ghost",
  safran: "btn sun",
  sun: "btn sun",
  vert: "btn leaf",
  leaf: "btn leaf",
};

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  variant?: keyof typeof variants;
  href?: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  size?: "sm" | "md";
};

export function Button({
  variant = "primary",
  href,
  className = "",
  children,
  onClick,
  size = "md",
  ...props
}: ButtonProps) {
  const classes = `${variants[variant]}${size === "sm" ? " sm" : ""} ${className}`.trim();

  if (!href) {
    return (
      <button className={classes} onClick={onClick} {...props}>
        {children}
      </button>
    );
  }

  const external = href.startsWith("http") || href.startsWith("tel:") || href.startsWith("mailto:");
  if (external) {
    const blank = href.startsWith("http");
    return (
      <a
        href={href}
        className={classes}
        onClick={onClick}
        {...(blank ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link to={href} className={classes} onClick={onClick}>
      {children}
    </Link>
  );
}
