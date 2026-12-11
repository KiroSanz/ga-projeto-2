"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  loadProjectsAsync, loadClientsAsync,
  saveProjects, saveClients, saveProjectToSupabase, deleteProjectFromSupabase,
  saveClientToSupabase, deleteClientFromSupabase,
  resetAll, slugify,
  seedProjects, seedClients, PROJECT_STATUSES, PROJECT_STAGES, isPublicProject, type Project, type Client, type ProjectStatus,
} from "@/lib/data";
import { hasSupabase, supabase, supabaseUrlPublic, uploadImageToStorage } from "@/lib/supabase";
import { compressImage } from "@/lib/image";
import { isAuthorizedAdmin } from "@/lib/auth/admin-auth";
import type { Session } from "@supabase/supabase-js";

const inputCls = "w-full px-3 py-2 rounded-lg border bg-white";
const btnPrimary = "px-5 py-2 rounded-full font-bold text-white";
const emptyProject: Omit<Project, "id"> = {
  slug: "", title: "", category: "Interiores", location: "", year: new Date().getFullYear(),
  description: "", cover: "", gallery: [], featured: false, order: 99,
  status: "Em projeto", areaM2: undefined, clientName: "", showPublic: false,
};
const emptyClient: Omit<Client, "id"> = { name: "", project: "", driveUrl: "", email: "" };

const STATUS_STYLE: Record<ProjectStatus, React.CSSProperties> = {
  "Em projeto": { background: "#b45309", color: "#fff" },
  "Em andamento": { background: "#1d4ed8", color: "#fff" },
  "Concluído": { background: "#15803d", color: "#fff" },
};

function StatusBadge({ status }: { status?: ProjectStatus }) {
  const s = status ?? "Concluído";
  return (
    <span className="text-xs font-bold px-2 py-1 rounded" style={STATUS_STYLE[s]}>{s}</span>
  );
}

type Tab = "projetos" | "clientes" | "dados";

