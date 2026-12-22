"use client";

import { useEffect, useState } from "react";
import { loadProjectsAsync, seedProjects, isPublicProject, type Project } from "@/lib/data";
import { ProjectCard } from "@/components/ProjectCard";

const FILTERS = ["Todos", "Residencial", "Comercial", "Interiores"];

// Página de projetos no mesmo estilo do Portfólio original: fundo
// creme, título terracota centrado e grade de fotos com hover.
// Os filtros por categoria são função nova e continuam aqui.
export default function ProjetosPage() {
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [filter, setFilter] = useState("Todos");
  useEffect(() => { let alive = true; loadProjectsAsync().then((list) => { if (alive) setProjects(list); }); return () => { alive = false; }; }, []);

  // Site público só mostra projeto marcado para aparecer no /admin.
  // O cliente continua vendo o dele na área dele.
  const publicProjects = projects.filter(isPublicProject);
  const shown = filter === "Todos" ? publicProjects : publicProjects.filter((p) => p.category === filter);

  return (
    <div className="px-[5%] py-20 text-center">
      <h1 className="text-[2.5rem] font-bold leading-tight text-[#d56a40]">Portfólio</h1>
      <p className="mt-2 text-[1.1rem]">
        Nesta sessão você poderá ver os meus trabalhos e saber mais sobre eles!
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="rounded-[5px] border px-4 py-2 font-semibold transition-colors duration-[400ms]"
            style={
              filter === f
                ? { background: "#d56a40", color: "#ece9e0", borderColor: "#d56a40" }
                : { background: "transparent", color: "#d56a40", borderColor: "#d56a40" }
            }
          >
            {f}
          </button>
        ))}
      </div>
      <div className="mx-auto mt-12 grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8 text-left">
        {shown.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
      {shown.length === 0 && <p className="mt-8">Nenhum projeto nessa categoria ainda.</p>}
    </div>
  );
}
