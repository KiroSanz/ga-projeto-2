// Autenticação do cliente — login com e-mail + senha via Supabase Auth.
//
// Fluxo (o que a Giovanna pediu):
//   1. O cliente entra em /clientes/login com o e-mail e a senha que o
//      escritório cadastrou para ele no Supabase (Authentication > Users).
//   2. Aqui buscamos a linha dele na tabela `clients` pelo `user_id`
//      (ou, como fallback, pelo e-mail) — é essa linha que diz qual é o
//      projeto dele e qual é a pasta dele no Drive.
//   3. Ele cai em /clientes/me, que mostra SÓ o projeto dele.
//   4. /clientes/[id] só abre quando o id é o dele (ou quando quem está
//      logado é admin).
//
// NUNCA guarde senha de cliente em texto claro na tabela `clients`:
// a senha vive só no Supabase Auth. A coluna `password` antiga ficou no
// banco só para migração e não é mais usada pelo site.
import { supabase } from "../supabase";
import type { Session, User } from "@supabase/supabase-js";
import { normalizeClientRow, type Client } from "../data";

export type ClientSession = {
  session: Session;
  user: User;
  client: Client | null;
};

/** Login do cliente com e-mail + senha (Supabase Auth). */
export async function signInClient(
  email: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  if (!supabase) return { session: null, error: "Supabase não configurado." };
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { session: null, error: "E-mail ou senha incorretos. Confira e tente de novo." };
  }
  return { session: data.session, error: null };
}

/** Logout do cliente. */
export async function signOutClient(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

/** Envia o e-mail de redefinição de senha do Supabase Auth. */
export async function requestClientPasswordReset(
  email: string
): Promise<{ error: string | null }> {
  if (!supabase) return { error: "Supabase não configurado." };
  const redirectTo =
    typeof window !== "undefined"
      ? `${window.location.origin}/clientes/login`
      : undefined;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) return { error: "Não consegui enviar o e-mail. Confira o e-mail digitado." };
  return { error: null };
}

/** Busca a linha do cliente vinculada ao usuário logado. */
export async function fetchClientForUser(user: User): Promise<Client | null> {
  if (!supabase) return null;
  // 1º: pelo user_id (o vínculo certo, feito no Supabase).
  const byUserId = await supabase
    .from("clients")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (byUserId.data) return normalizeClientRow(byUserId.data as Record<string, unknown>);
  // 2º: pelo e-mail (fallback, caso o user_id ainda não tenha sido vinculado).
  if (user.email) {
    const byEmail = await supabase
      .from("clients")
      .select("*")
      .eq("email", user.email.trim().toLowerCase())
      .maybeSingle();
    if (byEmail.data) return normalizeClientRow(byEmail.data as Record<string, unknown>);
  }
  return null;
}

/** Sessão atual + cliente vinculado (null quando não logado). */
export async function getClientSession(): Promise<ClientSession | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session) return null;
  const client = await fetchClientForUser(session.user);
  return { session, user: session.user, client };
}

/** Busca um cliente por id (respeita o RLS: só o dono ou o admin veem). */
export async function fetchClientById(id: string): Promise<Client | null> {
  if (!supabase) return null;
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  return normalizeClientRow(data as Record<string, unknown>);
}

/** true quando o usuário logado pode acessar o cliente `clientId`. */
export async function canAccessClient(
  user: User | null | undefined,
  clientId: string
): Promise<boolean> {
  if (!user) return false;
  const client = await fetchClientById(clientId);
  if (!client) return false;
  if (client.user_id) return client.user_id === user.id;
  if (client.email && user.email) {
    return client.email.trim().toLowerCase() === user.email.trim().toLowerCase();
  }
  return false;
}
