// Tipos + fonte de dados do site.
//
// FONTE DE DADOS (nesta ordem, quando o Supabase está configurado):
//   1. Supabase — tabelas `projects` / `clients` (ver supabase/schema.sql
//      e supabase/seed.sql). É a fonte de verdade quando .env.local tem
//      NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.
//   2. Fallback local — data/projects.json e data/clients.json (seed) e,
//      quando o admin edita algo no navegador sem Supabase, o localStorage
//      (chaves ga-v2-projects / ga-v2-clients).
// Sem as chaves no .env.local, o site funciona só com o fallback local,
// sem quebrar o build.
//
// NOVO NESTA VERSÃO:
// - Projeto: status ("Em projeto" | "Em andamento" | "Concluído"),
//   areaM2 (m², opcional) e clientName (cliente vinculado, opcional).
// - Cliente: email (obrigatório — é o login dele) + user_id (vínculo com
//   o usuário do Supabase Auth). O login do cliente é feito em
//   src/lib/auth/client-auth.ts e as páginas são /clientes/login,
//   /clientes/me e /clientes/[id] (protegida). A senha antiga em texto
//   claro NÃO é mais usada: ficou só na coluna `password` do banco para
//   migração e não deve ser preenchida.
// - Fotos enviadas pelo /admin: com Supabase configurado e admin logado,
//   vão para o Storage (bucket `imagens`) e a galeria guarda só a URL
//   pública; sem Supabase, ficam como data URL (base64) no localStorage,
//   que tem limite de ~5 MB por origem.
//
// AINDA FALTA (passos manuais no painel do Supabase — ver supabase/schema.sql):
// - Rodar o schema.sql atualizado no SQL Editor.
// - Criar um usuário em Authentication > Users para cada cliente.
// - Vincular o user_id de cada usuário na tabela `clients`.
import { hasSupabase, supabase } from "./supabase";
import projectsSeed from "../../data/projects.json";
import clientsSeed from "../../data/clients.json";

export type ProjectStatus = "Em projeto" | "Em andamento" | "Concluído";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "Em projeto",
  "Em andamento",
  "Concluído",
];

export type Project = {
  id: string;
  slug: string;
  title: string;
  category: string; // Residencial | Comercial | Interiores
  location: string;
  year: number;
  description: string;
  cover: string; // URL da capa — hoje /img/... ou data URL, depois URL do Supabase Storage
  gallery: string[]; // URLs das fotos — uma por linha no formulário do /admin, ou data URLs de upload
  featured: boolean; // aparece na home?
  order: number;
  status?: ProjectStatus; // padrão: "Concluído" (normalizado em loadProjects)
  areaM2?: number; // área em m² (opcional)
  clientName?: string; // cliente vinculado ao projeto (opcional, texto livre)
  // Visibilidade pública: o projeto SÓ aparece no site público se
  // showPublic estiver marcado no /admin — independente do andamento
  // (status). Quem decide onde aparece é a Giovanna, marcando no admin:
  // showPublic = lista de projetos + página do projeto;
  // featured = também na home. Na Área do Cliente o projeto do cliente
  // aparece sempre, independente disso.
  showPublic?: boolean;
};

/** O projeto pode aparecer no site público (home, /projetos, página dele)? */
export function isPublicProject(p: Project): boolean {
  return p.showPublic === true;
}

export type Client = {
  id: string;
  name: string;
  project: string;
  driveUrl: string; // link da PASTA do Google Drive do cliente (abre em nova aba)
  email: string; // e-mail de login do cliente (Supabase Auth) — obrigatório
  user_id?: string; // UUID do usuário em auth.users — vínculo do login
  password?: string; // ANTIGO, não usar: senha em texto claro (só migração).
  // --- Andamento do projeto: informação PRIVADA, só o cliente vê na
  // Área do Cliente. Fica na linha do cliente (tabela sem leitura
  // pública) justamente para não vazar no site público — a tabela
  // projects tem leitura pública, então nada disso pode morar lá.
  stage?: string; // etapa atual (ex.: "Projeto executivo")
  progress?: number; // andamento em % (0–100) — barra na área do cliente
  currentWork?: string; // o que está sendo feito agora
  nextSteps?: string; // próximos passos
  forecast?: string; // previsão (ex.: "Entrega do executivo: 20/12")
  progressUpdatedAt?: string; // ISO — carimbado ao salvar no /admin
};

