// Cliente Supabase de SERVIDOR (service_role) — SÓ pode ser importado
// por rotas de API (src/app/api/**), NUNCA por componentes do navegador.
//
// A chave SUPABASE_SERVICE_ROLE_KEY fica em .env.local (sem NEXT_PUBLIC_),
// nunca vai para o navegador nem para o GitHub. Ela ignora o RLS e pode
// criar usuários no Supabase Auth — é o que permite cadastrar o login do
// cliente direto pelo /admin, sem abrir o painel do Supabase.
//
// Onde pegar a chave: painel do Supabase > Settings > API >
// "service_role" (secret). Na Vercel, cadastre a mesma variável nas
// Environment Variables do projeto.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

export const hasServiceRole = Boolean(supabaseUrl && serviceRoleKey);

export const supabaseAdmin: SupabaseClient | null = hasServiceRole
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;
