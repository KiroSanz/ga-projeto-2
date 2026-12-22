"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { loadProjectsAsync, seedProjects, isPublicProject, type Project } from "@/lib/data";

function ProjetoConteudo() {
  const params = useParams<{ slug: string }>();
  const [project, setProject] = useState<Project | null>(
    () => seedProjects.find((p) => p.slug === params.slug) ?? null
  );
  const [loaded, setLoaded] = useState(true);

  useEffect(() => {
    let alive = true;
    loadProjectsAsync().then((list) => {
      if (!alive) return;
      setProject(list.find((p) => p.slug === params.slug) ?? null);
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [params.slug]);

  if (!loaded) return <p className="mx-auto max-w-[1200px] px-[5%] py-20">Carregando…</p>;
  // Projeto não marcado para aparecer não tem página pública:
  // para quem está de fora, é como se não existisse. O cliente vê o dele
  // na Área do Cliente.
  if (!project || !isPublicProject(project)) {
    return (
      <div className="mx-auto max-w-[1200px] px-[5%] py-20">
        <h1 className="text-3xl font-bold">Projeto não encontrado</h1>
        <Link href="/projetos" className="font-bold underline" style={{ color: "#d56a40" }}>
          ← Voltar para todos os projetos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-[5%] py-20">
      <Link href="/projetos" className="font-bold" style={{ color: "#d56a40" }}>← Todos os projetos</Link>
      <h1 className="mt-4 text-[2.5rem] font-bold leading-tight text-[#d56a40]">{project.title}</h1>
      <p className="text-neutral-600 mt-1">
        {project.category} • {project.location} • {project.year}
        {typeof project.areaM2 === "number" ? ` • Área: ${project.areaM2} m²` : ""}
        {project.clientName ? ` • Cliente: ${project.clientName}` : ""}
      </p>
      <p className="mt-3">
        <span
          className="text-xs font-bold uppercase tracking-wide text-white px-2 py-1 rounded"
          style={{ background: (project.status ?? "Concluído") === "Concluído" ? "#15803d" : (project.status ?? "") === "Em andamento" ? "#1d4ed8" : "#b45309" }}
        >
          {project.status ?? "Concluído"}
        </span>
      </p>
      <p className="mt-4 max-w-3xl">{project.description}</p>
      <div className="mt-12 grid gap-8 sm:grid-cols-2">
        {project.gallery.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={src} alt={`${project.title} — foto ${i + 1}`} className="w-full rounded-[8px] object-cover shadow-[0_4px_8px_rgba(0,0,0,0.1)]" loading="lazy" />
        ))}
      </div>
    </div>
  );
}

export default function ProjetoDetalhe() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1200px] px-[5%] py-20">Carregando…</p>}>
      <ProjetoConteudo />
    </Suspense>
  );
}
