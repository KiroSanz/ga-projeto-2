"use client";

import { useState } from "react";
import Link from "next/link";

// Menu do site — no celular (Android/iPhone) vira um botão ☰ que abre
// os links embaixo do cabeçalho; no PC/tablet os links ficam na linha,
// como antes. Sem isso, os 4 links + logo ficavam apertados em telas de 360 px.
const LINKS = [
  { href: "/", label: "Home" },
  { href: "/projetos", label: "Projetos" },
  { href: "/clientes", label: "Área do Cliente" },
  { href: "/#formulario", label: "Contato" },
];

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav className="hidden md:flex gap-8 text-base font-semibold">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href}>{l.label}</Link>
        ))}
      </nav>
      <button
        type="button"
        className="md:hidden text-2xl font-bold px-2 py-1"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "✕" : "☰"}
      </button>
      {open && (
        <nav className="md:hidden absolute top-full left-0 right-0 flex flex-col gap-1 px-4 py-3 shadow-md font-semibold" style={{ background: "#fffcf4" }}>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="py-2 border-b border-neutral-200 last:border-0" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
