import type { Metadata } from "next";

// Área do cliente e admin são privadas — não aparecem no Google.
export const metadata: Metadata = {
  title: "Área do Cliente",
  robots: { index: false, follow: false },
};

export default function ClientesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
