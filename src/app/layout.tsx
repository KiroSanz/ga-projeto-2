import type { Metadata } from "next";
import { Suspense } from "react";
import { Poppins, Mulish } from "next/font/google";
import Link from "next/link";
import Script from "next/script";
import { SiteNav } from "@/components/SiteNav";
import { AuthRedirect } from "@/components/AuthRedirect";
import WhatsAppButton from "@/components/WhatsAppButton";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});
const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.arquitetagioalbuquerque.com.br"),
  title: {
    default: "Giovanna Albuquerque | Arquitetura e Interiores — Sorocaba/SP",
    template: "%s | Giovanna Albuquerque Arquitetura",
  },
  description:
    "GA Arquitetura e Interiores — projetos residenciais, comerciais e de interiores em Sorocaba/SP. Arquitetura, interiores, histórias e emoções. Peça seu orçamento.",
  keywords: ["arquitetura Sorocaba", "arquiteta Sorocaba", "interiores Sorocaba", "projeto residencial", "projeto comercial", "Giovanna Albuquerque"],
  authors: [{ name: "Giovanna Albuquerque" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: "Giovanna Albuquerque | Arquitetura e Interiores",
    title: "Giovanna Albuquerque | Arquitetura e Interiores — Sorocaba/SP",
    description:
      "Projetos residenciais, comerciais e de interiores em Sorocaba/SP. Transforme seu espaço com exclusividade.",
    images: [{ url: "/img/hero.jpg", width: 1200, height: 675, alt: "Projeto de arquitetura — GA Arquitetura e Interiores" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Giovanna Albuquerque | Arquitetura e Interiores",
    description: "Projetos residenciais, comerciais e de interiores em Sorocaba/SP.",
    images: ["/img/hero.jpg"],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`${poppins.variable} ${mulish.variable}`}>
      <body
        className="min-h-screen flex flex-col"
        style={{ fontFamily: "Mulish, sans-serif" }}
      >
        {/*
          Redirecionamento do link de redefinição de senha — TEM que rodar
          antes de qualquer outro JavaScript: o cliente do Supabase apaga
          o #hash da URL assim que detecta a sessão de recuperação, e aí
          nenhum componente React consegue mais ver o `type=recovery`.
          Por isso o script é beforeInteractive (roda antes do bundle).
          Cobre os 3 formatos de link do Supabase: token no #hash
          (implicit), ?code= (PKCE) e ?token_hash= (link gerado no painel).
        */}
        <Script id="recovery-redirect" strategy="beforeInteractive">
          {`(function(){var p=window.location.pathname;if(p==="/redefinir-senha")return;var h=window.location.hash||"",q=window.location.search||"";if(h.indexOf("type=recovery")!==-1||q.indexOf("type=recovery")!==-1||q.indexOf("token_hash=")!==-1||q.indexOf("code=")!==-1){window.location.replace("/redefinir-senha"+q+h);}})();`}
        </Script>
        <AuthRedirect />
        {/* Dados estruturados (schema.org) — ajudam o Google a entender que
            é um escritório de arquitetura em Sorocaba, com endereço,
            telefone/WhatsApp e redes sociais. Melhora a busca local. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ProfessionalService",
              name: "GA Arquitetura e Interiores — Giovanna Albuquerque",
              description:
                "Projetos residenciais, comerciais e de interiores em Sorocaba/SP.",
              url: "https://www.arquitetagioalbuquerque.com.br",
              logo: "https://www.arquitetagioalbuquerque.com.br/img/logo.png",
              image: "https://www.arquitetagioalbuquerque.com.br/img/hero.jpg",
              telephone: "+55 15 99792-5520",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Av. Dr. Américo Figueiredo, 3656, sala 02 — Júlio Mesquita Filho",
                addressLocality: "Sorocaba",
                addressRegion: "SP",
                postalCode: "18053-000",
                addressCountry: "BR",
              },
              areaServed: "Sorocaba e região",
              founder: { "@type": "Person", name: "Giovanna Albuquerque" },
              sameAs: [
                "https://www.instagram.com/arqgiovannalbuquerque/",
                "https://www.linkedin.com/in/giovanna-albuquerque-64406b226/",
              ],
            }),
          }}
        />
        <div
          className="text-center text-xs font-semibold py-1 text-white"
          style={{ background: "#8a3b22" }}
        >
          ⚠️ CÓPIA DE TESTE (Projeto 2) — o site oficial não foi alterado
        </div>
        <header
          className="sticky top-0 z-10 flex items-center justify-between px-4 md:px-10 py-3 shadow-sm"
          style={{ background: "#fffcf4" }}
        >
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo.png" alt="Giovanna Albuquerque Arquitetura" className="h-12 w-auto" />
          </Link>
          <SiteNav />
        </header>

        <main className="flex-1">{children}</main>

        {/* Rodapé — igual ao site original: linha terracota, logo, endereço
            centralizado em terracota e ícones Instagram / WhatsApp / LinkedIn. */}
        <footer className="px-4 md:px-10 pt-10 pb-6 text-sm" style={{ background: "#ece9e0" }}>
          <div className="max-w-6xl mx-auto">
            <div className="h-0.5 mb-10 mx-auto" style={{ background: "#d56a40", width: "90%" }} />
            <div className="flex flex-col md:flex-row gap-8 justify-around items-center text-center md:text-left">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/logo.png" alt="Giovanna Albuquerque Arquitetura" className="h-16 w-auto mx-auto md:mx-0" />
              </div>
              <div style={{ color: "#d56a40" }}>
                <h3 className="font-bold mb-2">ENDEREÇO</h3>
                <p>Av. Dr. Américo Figueiredo, Nº 3656, sala 02</p>
                <p>Júlio Mesquita Filho - CEP: 18053-000</p>
                <p>Sorocaba/SP</p>
              </div>
              <div className="flex gap-5 items-center" style={{ color: "#d56a40" }}>
                <a href="https://www.instagram.com/arqgiovannalbuquerque/" target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:opacity-70">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" /></svg>
                </a>
                <a href="https://api.whatsapp.com/send?phone=5515997925520" target="_blank" rel="noreferrer" aria-label="WhatsApp" className="hover:opacity-70">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.2-.8l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.5 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" /></svg>
                </a>
                <a href="https://www.linkedin.com/in/giovanna-albuquerque-64406b226/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:opacity-70">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.4 20.4h-3.5v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6h.1c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.2 2.3 4.2 5.4v6.3zM5.3 7.4a2 2 0 1 1 0-4.1 2 2 0 0 1 0 4.1zM7.1 20.4H3.6V9h3.5v11.4z" /></svg>
                </a>
              </div>
            </div>
            <p className="text-center mt-10 text-xs" style={{ color: "#d56a40" }}>
              © 2026 Giovanna Albuquerque Arquitetura | Interiores. Todos os direitos reservados. — Cópia de TESTE (Projeto 2).
            </p>
          </div>
        </footer>
        {/* Suspense: o botão usa usePathname (para sumir no /admin) e esta
            versão do Next exige a fronteira para pré-renderizar. */}
        <Suspense fallback={null}>
          <WhatsAppButton />
        </Suspense>
      </body>
    </html>
  );
}
