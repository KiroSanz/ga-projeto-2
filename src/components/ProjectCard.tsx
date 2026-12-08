import Link from "next/link";
import type { Project } from "@/lib/data";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="rounded-xl overflow-hidden shadow-md bg-white">
      <Link href={`/projetos/${project.slug}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={project.cover} alt={project.title} className="w-full h-56 object-cover" loading="lazy" />
      </Link>
      <div className="p-4">
        <span
          className="text-xs font-bold uppercase tracking-wide text-white px-2 py-1 rounded"
          style={{ background: "#d56a40" }}
        >
          {project.category}
        </span>
        <h3 className="text-lg font-bold mt-2" style={{ fontFamily: "Poppins, sans-serif" }}>
          {project.title}
        </h3>
        <p className="text-sm text-neutral-600">
          {project.location} — {project.year}
        </p>
        <Link href={`/projetos/${project.slug}`} className="inline-block mt-3 font-semibold" style={{ color: "#d56a40" }}>
          Ver projeto →
        </Link>
      </div>
    </article>
  );
}
