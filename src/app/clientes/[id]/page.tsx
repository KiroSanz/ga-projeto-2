"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  loadClientsAsync, loadProjectsAsync, seedClients, seedProjects, STATUS_STYLE,
  findLinkedProject, type Client, type Project,
} from "@/lib/data";

// Vista dedicada de um cliente: /clientes/[id]
// Mostra os dados do cliente, o projeto vinculado (capa, descrição, status,
// área, galeria) e o botão da pasta no Drive, com a explicação de que os
// arquivos pesados (DWG, PDF) vivem no Drive e são atualizados lá.
//
// SENHA DO CLIENTE (SÓ PARA TESTE — NÃO É SEGURANÇA DE VERDADE):
// Mesma regra da lista de /clientes: se o cliente tem senha, esta página
// pede a senha antes de mostrar o projeto e o botão do Drive. A checagem é
// só no navegador (client-side) e a senha fica em texto claro nos dados.
// Em produção, troque por autenticação de verdade (Supabase Auth).
function ClienteDetalheConteudo() {
  const params = useParams<{ id: string }>();
  const [client, setClient] = useState<Client | null>(
    () => seedClients.find((c) => c.id === params.id) ?? null
  );
  const [project, setProject] = useState<Project | undefined>(undefined);
  const [attempt, setAttempt] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    Promise.all([loadClientsAsync(), loadProjectsAsync()]).then(([clients, projects]) => {
      if (!alive) return;
      const found = clients.find((c) => c.id === params.id) ?? null;
      setClient(found);
      if (found) {
        setProject(findLinkedProject(found, projects));
        setUnlocked(!found.password);
      }
    });
    return () => { alive = false; };
  }, [params.id]);

  if (!client) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
          Cliente não encontrado
        </h1>
        <p className="text-neutral-600 mt-2">
          Confira o nome na lista ou fale com o escritório pelo WhatsApp (15) 99792-5520.
        </p>
        <Link href="/clientes" className="inline-block mt-4 font-bold underline" style={{ color: "#d56a40" }}>
          ← Voltar para a Área do Cliente
        </Link>
      </div>
    );
  }

  const status = project?.status ?? "Concluído";

  // Cliente com senha e ainda bloqueado: só mostra o campo de senha.
  // O projeto e o link do Drive ficam escondidos até o desbloqueio.
  if (!unlocked) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Link href="/clientes" className="font-bold" style={{ color: "#d56a40" }}>
          ← Área do Cliente
        </Link>
        <h1 className="text-3xl font-bold mt-4" style={{ fontFamily: "Poppins, sans-serif" }}>
          {client.name}
        </h1>
        <p className="text-neutral-600 mt-1">Projeto: {client.project}</p>
        <div className="bg-white rounded-xl shadow p-6 mt-6">
          <h2 className="font-bold">🔒 Esta área é protegida por senha</h2>
          <p className="text-sm text-neutral-600 mt-1">
            Digite a senha que o escritório passou para você para ver o seu projeto e abrir a sua pasta no Drive.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 mt-4">
            <input
              type="password"
              value={attempt}
              onChange={(e) => setAttempt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  if (attempt === (client.password ?? "")) { setUnlocked(true); setError(""); }
                  else setError("Senha incorreta. Tente de novo.");
                }
              }}
              placeholder="Digite a senha do cliente"
              className="flex-1 px-3 py-2 rounded-lg border bg-white"
            />
            <button
              onClick={() => {
                if (attempt === (client.password ?? "")) { setUnlocked(true); setError(""); }
                else setError("Senha incorreta. Tente de novo.");
              }}
              className="px-5 py-2 rounded-full font-bold text-white"
              style={{ background: "#d56a40" }}
            >
              Entrar
            </button>
          </div>
          {error && <p className="text-sm text-red-700 font-semibold mt-2">{error}</p>}
          <p className="text-xs text-neutral-500 mt-3">
            Senha de teste — peça a senha ao escritório. (Teste: esta checagem é só no navegador e não protege de verdade.)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/clientes" className="font-bold" style={{ color: "#d56a40" }}>
        ← Área do Cliente
      </Link>

      <h1 className="text-3xl md:text-4xl font-bold mt-4" style={{ fontFamily: "Poppins, sans-serif" }}>
        {client.name}
      </h1>
      <p className="text-neutral-600 mt-1">Projeto: <strong>{client.project}</strong></p>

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

          <p className="text-sm mt-6">
            Ver a página pública do projeto:{" "}
            <Link href={`/projetos/${project.slug}`} className="font-bold underline" style={{ color: "#d56a40" }}>
              {project.title} →
            </Link>
          </p>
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
