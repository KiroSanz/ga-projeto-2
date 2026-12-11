import type { MetadataRoute } from "next";
import { seedProjects } from "@/lib/data";

// Sitemap — diz ao Google quais páginas existem (home, projetos, cada
// projeto). Gerado a partir dos projetos do seed; quando um projeto novo
// entra no Supabase, o ideal é gerar a partir do banco — por enquanto o
// seed cobre os 9 projetos reais.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://www.arquitetagioalbuquerque.com.br";
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/projetos`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...seedProjects.map((p) => ({
      url: `${base}/projetos/${p.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