/** Etapas sugeridas do projeto (o campo aceita texto livre também). */
export const PROJECT_STAGES = [
  "Estudo preliminar",
  "Anteprojeto",
  "Projeto legal (aprovação na prefeitura)",
  "Projeto executivo",
  "Orçamentos e contratações",
  "Obra — fundação e estrutura",
  "Obra — alvenaria e instalações",
  "Obra — acabamentos",
  "Entrega e pós-obra",
];

export const seedProjects = projectsSeed as Project[];
export const seedClients = clientsSeed as Client[];

const PROJECTS_KEY = "ga-v2-projects";
const CLIENTS_KEY = "ga-v2-clients";

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

function normalizeProject(p: Project): Project {
  const status = p.status ?? "Concluído";
  return {
    ...p,
    status,
    areaM2: typeof p.areaM2 === "number" && !Number.isNaN(p.areaM2) ? p.areaM2 : undefined,
    clientName: p.clientName ?? "",
    // Dados antigos (sem o campo): mantém o comportamento anterior —
    // concluído aparecia no site. Depois que o admin salva, o valor
    // passa a ser explícito e quem manda é a marcação.
    showPublic: p.showPublic ?? status === "Concluído",
  };
}

function normalizeClient(c: Client): Client {
  const progress =
    typeof c.progress === "number" && !Number.isNaN(c.progress)
      ? Math.min(100, Math.max(0, Math.round(c.progress)))
      : undefined;
  return {
    ...c,
    email: (c.email ?? "").trim().toLowerCase(),
    user_id: c.user_id ? String(c.user_id) : undefined,
    stage: c.stage?.trim() || undefined,
    progress,
    currentWork: c.currentWork?.trim() || undefined,
    nextSteps: c.nextSteps?.trim() || undefined,
    forecast: c.forecast?.trim() || undefined,
    progressUpdatedAt: c.progressUpdatedAt || undefined,
  };
}

export function loadProjects(): Project[] {
  return [...readLocal<Project[]>(PROJECTS_KEY, seedProjects)]
    .map(normalizeProject)
    .sort((a, b) => a.order - b.order);
}
export function loadClients(): Client[] {
  return readLocal<Client[]>(CLIENTS_KEY, seedClients).map(normalizeClient);
}
export function saveProjects(projects: Project[]) {
  writeLocal(PROJECTS_KEY, projects);
}
export function saveClients(clients: Client[]) {
  writeLocal(CLIENTS_KEY, clients);
}
export function resetAll() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROJECTS_KEY);
  window.localStorage.removeItem(CLIENTS_KEY);
}

// ---------------------------------------------------------------------------
// Supabase — retorna null quando não configurado ou quando a consulta falha,
// para o chamador cair no fallback local (seed + localStorage).
// As colunas do banco usam os mesmos nomes dos tipos acima; "order",
// "areaM2", "clientName" e "driveUrl" são os nomes exatos das colunas
// (ver supabase/schema.sql). `areaM2` é numeric no Postgres, então pode
// voltar como string — normalizamos para number aqui.
// ---------------------------------------------------------------------------

function normalizeProjectRow(row: Record<string, unknown>): Project {
  return normalizeProject({
    id: String(row.id ?? ""),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    category: String(row.category ?? "Interiores"),
    location: String(row.location ?? ""),
    year: Number(row.year ?? 0),
    description: String(row.description ?? ""),
    cover: String(row.cover ?? ""),
    gallery: Array.isArray(row.gallery) ? (row.gallery as string[]) : [],
    featured: Boolean(row.featured),
    order: Number(row.order ?? 99),
    status: (row.status as ProjectStatus | undefined) ?? "Concluído",
    areaM2:
      row.areaM2 === null || row.areaM2 === undefined || row.areaM2 === ""
        ? undefined
        : Number(row.areaM2),
    clientName: String(row.clientName ?? ""),
    // undefined quando a coluna ainda não existe no banco — aí o
    // normalizeProject aplica o padrão dos dados antigos.
    showPublic: row.showPublic === undefined ? undefined : Boolean(row.showPublic),
  });
}

export function normalizeClientRow(row: Record<string, unknown>): Client {
  return normalizeClient({
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    project: String(row.project ?? ""),
    driveUrl: String(row.driveUrl ?? ""),
    email: String(row.email ?? ""),
    user_id: row.user_id ? String(row.user_id) : undefined,
    stage: row.stage ? String(row.stage) : undefined,
    progress:
      row.progress === null || row.progress === undefined || row.progress === ""
        ? undefined
        : Number(row.progress),
    currentWork: row.currentWork ? String(row.currentWork) : undefined,
    nextSteps: row.nextSteps ? String(row.nextSteps) : undefined,
    forecast: row.forecast ? String(row.forecast) : undefined,
    progressUpdatedAt: row.progressUpdatedAt ? String(row.progressUpdatedAt) : undefined,
  });
}

