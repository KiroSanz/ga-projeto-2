import type { Metadata } from "next";
import { seedProjects, isPublicProject } from "@/lib/data";
import ProjetoDetalhe from "@/components/ProjetoDetalhe";

// Título/descrição próprios por projeto — é o que aparece no Google e
// quando alguém compartilha o projeto no WhatsApp.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = seedProjects.find((p) => p.slug === slug);
  // Projeto não marcado para aparecer não entra
  // no Google nem gera preview de compartilhamento.
  if (!project || !isPublicProject(project)) {
    return { title: "Projeto não encontrado", robots: { index: false, follow: false } };
  }
  const description = `${project.title} — ${project.category} em ${project.location}, ${project.year}. ${project.description.slice(0, 140)}`;
  return {
    title: project.title,
    description,
    openGraph: {
      title: `${project.title} | Giovanna Albuquerque Arquitetura`,
      description,
      images: project.cover ? [{ url: project.cover, alt: project.title }] : undefined,
    },
  };
}

export default function ProjetoPage() {
  return <ProjetoDetalhe />;
}
