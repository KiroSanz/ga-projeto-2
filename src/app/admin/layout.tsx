import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

// O site público usa a serifada do site original; o painel admin
// mantém fonte sem serifa, mais legível para trabalhar.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>{children}</div>;
}