export async function fetchProjectsFromSupabase(): Promise<Project[] | null> {
  if (!hasSupabase || !supabase) return null;
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("order", { ascending: true });
  if (error || !data) return null;
  return (data as Record<string, unknown>[]).map(normalizeProjectRow);
}

export async function fetchClientsFromSupabase(): Promise<Client[] | null> {
  if (!hasSupabase || !supabase) return null;
  const { data, error } = await supabase.from("clients").select("*");
  if (error || !data) return null;
  return (data as Record<string, unknown>[]).map(normalizeClientRow);
}

/** Tenta o Supabase primeiro; se não estiver configurado ou falhar,
 *  usa o fallback local (seed + localStorage). */
export async function loadProjectsAsync(): Promise<Project[]> {
  const fromSupabase = await fetchProjectsFromSupabase();
  return fromSupabase ?? loadProjects();
}
export async function loadClientsAsync(): Promise<Client[]> {
  const fromSupabase = await fetchClientsFromSupabase();
  return fromSupabase ?? loadClients();
}

function projectToRow(p: Project): Record<string, unknown> {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    location: p.location,
    year: p.year,
    description: p.description,
    cover: p.cover,
    gallery: p.gallery,
    featured: p.featured,
    order: p.order,
    status: p.status ?? "Concluído",
    areaM2: p.areaM2 ?? null,
    clientName: p.clientName ?? "",
    showPublic: Boolean(p.showPublic),
  };
}
function clientToRow(c: Client): Record<string, unknown> {
  return {
    id: c.id,
    name: c.name,
    project: c.project,
    driveUrl: c.driveUrl,
    email: (c.email ?? "").trim().toLowerCase(),
    user_id: c.user_id || null,
    stage: c.stage?.trim() || null,
    progress:
      typeof c.progress === "number" && !Number.isNaN(c.progress)
        ? Math.min(100, Math.max(0, Math.round(c.progress)))
        : null,
    currentWork: c.currentWork?.trim() || null,
    nextSteps: c.nextSteps?.trim() || null,
    forecast: c.forecast?.trim() || null,
    progressUpdatedAt: c.progressUpdatedAt || null,
  };
}

/** Grava (insert ou update por id) no Supabase. Retorna false quando não
 *  configurado ou quando o banco recusa (ex.: sem login — a política RLS
 *  só permite escrita para usuário autenticado). */
export async function saveProjectToSupabase(p: Project): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from("projects").upsert(projectToRow(p), { onConflict: "id" });
  return !error;
}
export async function deleteProjectFromSupabase(id: string): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from("projects").delete().eq("id", id);
  return !error;
}
export async function saveClientToSupabase(c: Client): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from("clients").upsert(clientToRow(c), { onConflict: "id" });
  return !error;
}
export async function deleteClientFromSupabase(id: string): Promise<boolean> {
  if (!hasSupabase || !supabase) return false;
  const { error } = await supabase.from("clients").delete().eq("id", id);
  return !error;
}


export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Cores do selo de status — as mesmas do /admin e da página do projeto.
export const STATUS_STYLE: Record<ProjectStatus, { background: string; color: string }> = {
  "Em projeto": { background: "#b45309", color: "#fff" },
  "Em andamento": { background: "#1d4ed8", color: "#fff" },
  "Concluído": { background: "#15803d", color: "#fff" },
};

// Encontra o projeto vinculado a um cliente: primeiro pelo clientName do
// projeto (cadastrado no /admin), depois pelo título do projeto ser igual
// ao campo `project` do cliente. Retorna undefined quando não há vínculo
// (ex.: cliente cadastrado antes do projeto, ou só com link do Drive).
export function findLinkedProject(client: Client, projects: Project[]): Project | undefined {
  const name = client.name.trim().toLowerCase();
  const byClientName = projects.find(
    (p) => (p.clientName ?? "").trim().toLowerCase() === name
  );
  if (byClientName) return byClientName;
  return projects.find(
    (p) => p.title.trim().toLowerCase() === client.project.trim().toLowerCase()
  );
}
