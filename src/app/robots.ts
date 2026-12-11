import type { MetadataRoute } from "next";

// robots.txt — Google pode indexar o site público, mas NÃO a área do
// cliente nem o /admin (páginas privadas, sem valor de busca).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/clientes"] }],
    sitemap: "https://www.arquitetagioalbuquerque.com.br/sitemap.xml",
  };
}
