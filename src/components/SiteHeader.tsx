"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SiteNav } from "@/components/SiteNav";

// Cabeçalho igual ao site original: fixo, transparente sobre a foto da
// home (logo grande, links creme) e, ao rolar, fundo creme #ECE9E0,
// sombra suave, logo menor e links escuros. Nas outras páginas ele já
// nasce no estado rolado, porque o conteúdo delas é claro.
export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHome = pathname === "/";
  const transparent = isHome && !scrolled;

  return (
    <header
      className={`top-0 z-50 flex items-center justify-between px-[5%] py-[15px] transition-all duration-500 ${
        isHome ? "fixed inset-x-0" : "sticky"
      } ${transparent ? "text-[#ece9e0]" : "text-[#333] shadow-[0_2px_10px_rgba(0,0,0,0.1)]"}`}
      style={{ background: transparent ? "transparent" : "#ece9e0" }}
    >
      <Link href="/" className="flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/logo.png"
          alt="Giovanna Albuquerque Arquitetura"
          className={`h-auto max-w-[55vw] transition-all duration-500 md:max-w-[80%] ${
            transparent ? "w-[300px]" : "w-[220px]"
          }`}
        />
      </Link>
      <SiteNav />
    </header>
  );
}
