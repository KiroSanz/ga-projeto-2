"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getClientSession, signOutClient, type ClientSession,
} from "@/lib/auth/client-auth";
import {
  loadProjectsAsync, STATUS_STYLE, findLinkedProject, isPublicProject,
  type Project,
} from "@/lib/data";
import ClientProgress from "@/components/ClientProgress";
import { isAdminEmail } from "@/lib/auth/admin-auth";

// Dashboard do cliente logado — mostra SÓ o projeto dele + o botão do Drive.
// Não logado → /clientes/login. Logado mas sem cliente vinculado → aviso
// para falar com o escritório (o user_id ainda não foi ligado na tabela).
export default function ClienteMePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [clientSession, setClientSession] = useState<ClientSession | null>(null);
  const [project, setProject] = useState<Project | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    Promise.all([getClientSession(), loadProjectsAsync()]).then(([s, projects]) => {
      if (!alive) return;
      if (!s) {
        router.replace("/clientes/login?next=/clientes/me");
        return;
      }
      // Admin não tem projeto de cliente — manda direto para o painel
      // em vez de mostrar o aviso de "conta não vinculada".
      if (isAdminEmail(s.user.email)) {
        router.replace("/admin");
        return;
      }
      setClientSession(s);
      if (s.client) setProject(findLinkedProject(s.client, projects));
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [router]);

  async function handleLogout() {
    await signOutClient();
    router.replace("/clientes/login");
  }

  if (loading) {
    return <p className="max-w-4xl mx-auto px-4 py-12">Carregando sua área…</p>;
  }

  const client = clientSession?.client ?? null;
  const status = project?.status ?? "Concluído";

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#d56a40" }}>
            Área do Cliente
          </p>
          <h1 className="text-3xl md:text-4xl font-bold mt-2" style={{ fontFamily: "Poppins, sans-serif" }}>
            Olá{client ? `, ${client.name}` : ""} 👋
          </h1>
          {clientSession && (
            <p className="text-sm text-neutral-600 mt-1">Logado como {clientSession.user.email}</p>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="px-5 py-2 rounded-full border font-bold"
        >
          Sair
        </button>
      </div>

      {!client && (
        <div className="bg-amber-100 rounded-xl p-6 mt-8">
          <h2 className="font-bold">Sua conta ainda não foi vinculada a um projeto</h2>
          <p className="text-sm text-neutral-700 mt-1">
            Você entrou, mas o escritório ainda não ligou o seu login ao seu
            projeto. Fale com o escritório pelo WhatsApp (15) 99792-5520 e
            informe seu e-mail ({clientSession?.user.email}) — a gente resolve.
          </p>
        </div>
      )}

      {client && (
        <>
          <p className="text-neutral-600 mt-2">Projeto: <strong>{client.project}</strong></p>

          <ClientProgress client={client} />

          {project ? (
            <>
              <div className="flex flex-wrap gap-2 mt-4">
                <span
                  className="text-xs font-bold px-2 py-1 rounded text-white"
                  style={STATUS_STYLE[status]}
                >
                  {status}
                </span>
                <span className="text-xs font-bold px-2 py-1 rounded bg-neutral-200">
                  {project.category}
                </span>
                <span className="text-xs font-bold px-2 py-1 rounded bg-neutral-200">
                  {project.location} • {project.year}
                </span>
                {typeof project.areaM2 === "number" && (
                  <span className="text-xs font-bold px-2 py-1 rounded bg-neutral-200">
                    Área: {project.areaM2} m²
                  </span>
                )}
              </div>

              {project.cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={project.cover}
                  alt={project.title}
                  className="w-full h-72 md:h-96 object-cover rounded-xl mt-6"
                />
              )}
              <h2 className="text-2xl font-bold mt-6" style={{ fontFamily: "Poppins, sans-serif" }}>
                {project.title}
              </h2>
              <p className="text-neutral-700 mt-2 max-w-3xl">{project.description}</p>

              {project.gallery.length > 1 && (
                <>
                  <h3 className="font-bold mt-8" style={{ fontFamily: "Poppins, sans-serif" }}>Galeria do projeto</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
                    {project.gallery.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={src}
                        alt={`${project.title} — foto ${i + 1}`}
                        className="w-full h-40 object-cover rounded-xl"
                        loading="lazy"
                      />
                    ))}
                  </div>
                </>
              )}

              {isPublicProject(project) && (
                <p className="text-sm mt-6">
                  Ver a página pública do projeto:{" "}
                  <Link href={`/projetos/${project.slug}`} className="font-bold underline" style={{ color: "#d56a40" }}>
                    {project.title} →
                  </Link>
                </p>
              )}
            </>
          ) : (
            <p className="text-neutral-600 mt-6">
              Este cliente ainda não tem um projeto vinculado no site — mas a pasta dele no Drive já está disponível abaixo.
            </p>
          )}

          <section className="rounded-xl shadow p-6 mt-10 text-white" style={{ background: "#2b211c" }}>
            <h2 className="text-xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
              Sua pasta no Google Drive
            </h2>
            <p className="text-sm text-neutral-200 mt-2">
              Lá ficam os arquivos do seu projeto, sempre atualizados: plantas, DWG, PDFs e renders.
              Tudo que o escritório mexer no Drive já aparece para você — não precisa pedir uma nova versão.
            </p>
            <a
              href={client.driveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block mt-4 px-6 py-3 rounded-full font-bold text-white"
              style={{ background: "#d56a40" }}
            >
              Abrir minha pasta no Drive ↗
            </a>
            <p className="text-xs text-neutral-300 mt-3">
              O link abre em uma nova aba. Se a pasta pedir acesso, fale com o escritório pelo WhatsApp (15) 99792-5520.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
