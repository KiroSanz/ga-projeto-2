"use client";

import { useState } from "react";
import Link from "next/link";

// Menu igual ao site original (Home, Portfólio, Sobre, Contato),
// mantendo o link novo da Área do Cliente. No celular vira o painel
// lateral de vidro do original: desliza da direita, fundo translúcido
// com blur e links em terracota maiúsculos.
const LINKS = [
  { href: "/", label: "Home" },
  { href: "/#portfolio", label: "Portfólio" },
  { href: "/#sobre", label: "Sobre" },
  { href: "/clientes", label: "Área do Cliente" },
  { href: "/#formulario", label: "Contato" },
];

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav className="hidden md:flex gap-[30px] text-base font-medium tracking-[1px]">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-[#d56a40] transition-colors">
            {l.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        className="md:hidden relative z-[60] text-[1.8rem] leading-none px-2 py-1"
        aria-label={open ? "Fechar menu" : "Abrir menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "✕" : "☰"}
      </button>
      <nav
        aria-hidden={!open}
        className={`md:hidden fixed top-0 right-0 z-[55] flex h-screen w-[280px] flex-col px-[30px] pb-[30px] pt-[100px] shadow-[-4px_0_20px_rgba(0,0,0,0.15)] backdrop-blur-[12px] transition-transform duration-[400ms] ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          background: "rgba(236,233,224,0.116)",
          borderLeft: "1px solid rgba(213,106,64,0.2)",
          visibility: open ? "visible" : "hidden",
        }}
      >
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            tabIndex={open ? 0 : -1}
            className="py-[10px] text-[1.2rem] font-semibold uppercase text-[#d56a40]"
            style={{ borderBottom: "1px solid rgba(213,106,64,0.1)" }}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
