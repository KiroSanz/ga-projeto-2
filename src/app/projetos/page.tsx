"use client";

import { useEffect, useState } from "react";
import { loadProjectsAsync, seedProjects, isPublicProject, type Project } from "@/lib/data";
import { ProjectCard } from "@/components/ProjectCard";

const FILTERS = ["Todos", "Residencial", "Comercial", "Interiores"];

export default function ProjetosPage() {
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [filter, setFilter] = useState("Todos");
  useEffect(() => { let alive = true; loadProjectsAsync().then((list) => { if (alive) setProjects(list); }); return () => { alive = false; }; }, []);

  // Site público só mostra projeto marcado para aparecer no /admin.
  // O cliente continua vendo o dele na área dele.
  const publicProjects = projects.filter(isPublicProject);
  const shown = filter === "Todos" ? publicProjects : publicProjects.filter((p) => p.category === filter);

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>Nossos Projetos</h1>
      <p className="text-neutral-600 mt-2">
        Explore nossa coleção de trabalhos.
      </p>
      <div className="flex flex-wrap gap-2 mt-6">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-4 py-2 rounded-full font-semibold border"
            style={filter === f ? { background: "#d56a40", color: "#fff", borderColor: "#d56a40" } : {}}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {shown.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
      {shown.length === 0 && <p className="mt-8 text-neutral-600">Nenhum projeto nessa categoria ainda.</p>}
    </div>
  );
}
