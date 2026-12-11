"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  loadProjectsAsync, STATUS_STYLE,
  findLinkedProject, isPublicProject, type Client, type Project,
} from "@/lib/data";
import { getClientSession, canAccessClient, fetchClientById, type ClientSession } from "@/lib/auth/client-auth";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import ClientProgress from "@/components/ClientProgress";

// Vista dedicada de um cliente: /clientes/[id]
// PROTEGIDA — só abre para o dono daquele cliente (ou para o admin):
//   - não logado → /clientes/login?next=/clientes/[id]
//   - logado mas não é o dono → /clientes/me
// Mostra os dados do cliente, o projeto vinculado (capa, descrição, status,
// área, galeria) e o botão da pasta no Drive. Os arquivos pesados (DWG, PDF)
// vivem no Drive e são atualizados lá.
function ClienteDetalheConteudo() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState<Client | null>(null);
  const [project, setProject] = useState<Project | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    (async () => {
      const session: ClientSession | null = await getClientSession();
      if (!alive) return;
      if (!session) {
        router.replace(`/clientes/login?next=/clientes/${params.id}`);
        return;
      }
      // Admin pode ver qualquer cliente; cliente comum só o próprio.
      const isAdmin = isAuthorizedAdmin(session.session);
      if (!isAdmin) {
        const allowed = await canAccessClient(session.user, params.id);
        if (!alive) return;
        if (!allowed) {
          router.replace("/clientes/me");
          return;
        }
      }
      const [found, projects] = await Promise.all([
        fetchClientById(params.id),
        loadProjectsAsync(),
      ]);
      if (!alive) return;
      setClient(found);
      if (found) setProject(findLinkedProject(found, projects));
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [params.id, router]);

  if (loading) {
    return <p className="max-w-4xl mx-auto px-4 py-12">Carregando…</p>;
  }

  if (!client) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
          Cliente não encontrado
        </h1>
        <p className="text-neutral-600 mt-2">
          Confira o nome na lista ou fale com o escritório pelo WhatsApp (15) 99792-5520.
        </p>
        <Link href="/clientes/me" className="inline-block mt-4 font-bold underline" style={{ color: "#d56a40" }}>
          ← Voltar para a minha área
        </Link>
      </div>
    );
  }

  const status = project?.status ?? "Concluído";

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/clientes/me" className="font-bold" style={{ color: "#d56a40" }}>
        ← Minha área
      </Link>

      <h1 className="text-3xl md:text-4xl font-bold mt-4" style={{ fontFamily: "Poppins, sans-serif" }}>
        {client.name}
      </h1>
      <p className="text-neutral-600 mt-1">Projeto: <strong>{client.project}</strong></p>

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

      {/* Pasta no Drive */}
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
    </div>
  );
}

export default function ClienteDetalhe() {
  return (
    <Suspense fallback={<p className="max-w-4xl mx-auto px-4 py-12">Carregando…</p>}>
      <ClienteDetalheConteudo />
    </Suspense>
  );
}
