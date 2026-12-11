import type { Metadata } from "next";

// Página de redefinição de senha — privada, não aparece no Google.
export const metadata: Metadata = {
  title: "Redefinir senha",
  robots: { index: false, follow: false },
};

export default function RedefinirSenhaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
