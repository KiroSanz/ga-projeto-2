import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/data";

// Card igual ao site original: só a foto (300px de altura, cantos de
// 8px e sombra suave). Ao passar o mouse, a foto fica preto-e-branco
// e surge a faixa escura com o título e o "Ver projeto →".
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="group relative overflow-hidden rounded-[8px] shadow-[0_4px_8px_rgba(0,0,0,0.1)]">
      <Link href={`/projetos/${project.slug}`} aria-label={`Ver projeto ${project.title}`}>
        {project.cover.startsWith("data:") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={project.cover}
            alt={project.title}
            className="h-[300px] w-full object-cover transition-[filter] duration-500 group-hover:grayscale"
            loading="lazy"
          />
        ) : (
          <Image
            src={project.cover}
            alt={project.title}
            width={800}
            height={600}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="h-[300px] w-full object-cover transition-[filter] duration-500 group-hover:grayscale"
            loading="lazy"
          />
        )}
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/70 text-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
          <span className="px-4 text-[1.25rem] font-bold text-[#ece9e0]">{project.title}</span>
          <span className="text-base text-[#ece9e0]">Ver projeto →</span>
        </span>
      </Link>
    </article>
  );
}
