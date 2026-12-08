"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  loadClientsAsync, loadProjectsAsync, seedClients, seedProjects, STATUS_STYLE,
  findLinkedProject, type Client, type Project,
} from "@/lib/data";

// Área do Cliente — cada cliente tem um link para a PASTA dele no Google Drive.
// O link aponta para a pasta, não para um arquivo copiado: tudo que o escritório
// mexer no Drive (DWG, PDF, renders…) já aparece atualizado para o cliente,
// sem precisar tocar no site. O link abre em nova aba.
//
// SENHA DO CLIENTE (SÓ PARA TESTE — NÃO É SEGURANÇA DE VERDADE):
// Se um cliente tem senha cadastrada no /admin, esta página pede a senha
// antes de mostrar o botão do Drive e a vista detalhada do projeto. A checagem
// é feita só no navegador (client-side), comparando com a senha guardada em
// texto claro no localStorage/JSON — qualquer pessoa que inspecionar o
// código/dados vê a senha e o link do Drive. Isso serve só para demonstrar o
// fluxo e para desencorajar acesso casual. Em produção, troque por
// autenticação de verdade (Supabase Auth) e nunca guarde senha em texto claro.
// Cliente de exemplo com senha: Ótica Conexão dos Óculos — senha de teste: teste123.
export default function ClientesPage() {
  const [clients, setClients] = useState<Client[]>(seedClients);
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [query, setQuery] = useState("");
  const [unlocked, setUnlocked] = useState<Record<string, boolean>>({});
  const [attempts, setAttempts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    Promise.all([loadClientsAsync(), loadProjectsAsync()]).then(([c, p]) => {
      if (!alive) return;
      setClients(c);
      setProjects(p);
    });
    return () => { alive = false; };
  }, []);

  const q = query.trim().toLowerCase();
  const shown = clients.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.project.toLowerCase().includes(q)
  );

  function tryUnlock(c: Client) {
    if ((attempts[c.id] ?? "") === (c.password ?? "")) {
      setUnlocked((prev) => ({ ...prev, [c.id]: true }));
      setErrors((prev) => ({ ...prev, [c.id]: "" }));
    } else {
      setErrors((prev) => ({ ...prev, [c.id]: "Senha incorreta. Tente de novo." }));
    }
  }

  return (
    <div>
      {/* Cabeçalho da área do cliente */}
      <section className="px-4 py-12 md:py-16 text-white" style={{ background: "#2b211c" }}>
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#e8a07e" }}>
            GA Arquitetura e Interiores
          </p>
          <h1 className="text-3xl md:text-5xl font-bold mt-3" style={{ fontFamily: "Poppins, sans-serif" }}>
            Área do Cliente
          </h1>
          <p className="mt-4 text-neutral-200 max-w-2xl mx-auto">
            Aqui você acompanha o seu projeto e acessa a sua pasta no Google Drive,
            onde ficam os arquivos sempre atualizados: plantas, DWG, PDFs e renders.
          </p>
        </div>
      </section>

      {/* Como funciona — 3 passos */}
      <section className="max-w-5xl mx-auto px-4 -mt-6">
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { n: "1", title: "Encontre seu nome", text: "Busque pelo seu nome ou pelo nome do projeto no campo abaixo." },
            { n: "2", title: "Abra sua pasta", text: "Clique em “Abrir minha pasta no Drive”. O link abre em uma nova aba." },
            { n: "3", title: "Arquivos sempre atualizados", text: "Tudo que o escritório mexer no Drive — DWG, PDF, renders — já aparece para você, sem precisar avisar." },
          ].map((s) => (
            <div key={s.n} className="bg-white rounded-xl shadow p-5">
              <span
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-white font-bold"
                style={{ background: "#d56a40" }}
              >
                {s.n}
              </span>
              <h2 className="font-bold mt-3" style={{ fontFamily: "Poppins, sans-serif" }}>{s.title}</h2>
              <p className="text-sm text-neutral-600 mt-1">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Busca */}
      <section className="max-w-4xl mx-auto px-4 pt-10">
        <label htmlFor="busca-cliente" className="font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
          Buscar meu projeto
        </label>
        <input
          id="busca-cliente"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Digite seu nome ou o nome do projeto…"
          className="w-full mt-2 px-4 py-3 rounded-lg border bg-white"
        />
        <p className="text-sm text-neutral-600 mt-2">
          {shown.length} de {clients.length} cliente(s) — {clients.length} cadastrado(s) no momento.
        </p>
      </section>

      {/* Cartões dos clientes */}
      <section className="max-w-4xl mx-auto px-4 py-6">
        <div className="grid gap-5">
          {shown.map((c) => {
            const project = findLinkedProject(c, projects);
            const needsPassword = Boolean(c.password);
            const isUnlocked = !needsPassword || unlocked[c.id];
            const status = project?.status ?? "Concluído";
            return (
              <article key={c.id} className="bg-white rounded-xl shadow overflow-hidden">
                <div className="flex flex-col sm:flex-row">
                  {project?.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={project.cover}
                      alt={project.title}
                      className="w-full sm:w-56 h-44 sm:h-auto object-cover shrink-0"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className="w-full sm:w-56 h-44 sm:h-auto shrink-0 flex items-center justify-center text-white font-bold text-center px-4"
                      style={{ background: "#d56a40" }}
                    >
                      {c.project}
                    </div>
                  )}
                  <div className="p-5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
                        {c.name}
                      </h2>
                      {needsPassword && (
                        <span className="text-xs font-bold px-2 py-1 rounded bg-neutral-200">🔒 Com senha</span>
                      )}
                      {project && (
                        <span
                          className="text-xs font-bold px-2 py-1 rounded text-white"
                          style={STATUS_STYLE[status]}
                        >
                          {status}
                        </span>
                      )}
                    </div>
                    <p className="text-neutral-600 text-sm mt-1">
                      Projeto: <strong>{c.project}</strong>
                      {project ? ` • ${project.category} • ${project.location} • ${project.year}` : ""}
                      {typeof project?.areaM2 === "number" ? ` • Área: ${project.areaM2} m²` : ""}
                    </p>
                    {project?.description && (
                      <p className="text-sm text-neutral-600 mt-2 line-clamp-2">{project.description}</p>
                    )}
                    {!project && (
                      <p className="text-sm text-neutral-500 mt-2">
                        Projeto ainda sem página no site — sua pasta no Drive já está disponível abaixo.
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3 mt-4">
                      <Link
                        href={`/clientes/${c.id}`}
                        className="px-5 py-2 rounded-full border font-bold"
                      >
                        Ver meu projeto →
                      </Link>
                      {isUnlocked ? (
                        <a
                          href={c.driveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-5 py-2 rounded-full font-bold text-white text-center"
                          style={{ background: "#d56a40" }}
                        >
                          Abrir minha pasta no Drive ↗
                        </a>
                      ) : (
                        <div className="flex flex-col gap-2 w-full sm:w-auto">
                          <div className="flex gap-2">
                            <input
                              type="password"
                              value={attempts[c.id] ?? ""}
                              onChange={(e) => setAttempts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                              onKeyDown={(e) => { if (e.key === "Enter") tryUnlock(c); }}
                              placeholder="Digite a senha do cliente"
                              className="px-3 py-2 rounded-lg border bg-white"
                            />
                            <button
                              onClick={() => tryUnlock(c)}
                              className="px-5 py-2 rounded-full font-bold text-white"
                              style={{ background: "#d56a40" }}
                            >
                              Entrar
                            </button>
                          </div>
                          {errors[c.id] ? <p className="text-sm text-red-700 font-semibold">{errors[c.id]}</p> : null}
                          <p className="text-xs text-neutral-500">Senha de teste — peça a senha ao escritório.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {shown.length === 0 && (
          <p className="mt-8 text-neutral-600">
            Nenhum cliente encontrado com essa busca. Confira a grafia do nome ou do projeto,
            ou fale com o escritório pelo WhatsApp (15) 99792-5520.
          </p>
        )}

        <div className="mt-10 bg-white rounded-xl shadow p-5 text-sm text-neutral-600">
          <h2 className="font-bold text-base" style={{ fontFamily: "Poppins, sans-serif" }}>
            Não encontrou seu nome?
          </h2>
          <p className="mt-1">
            Fale com o escritório pelo WhatsApp (15) 99792-5520 ou pelo Instagram @arqgiovannalbuquerque
            e informe seu nome e o projeto — a gente confere o seu acesso.
          </p>
          <p className="text-xs text-neutral-500 mt-4">
            Os 2 clientes acima são EXEMPLOS com links falsos, só para testar o layout
            (Família MW e Ótica Conexão dos Óculos). Cliente de exemplo com senha: Ótica — senha de teste: <strong>teste123</strong>.
          </p>
        </div>
      </section>
    </div>
  );
}