// /admin — acesso SÓ pela URL, sem link no menu do site.
// Layout: menu lateral com abas (Projetos / Clientes / Dados).
// COM SUPABASE (.env.local preenchido) E LOGIN DE ADMIN: o que você salvar
// vai para as tabelas `projects`/`clients` do Supabase e aparece em todos os
// navegadores; o upload de fotos vai para o Storage (bucket `imagens`).
// SEM Supabase ou SEM login: tudo fica só no localStorage DESTE navegador
// (modo local, com aviso na tela). Para deixar a mudança permanente no
// código sem Supabase, use "Exportar JSON" na aba Dados.
// LOGIN DE ADMIN: não basta estar logado — o e-mail precisa estar na lista
// ADMIN_EMAILS em src/lib/auth/admin-auth.ts. Quem logar com outro e-mail
// vê "Acesso negado" e não entra no painel.
// LOGIN DO CLIENTE: é separado, em /clientes/login, com o usuário criado
// em Authentication > Users e o user_id vinculado na tabela `clients`.
export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("projetos");
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  // O formulário de projeto fica escondido até clicar em "＋ Novo projeto"
  // (ou em "Editar") — antes ele ficava sempre aberto, com um monte de
  // campos na tela, e a Giovanna achou confuso.
  const [showProjectForm, setShowProjectForm] = useState(false);
  const [form, setForm] = useState(emptyProject);
  const [galleryText, setGalleryText] = useState("");
  const [uploadMsg, setUploadMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("Todas");
  const [filterStatus, setFilterStatus] = useState("Todos");
  const [clientId, setClientId] = useState<string | null>(null);
  const [clientForm, setClientForm] = useState(emptyClient);
  // Senha inicial para criar o login do cliente direto pelo /admin
  // (via /api/admin/create-client). Vazio = não criar login agora.
  const [clientPassword, setClientPassword] = useState("");
  const [clientBusy, setClientBusy] = useState(false);
  const [msg, setMsg] = useState("");
  // Supabase Auth (admin): sessão do usuário logado, ou null.
  const [session, setSession] = useState<Session | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState("");
  // "Usar só local" quando o Supabase está configurado mas o admin opta
  // por não logar — aí nada vai para o Supabase (banner avisa).
  const [localOnly, setLocalOnly] = useState(false);
  // Só é admin de verdade quem logou E está na lista ADMIN_EMAILS.
  const isAdmin = isAuthorizedAdmin(session);
  const isSupabaseActive = hasSupabase && session !== null && !localOnly && isAdmin;

  useEffect(() => {
    let alive = true;
    Promise.all([loadProjectsAsync(), loadClientsAsync()]).then(([p, c]) => {
      if (!alive) return;
      setProjects(p);
      setClients(c);
    });
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (alive) setSession(data.session);
      });
      const { data: listener } = supabase.auth.onAuthStateChange((_e, s) => {
        if (alive) setSession(s);
      });
      return () => { alive = false; listener.subscription.unsubscribe(); };
    }
    return () => { alive = false; };
  }, []);

  async function loginAdmin(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    setAuthError("");
    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });
    setAuthBusy(false);
    if (error) {
      // Mostra o motivo real do Supabase (ex.: "Invalid login credentials",
      // "Email not confirmed", "Failed to fetch") em vez de uma mensagem
      // genérica — foi a falta disso que escondeu o problema do login.
      setAuthError(`Não consegui entrar (${error.message}). Confira o e-mail e a senha do usuário admin criado no Supabase (Authentication > Users).`);
      return;
    }
    // Guarda a sessão direto da resposta do login, sem depender só do
    // onAuthStateChange — senão o painel não abre e a tela de login fica
    // pedindo a senha de novo (campo limpo, sem erro nenhum).
    setSession(data.session);
    setLocalOnly(false);
    setAuthPassword("");
    const [p, c] = await Promise.all([loadProjectsAsync(), loadClientsAsync()]);
    setProjects(p);
    setClients(c);
    setMsg("✅ Login feito — agora o que você salvar vai para o Supabase.");
  }

  // "Esqueci minha senha" do admin: envia o e-mail de redefinição. O link
  // do e-mail volta para o site e o AuthRedirect leva para
  // /redefinir-senha, onde a nova senha é definida.
  async function sendAdminReset() {
    if (!supabase) return;
    const email = authEmail.trim();
    if (!email) {
      setResetMsg("Digite seu e-mail no campo acima primeiro.");
      return;
    }
    setResetMsg("");
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    setResetMsg(
      error
        ? `Não consegui enviar o e-mail (${error.message}). Se for limite de envio, espera uns minutos e tenta de novo.`
        : "E-mail enviado! Abre o link que chegou e defina a nova senha."
    );
  }

  async function logoutAdmin() {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setLocalOnly(false);
    const [p, c] = await Promise.all([loadProjectsAsync(), loadClientsAsync()]);
    setProjects(p);
    setClients(c);
  }

  const galleryList = useMemo(
    () => galleryText.split("\n").map((s) => s.trim()).filter(Boolean),
    [galleryText]
  );

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (q && !`${p.title} ${p.location} ${p.clientName ?? ""}`.toLowerCase().includes(q)) return false;
      if (filterCategory !== "Todas" && p.category !== filterCategory) return false;
      if (filterStatus !== "Todos" && (p.status ?? "Concluído") !== filterStatus) return false;
      return true;
    });
  }, [projects, search, filterCategory, filterStatus]);

  function persistProjects(next: Project[]) {
    setProjects(next);
    try {
      saveProjects(next);
    } catch {
      setMsg("⚠️ Não consegui salvar: o navegador estourou o limite do localStorage (~5 MB). Remova fotos enviadas (data URL) e use URLs / fotos menores.");
    }
  }
  function persistClients(next: Client[]) {
    setClients(next);
    saveClients(next);
  }

  // Grava no Supabase quando ativo; devolve true se foi para o banco.
  // Sem Supabase / sem login, devolve false e o dado fica só local.
  async function saveProjectRemote(project: Project): Promise<boolean> {
    if (!isSupabaseActive) return false;
    const ok = await saveProjectToSupabase(project);
    if (!ok) setMsg("⚠️ Salvou só neste navegador: o Supabase recusou a gravação (verifique se você está logado e se as tabelas existem).");
    return ok;
  }
  async function saveClientRemote(client: Client): Promise<boolean> {
    if (!isSupabaseActive) return false;
    const ok = await saveClientToSupabase(client);
    if (!ok) setMsg("⚠️ Salvou só neste navegador: o Supabase recusou a gravação (verifique se você está logado e se as tabelas existem).");
    return ok;
  }

  function startEditProject(p: Project) {
    setEditingId(p.id);
    setShowProjectForm(true);
    setForm({ ...p, status: p.status ?? "Concluído", areaM2: p.areaM2, clientName: p.clientName ?? "" });
    setGalleryText(p.gallery.join("\n"));
    setMsg("");
    setUploadMsg("");
    setTab("projetos");
  }
  function resetProjectForm() {
    setEditingId(null);
    setShowProjectForm(false);
    setForm(emptyProject);
    setGalleryText("");
    setUploadMsg("");
  }

  // Upload de fotos — COMPRIMIDO AUTOMATICAMENTE antes de enviar.
  // Cada foto é redimensionada para no máximo 1600 px e salva como JPEG
  // (qualidade 0.82) — ver src/lib/image.ts. O usuário não precisa
  // comprimir nada à mão: uma foto de celular de ~5 MB vira ~300-600 KB.
  // COM Supabase + login: envia para o Storage (bucket `imagens`) e
  // adiciona a URL pública à galeria (máx. 10 MB por arquivo, antes de comprimir).
  // SEM Supabase / sem login: lê com FileReader e adiciona como data URL
  // (máx. 2 MB por arquivo, limite total ~5 MB no localStorage).
  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadMsg("");
    const skipped: string[] = [];
    const added: string[] = [];
    const useStorage = isSupabaseActive;
    const maxSize = useStorage ? 10 * 1024 * 1024 : 2 * 1024 * 1024;
    for (const file of files) {
      if (!file.type.startsWith("image/")) { skipped.push(`${file.name} (não é imagem)`); continue; }
      if (file.size > maxSize) { skipped.push(`${file.name} (maior que ${useStorage ? "10" : "2"} MB)`); continue; }
      // Comprime antes de enviar — a foto original nunca sobe.
      const compressed = await compressImage(file);
      if (useStorage) {
        const url = await uploadImageToStorage(compressed);
        if (url) added.push(url);
        else skipped.push(`${file.name} (falha no upload para o Storage)`);
      } else {
        const dataUrl = await new Promise<string | null>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(compressed);
        });
        if (dataUrl) added.push(dataUrl);
        else skipped.push(`${file.name} (erro ao ler)`);
      }
    }
    if (added.length) {
      setGalleryText((prev) => [prev.trim(), ...added].filter(Boolean).join("\n"));
    }
    setUploadMsg(
      [
        added.length ? `✅ ${added.length} foto(s) adicionada(s) à galeria${useStorage ? " (Storage do Supabase, comprimidas automaticamente)." : " (comprimidas automaticamente)."}` : "",
        skipped.length ? `Ignoradas: ${skipped.join(", ")}.` : "",
        useStorage ? "" : "Lembrete: nesta versão local as fotos ficam como data URL no navegador (limite ~5 MB).",
      ].filter(Boolean).join(" ")
    );
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeGalleryImage(src: string) {
    setGalleryText(galleryList.filter((s) => s !== src).join("\n"));
  }

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    const slug = form.slug.trim() || slugify(form.title);
    const gallery = galleryList;
    const area = typeof form.areaM2 === "number" && !Number.isNaN(form.areaM2) ? form.areaM2 : undefined;
    const project: Project = {
      ...form,
      id: editingId ?? `p-${Date.now()}`,
      slug,
      status: form.status ?? "Concluído",
      areaM2: area,
      clientName: (form.clientName ?? "").trim(),
      cover: form.cover.trim() || gallery[0] || "",
      gallery: gallery.length ? gallery : form.cover ? [form.cover] : [],
    };
    const next = editingId
      ? projects.map((p) => (p.id === editingId ? project : p))
      : [...projects, project];
    persistProjects(next);
    const remote = await saveProjectRemote(project);
    setMsg(remote
      ? `✅ Projeto "${project.title}" salvo no Supabase! Veja em /projetos e na home.`
      : `✅ Projeto "${project.title}" salvo! Veja em /projetos e na home.`);
    resetProjectForm();
  }
  async function deleteProject(id: string) {
    if (!window.confirm("Excluir este projeto?")) return;
    persistProjects(projects.filter((p) => p.id !== id));
    if (isSupabaseActive) await deleteProjectFromSupabase(id);
  }

  function startEditClient(c: Client) {
    setClientId(c.id);
    setClientForm({ ...c, email: c.email ?? "" });
    setClientPassword("");
    setMsg("");
    setTab("clientes");
  }
  async function submitClient(e: React.FormEvent) {
    e.preventDefault();
    const email = (clientForm.email ?? "").trim().toLowerCase();
    let userId = (clientForm.user_id ?? "").trim() || undefined;

    // Criar o login do cliente direto pelo site (sem abrir o painel do
    // Supabase): se uma senha inicial foi digitada e ainda não há login
    // vinculado, chama a rota de servidor que cria o usuário no Auth já
    // confirmado e devolve o UID para vincular aqui.
    if (clientPassword && !userId) {
      if (!session?.access_token) {
        setMsg("⚠️ Para criar o login do cliente pelo site, entre como admin primeiro (sem login, só dá para salvar local).");
        return;
      }
      if (clientPassword.length < 6) {
        setMsg("⚠️ A senha inicial do cliente precisa ter pelo menos 6 caracteres.");
        return;
      }
      setClientBusy(true);
      try {
        const res = await fetch("/api/admin/create-client", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ email, password: clientPassword }),
        });
        const data = (await res.json().catch(() => ({}))) as { userId?: string; error?: string };
        if (!res.ok || !data.userId) {
          setMsg(`⚠️ Não consegui criar o login do cliente: ${data.error ?? `erro ${res.status}`}`);
          setClientBusy(false);
          return;
        }
        userId = data.userId;
      } catch {
        setMsg("⚠️ Não consegui criar o login do cliente: falha de conexão com o servidor.");
        setClientBusy(false);
        return;
      }
      setClientBusy(false);
    }

    const hasProgressInfo = Boolean(
      clientForm.stage?.trim() ||
        typeof clientForm.progress === "number" ||
        clientForm.currentWork?.trim() ||
        clientForm.nextSteps?.trim() ||
        clientForm.forecast?.trim()
    );
    const client: Client = {
      ...clientForm,
      id: clientId ?? `c-${Date.now()}`,
      email,
      user_id: userId,
      stage: clientForm.stage?.trim() || undefined,
      progress:
        typeof clientForm.progress === "number" && !Number.isNaN(clientForm.progress)
          ? Math.min(100, Math.max(0, Math.round(clientForm.progress)))
          : undefined,
      currentWork: clientForm.currentWork?.trim() || undefined,
      nextSteps: clientForm.nextSteps?.trim() || undefined,
      forecast: clientForm.forecast?.trim() || undefined,
      // Carimba a data da atualização do andamento (aparece para o cliente).
      progressUpdatedAt: hasProgressInfo
        ? new Date().toISOString()
        : clientForm.progressUpdatedAt,
    };
    const next = clientId
      ? clients.map((c) => (c.id === clientId ? client : c))
      : [...clients, client];
    persistClients(next);
    const remote = await saveClientRemote(client);
    setMsg(remote
      ? `✅ Cliente "${client.name}" salvo no Supabase! Veja em /clientes.`
      : `✅ Cliente "${client.name}" salvo! Veja em /clientes.`);
    setClientId(null);
    setClientForm(emptyClient);
    setClientPassword("");
  }

  function exportJson() {
    const blob = new Blob(
      [JSON.stringify({ projects, clients }, null, 2)],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ga-v2-dados-exportados.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "projetos", label: "Projetos", count: projects.length },
    { id: "clientes", label: "Clientes", count: clients.length },
    { id: "dados", label: "Exportar / Dados" },
  ];

  // Login gate: com Supabase configurado e sem sessão, o admin pede login
  // antes de mostrar as abas. O botão "Usar só local" libera as abas sem
  // login — aí nada vai para o Supabase (banner avisa). Sem Supabase
  // configurado, não há gate: o admin abre direto em modo local.
  // Quem logou mas NÃO está na lista ADMIN_EMAILS vê "Acesso negado".
  if (hasSupabase && session && !isAdmin && !localOnly) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#f6f2ea" }}>
        <div className="bg-white rounded-xl shadow p-6 w-full max-w-md">
          <h1 className="text-2xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>Acesso negado</h1>
          <p className="text-sm text-neutral-600 mt-2">
            Você entrou como <strong>{session.user.email}</strong>, mas esse e-mail não está
            autorizado a administrar o site. Só os e-mails da lista ADMIN_EMAILS
            (src/lib/auth/admin-auth.ts) entram no /admin.
          </p>
          <button
            className="w-full mt-5 px-5 py-2 rounded-full font-bold text-white"
            style={{ background: "#d56a40" }}
            onClick={() => void logoutAdmin()}
          >
            Sair e entrar com outro e-mail
          </button>
          <p className="text-center mt-4 text-sm"><Link href="/" className="font-bold underline" style={{ color: "#d56a40" }}>← Voltar pro site</Link></p>
        </div>
      </div>
    );
  }
  if (hasSupabase && !session && !localOnly) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#f6f2ea" }}>
        <div className="bg-white rounded-xl shadow p-6 w-full max-w-md">
          <h1 className="text-2xl font-bold mt-4" style={{ fontFamily: "Poppins, sans-serif" }}>Admin — Entrar</h1>
          <p className="text-sm text-neutral-600 mt-1">
            Entre com o usuário admin criado no Supabase (Authentication &gt; Users).
            Sem login, as mudanças não vão para o banco.
          </p>
          <form onSubmit={loginAdmin} className="grid gap-3 mt-5">
            <input className={inputCls} type="email" required placeholder="E-mail do admin"
              value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} autoComplete="email" />
            <input className={inputCls} type="password" required placeholder="Senha do admin"
              value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} autoComplete="current-password" />
            {authError && <p className="text-sm text-red-700 font-semibold">{authError}</p>}
            <button type="submit" disabled={authBusy} className={btnPrimary} style={{ background: "#d56a40" }}>
              {authBusy ? "Entrando…" : "Entrar no admin"}
            </button>
          </form>
          <button
            type="button"
            className="w-full mt-3 text-sm font-bold underline"
            onClick={() => void sendAdminReset()}
          >
            Esqueci minha senha
          </button>
          {resetMsg && <p className="text-sm mt-2 p-2 rounded bg-green-100 font-semibold">{resetMsg}</p>}
          <button
            className="w-full mt-3 px-5 py-2 rounded-full border font-bold"
            onClick={() => { setLocalOnly(true); setMsg("Modo local: sem login, o que você salvar fica só neste navegador e NÃO vai para o Supabase."); }}
          >
            Usar só local (sem Supabase)
          </button>
          <p className="text-center mt-4 text-sm"><Link href="/" className="font-bold underline" style={{ color: "#d56a40" }}>← Voltar pro site</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ background: "#f6f2ea" }}>
      {/* Menu lateral */}
      <aside className="md:w-64 shrink-0 p-4 md:p-6 text-white" style={{ background: "#2b211c" }}>
        <p className="mt-3 font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>Painel Admin</p>
        <p className="text-xs opacity-70">GA Arquitetura e Interiores</p>

        <nav className="flex md:flex-col gap-2 mt-6 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); setMsg(""); }}
              className="text-left px-4 py-3 rounded-lg font-semibold whitespace-nowrap"
              style={tab === t.id ? { background: "#d56a40", color: "#fff" } : { background: "rgba(255,255,255,0.08)" }}
            >
              {t.label}
              {typeof t.count === "number" ? ` (${t.count})` : ""}
            </button>
          ))}
        </nav>

        {/* Sair no celular: o bloco "Logado como / Sair" abaixo só aparece
            no desktop (hidden md:block), então no mobile não havia como sair. */}
        {hasSupabase && session ? (
          <button
            className="md:hidden mt-4 px-4 py-2 rounded-lg font-bold underline text-left"
            onClick={() => void logoutAdmin()}
          >
            Sair ({session.user.email})
          </button>
        ) : null}

        <div className="hidden md:block mt-8 text-xs opacity-70">
          <p>{projects.filter((p) => p.featured && isPublicProject(p)).length} projetos em destaque na home</p>
          <p className="mt-2">Acesso só pela URL /admin — sem link no site.</p>
          {hasSupabase && session ? (
            <>
              <p className="mt-2">Logado como {session.user.email}</p>
              <button className="mt-2 underline font-bold" onClick={() => void logoutAdmin()}>Sair</button>
            </>
          ) : null}
          <p className="mt-4"><Link href="/" className="underline">← Voltar pro site</Link></p>
        </div>
      </aside>

      {/* Conteúdo da aba */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 md:py-12">
        {isSupabaseActive ? (
          <p className="p-3 rounded-lg bg-green-100 font-semibold text-sm">
            ✅ Conectado ao Supabase ({supabaseUrlPublic}) — logado como {session?.user.email}. O que você salvar vai para o banco.
          </p>
        ) : hasSupabase ? (
          <p className="p-3 rounded-lg bg-amber-100 font-semibold text-sm">
            ⚠️ Supabase configurado, mas você não está logado — salvando só neste navegador (modo local).{" "}
            <button className="underline" onClick={() => setLocalOnly(false)}>Voltar para o login</button>
          </p>
        ) : (
          <p className="p-3 rounded-lg bg-amber-100 font-semibold text-sm">
            ⚠️ Supabase não configurado (falta o .env.local) — modo local: o que você salvar fica só neste navegador. Veja o README.
          </p>
        )}
        <p className="text-xs font-semibold tracking-widest uppercase mt-4" style={{ color: "#d56a40" }}>
          {tab === "projetos" ? "Projetos" : tab === "clientes" ? "Clientes" : "Dados"}
        </p>
        {msg && <p className="mt-4 p-3 rounded-lg bg-green-100 font-semibold">{msg}</p>}

        {tab === "projetos" && (
          <section>
            <div className="flex flex-wrap gap-3 mt-4">
              <div className="bg-white rounded-xl shadow px-4 py-3"><strong className="text-2xl">{projects.length}</strong><p className="text-sm text-neutral-600">projetos</p></div>
              <div className="bg-white rounded-xl shadow px-4 py-3"><strong className="text-2xl">{projects.filter((p) => p.featured && isPublicProject(p)).length}</strong><p className="text-sm text-neutral-600">na home</p></div>
              <div className="bg-white rounded-xl shadow px-4 py-3"><strong className="text-2xl">{projects.filter((p) => (p.status ?? "Concluído") === "Em andamento").length}</strong><p className="text-sm text-neutral-600">em andamento</p></div>
            </div>
            {!showProjectForm ? (
              <button
                type="button"
                className="mt-6 px-6 py-3 rounded-full font-bold text-white text-lg"
                style={{ background: "#d56a40" }}
                onClick={() => { resetProjectForm(); setShowProjectForm(true); }}
              >
                ＋ Novo projeto
              </button>
            ) : (
            <form onSubmit={submitProject} className="bg-white rounded-xl shadow p-5 mt-6 grid gap-4">
              <h2 className="text-lg font-bold">{editingId ? "Editar projeto" : "Novo projeto"}</h2>

              {/* 1. O projeto — só o essencial; slug e ordem são automáticos. */}
              <div>
                <p className="text-sm font-bold uppercase tracking-wide" style={{ color: "#d56a40" }}>1. O projeto</p>
                <label className="block text-sm font-semibold mt-3">Título *</label>
                <input className={inputCls} placeholder="ex.: Residência MW" value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-sm font-semibold">Categoria</label>
                    <select className={inputCls} value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option>Residencial</option><option>Comercial</option><option>Interiores</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold">Status</label>
                    <select className={inputCls} value={form.status ?? "Concluído"}
                      onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
                      {PROJECT_STATUSES.map((s) => (<option key={s}>{s}</option>))}
                    </select>
                  </div>
                </div>
                <div className="grid sm:grid-cols-3 gap-3 mt-3">
                  <div>
                    <label className="block text-sm font-semibold">Cidade/UF</label>
                    <input className={inputCls} placeholder="ex.: Sorocaba/SP" value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold">Ano</label>
                    <input className={inputCls} placeholder="ex.: 2026" type="number" value={form.year}
                      onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold">Área (m²)</label>
                    <input className={inputCls} placeholder="ex.: 180" type="number" min={0} step="0.01"
                      value={form.areaM2 ?? ""}
                      onChange={(e) => setForm({ ...form, areaM2: e.target.value === "" ? undefined : Number(e.target.value) })} />
                  </div>
                </div>
                <label className="block text-sm font-semibold mt-3">Descrição</label>
                <textarea className={inputCls} rows={3} placeholder="Conte um pouco sobre o projeto…" value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>

              {/* 2. Cliente — lista de verdade, em vez de digitar o nome. */}
              <div>
                <p className="text-sm font-bold uppercase tracking-wide" style={{ color: "#d56a40" }}>2. Cliente</p>
                <label className="block text-sm font-semibold mt-3">Vincular a um cliente</label>
                <select className={inputCls} value={form.clientName ?? ""}
                  onChange={(e) => setForm({ ...form, clientName: e.target.value })}>
                  <option value="">Nenhum — projeto sem cliente</option>
                  {clients.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
                </select>
                <p className="text-xs text-neutral-500 mt-1">
                  O cliente vinculado vê este projeto quando entrar na Área do Cliente.{" "}
                  <button type="button" className="underline font-semibold" onClick={() => setTab("clientes")}>
                    Cadastrar um cliente novo
                  </button>
                </p>
              </div>

              {/* 3. Fotos — a primeira vira a capa; sem campo de URL. */}
              <div>
                <p className="text-sm font-bold uppercase tracking-wide" style={{ color: "#d56a40" }}>3. Fotos</p>
                <label className="block text-sm font-semibold mt-3">Enviar fotos do computador</label>
                <input ref={fileInputRef} type="file" accept="image/*" multiple
                  className="block mt-1 w-full text-sm" onChange={handleUpload} />
                <p className="text-xs text-neutral-500 mt-1">
                  As fotos são comprimidas automaticamente — não precisa comprimir à mão. A primeira foto vira a capa do projeto.
                </p>
                {uploadMsg && <p className="text-sm mt-2 p-2 rounded bg-amber-50">{uploadMsg}</p>}
                {galleryList.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {galleryList.map((src) => (
                      <div key={src.slice(0, 60)} className="relative w-20 h-20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="Prévia da galeria" className="w-20 h-20 object-cover rounded-lg border" />
                        <button type="button" aria-label="Remover foto"
                          className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-700 text-white text-sm font-bold"
                          onClick={() => removeGalleryImage(src)}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t pt-4 mt-2 grid gap-2">
                <p className="text-sm font-bold">Onde este projeto aparece</p>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={Boolean(form.showPublic)}
                    onChange={(e) => setForm({
                      ...form,
                      showPublic: e.target.checked,
                      // Sem aparecer no site, não tem como estar na home.
                      featured: e.target.checked ? form.featured : false,
                    })} />
                  Aparecer no site público (lista de projetos e página do projeto)
                </label>
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" checked={form.featured}
                    onChange={(e) => setForm({
                      ...form,
                      featured: e.target.checked,
                      // Destaque na home implica aparecer no site.
                      showPublic: e.target.checked ? true : form.showPublic,
                    })} />
                  Aparecer na home (destaque)
                </label>
                <p className="text-xs text-neutral-500">
                  O projeto só aparece no site se estiver marcado aqui — independente
                  do andamento (Em projeto, Em andamento ou Concluído). Sem marcação,
                  ele fica fora do site público e só o cliente vê, na Área do Cliente.
                </p>
              </div>
              <div className="flex gap-3">
                <button type="submit" className={btnPrimary} style={{ background: "#d56a40" }}>
                  {editingId ? "Salvar alterações" : "Adicionar projeto"}
                </button>
                <button type="button" className="px-5 py-2 rounded-full border font-bold"
                  onClick={resetProjectForm}>
                  Cancelar
                </button>
              </div>
            </form>
            )}

            <div className="bg-white rounded-xl shadow p-4 mt-6 grid sm:grid-cols-3 gap-3">
              <input className={inputCls} placeholder="Buscar por título, cidade ou cliente…" value={search}
                onChange={(e) => setSearch(e.target.value)} />
              <select className={inputCls} value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}>
                <option>Todas</option><option>Residencial</option><option>Comercial</option><option>Interiores</option>
              </select>
              <select className={inputCls} value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}>
                <option>Todos</option>
                {PROJECT_STATUSES.map((s) => (<option key={s}>{s}</option>))}
              </select>
            </div>
            <p className="text-sm text-neutral-600 mt-3">Mostrando {filteredProjects.length} de {projects.length} projeto(s).</p>

            <ul className="mt-3 grid gap-2">
              {filteredProjects.map((p) => (
                <li key={p.id} className="bg-white rounded-lg shadow px-4 py-3 flex items-center justify-between gap-3">
                  <span className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.cover ? <img src={p.cover} alt="" className="w-12 h-12 object-cover rounded-lg shrink-0" /> : null}
                    <span className="min-w-0">
                      <strong>{p.title}</strong>{" "}
                      <StatusBadge status={p.status} />
                      <span className="text-neutral-500 text-sm block">
                        {p.category} • {p.location}
                        {typeof p.areaM2 === "number" ? ` • ${p.areaM2} m²` : ""}
                        {p.clientName ? ` • Cliente: ${p.clientName}` : ""}
                        {" • "}
                        {isPublicProject(p)
                          ? (p.featured ? "🌐 no site e na home" : "🌐 no site, fora da home")
                          : "🔒 fora do site — só o cliente vê"}
                      </span>
                    </span>
                  </span>
                  <span className="flex gap-2 shrink-0">
                    <button className="font-bold underline" onClick={() => startEditProject(p)}>Editar</button>
                    <button className="font-bold underline text-red-700" onClick={() => deleteProject(p.id)}>Excluir</button>
                  </span>
                </li>
              ))}
              {filteredProjects.length === 0 && <li className="text-neutral-600">Nenhum projeto com esses filtros.</li>}
            </ul>
          </section>
        )}

        {tab === "clientes" && (
          <section>
            <p className="text-sm text-neutral-600 mt-4">
              O link do Drive deve ser o da <strong>pasta</strong> do cliente, não de um arquivo só — assim tudo que você
              atualizar no Drive (DWG, PDF, renders) já aparece pra ele.
            </p>
            <form onSubmit={submitClient} className="bg-white rounded-xl shadow p-5 mt-4 grid gap-3">
              <input className={inputCls} placeholder="Nome do cliente * (ex.: Família Silva)" value={clientForm.name}
                onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })} required />
              <input className={inputCls} type="email" placeholder="E-mail do cliente * (é o login dele — tem que ser igual ao do Supabase Auth)" value={clientForm.email ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })} required />
              <label className="block text-sm font-semibold">Projeto vinculado</label>
              <select className={inputCls} value={clientForm.project}
                onChange={(e) => setClientForm({ ...clientForm, project: e.target.value })}>
                <option value="">Nenhum — sem projeto vinculado</option>
                {projects.map((p) => (<option key={p.id} value={p.title}>{p.title}</option>))}
              </select>
              <p className="text-xs text-neutral-500 mt-1">
                É este projeto que aparece quando o cliente entrar na Área do Cliente.
              </p>
              <input className={inputCls} placeholder="Link da pasta no Google Drive * (https://drive.google.com/drive/folders/...)" value={clientForm.driveUrl}
                onChange={(e) => setClientForm({ ...clientForm, driveUrl: e.target.value })} required />
              <div className="border-t pt-4 mt-2">
                <p className="text-sm font-bold">Andamento do projeto — só o cliente vê 🔒</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Estas informações aparecem só na Área do Cliente, depois do login.
                  Não vão para o site público. Preencha só o que quiser mostrar.
                </p>
              </div>
              <label className="block text-sm font-semibold">Etapa atual</label>
              <input className={inputCls} list="project-stages" placeholder="Ex.: Projeto executivo (escolha ou digite a sua)"
                value={clientForm.stage ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, stage: e.target.value })} />
              <datalist id="project-stages">
                {PROJECT_STAGES.map((s) => (<option key={s} value={s} />))}
              </datalist>
              <label className="block text-sm font-semibold">Andamento (%)</label>
              <div className="flex items-center gap-3">
                <input type="range" min={0} max={100} step={5} className="flex-1"
                  value={clientForm.progress ?? 0}
                  onChange={(e) => setClientForm({ ...clientForm, progress: Number(e.target.value) })} />
                <input className="w-20 px-3 py-2 rounded-lg border bg-white" type="number" min={0} max={100}
                  placeholder="—"
                  value={clientForm.progress ?? ""}
                  onChange={(e) => setClientForm({
                    ...clientForm,
                    progress: e.target.value === "" ? undefined : Number(e.target.value),
                  })} />
                <span className="text-sm font-bold">%</span>
              </div>
              <p className="text-xs text-neutral-500 mt-1">
                Deixe o número vazio para não mostrar a barra de progresso.
              </p>
              <label className="block text-sm font-semibold">O que está sendo feito agora</label>
              <textarea className={inputCls} rows={3} placeholder="Ex.: Detalhamento da cozinha e dos banheiros, paginação de revestimentos…"
                value={clientForm.currentWork ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, currentWork: e.target.value })} />
              <label className="block text-sm font-semibold">Próximos passos</label>
              <textarea className={inputCls} rows={3} placeholder="Ex.: Reunião de aprovação e início dos orçamentos com construtoras…"
                value={clientForm.nextSteps ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, nextSteps: e.target.value })} />
              <label className="block text-sm font-semibold">Previsão</label>
              <input className={inputCls} placeholder="Ex.: Entrega do projeto executivo: 20/12"
                value={clientForm.forecast ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, forecast: e.target.value })} />
              {!clientForm.user_id && (
                <>
                  <label className="block text-sm font-semibold">Senha inicial do cliente</label>
                  <input className={inputCls} type="password" placeholder="Defina uma senha para o cliente entrar (mín. 6 caracteres)"
                    value={clientPassword}
                    onChange={(e) => setClientPassword(e.target.value)}
                    autoComplete="new-password" />
                  <p className="text-xs text-neutral-500 mt-1">
                    Preenchendo aqui, o login do cliente é criado na hora, direto pelo site —
                    sem precisar abrir o painel do Supabase. Depois é só passar o e-mail e
                    essa senha para o cliente (ele pode trocar pelo “Esqueci minha senha”).
                  </p>
                </>
              )}
              <label className="block text-sm font-semibold">ID do login (user_id)</label>
              <input className={inputCls} placeholder="Cole aqui o UID do usuário no Supabase Auth (opcional — sem ele o cliente não entra)"
                value={clientForm.user_id ?? ""}
                onChange={(e) => setClientForm({ ...clientForm, user_id: e.target.value })} />
              <p className="text-xs text-neutral-500">
                🔑 O campo acima é só para quando o login já foi criado no painel do Supabase
                (Authentication &gt; Users): aí é só colar o UID dele aqui. Se você preencher a
                senha inicial, o vínculo é feito automaticamente ao salvar.
              </p>
              <div className="flex gap-3">
                <button type="submit" disabled={clientBusy} className={btnPrimary} style={{ background: "#d56a40" }}>
                  {clientBusy ? "Criando login…" : clientId ? "Salvar alterações" : "Adicionar cliente"}
                </button>
                {clientId && (
                  <button type="button" className="px-5 py-2 rounded-full border font-bold"
                    onClick={() => { setClientId(null); setClientForm(emptyClient); }}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
            <ul className="mt-4 grid gap-2">
              {clients.map((c) => (
                <li key={c.id} className="bg-white rounded-lg shadow px-4 py-3 flex items-center justify-between gap-3">
                  <span><strong>{c.name}</strong> <span className="text-neutral-500 text-sm">— {c.project}{c.email ? ` • ${c.email}` : ""}{c.user_id ? " • 🔗 login vinculado" : " • ⚠️ sem user_id"}{c.stage ? ` • ${c.stage}` : ""}{typeof c.progress === "number" ? ` • ${c.progress}%` : ""}</span></span>
                  <span className="flex gap-2 shrink-0">
                    <a href={c.driveUrl} target="_blank" rel="noreferrer" className="font-bold underline">Drive ↗</a>
                    <button className="font-bold underline" onClick={() => startEditClient(c)}>Editar</button>
                    <button className="font-bold underline text-red-700"
                      onClick={async () => { if (window.confirm("Excluir este cliente?")) { persistClients(clients.filter((x) => x.id !== c.id)); if (isSupabaseActive) await deleteClientFromSupabase(c.id); } }}>
                      Excluir
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "dados" && (
          <section className="bg-white rounded-xl shadow p-5 mt-4">
            <h2 className="text-xl font-bold">Exportar / restaurar</h2>
            <p className="text-sm text-neutral-600 mt-1">
              As edições ficam salvas só neste navegador. Para torná-las permanentes no projeto, exporte o JSON e
              substitua o conteúdo de <code>data/projects.json</code> e <code>data/clients.json</code> (o README explica o passo a passo).
              Atenção: se você enviou fotos, o JSON exportado pode ficar grande (data URLs) — prefira URLs de imagem.
            </p>
            <div className="flex flex-wrap gap-3 mt-4">
              <button className={btnPrimary} style={{ background: "#2b211c" }} onClick={exportJson}>Exportar JSON (projetos + clientes)</button>
              <button className="px-5 py-2 rounded-full border font-bold"
                onClick={async () => { if (window.confirm("Voltar aos dados originais (os 9 projetos reais)?")) { resetAll(); if (isSupabaseActive) { const [p, c] = await Promise.all([loadProjectsAsync(), loadClientsAsync()]); setProjects(p); setClients(c); setMsg("Dados locais limpos — mostrando os dados do Supabase."); } else { setProjects(seedProjects); setClients(seedClients); setMsg("Dados restaurados para o seed original."); } } }}>
                Restaurar dados originais
              </button>
            </div>
            <p className="text-sm text-neutral-600 mt-6">
              {isSupabaseActive
                ? "⚠️ Com Supabase, o botão Restaurar só limpa o cache local — os dados do banco continuam lá. Para apagar um projeto/cliente do banco, use Excluir na aba dele."
                : "⚠️ Sem Supabase / sem login, qualquer pessoa com o link /admin vê esta página e edita só o próprio navegador. Antes de publicar, use o login do Supabase."}
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
