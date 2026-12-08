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
// - Cliente: password (opcional, SÓ PARA TESTE — ver aviso em
//   src/app/clientes/page.tsx; em produção use Supabase Auth).
// - Fotos enviadas pelo /admin: com Supabase configurado e admin logado,
//   vão para o Storage (bucket `imagens`) e a galeria guarda só a URL
//   pública; sem Supabase, ficam como data URL (base64) no localStorage,
//   que tem limite de ~5 MB por origem.
//
// AINDA FALTA (não feito nesta etapa):
// - Autenticação de cliente com Supabase Auth (a senha de cliente continua
//   sendo só de teste, em texto claro, com checagem no navegador).
// - Nunca guarde senha de cliente em texto claro em produção.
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
};

export type Client = {
  id: string;
  name: string;
  project: string;
  driveUrl: string; // link da PASTA do Google Drive do cliente (abre em nova aba)
  password?: string; // SÓ PARA TESTE: senha simples do cliente (texto claro). Não usar em produção.
};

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
  return {
    ...p,
    status: p.status ?? "Concluído",
    areaM2: typeof p.areaM2 === "number" && !Number.isNaN(p.areaM2) ? p.areaM2 : undefined,
    clientName: p.clientName ?? "",
  };
}

function normalizeClient(c: Client): Client {
  return { ...c, password: c.password ?? "" };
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
  });
}

function normalizeClientRow(row: Record<string, unknown>): Client {
  return normalizeClient({
    id: String(row.id ?? ""),
    name: String(row.name ?? ""),
    project: String(row.project ?? ""),
    driveUrl: String(row.driveUrl ?? ""),
    password: String(row.password ?? ""),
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
  };
}
function clientToRow(c: Client): Record<string, unknown> {
  return {
    id: c.id,
    name: c.name,
    project: c.project,
    driveUrl: c.driveUrl,
    password: c.password ?? "",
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
