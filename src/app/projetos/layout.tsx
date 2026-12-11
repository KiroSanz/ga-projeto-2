import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Projetos",
  description:
    "Portfólio da GA Arquitetura e Interiores: projetos residenciais, comerciais e de interiores em Sorocaba/SP.",
  openGraph: {
    title: "Projetos | Giovanna Albuquerque Arquitetura",
    description: "Portfólio: projetos residenciais, comerciais e de interiores em Sorocaba/SP.",
  },
};

export default function ProjetosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
