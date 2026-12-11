// Verificação de admin — quem pode entrar no /admin.
//
// O /admin já pede login via Supabase Auth (ver src/app/admin/page.tsx).
// Só que login sozinho não basta: qualquer usuário autenticado conseguiria
// entrar. Por isso, depois do login, conferimos se o e-mail da sessão está
// nesta lista. Se não estiver, o /admin mostra "Acesso negado".
//
// COMO ADICIONAR OUTRO ADMIN:
//   1. Crie o usuário dele no Supabase (Authentication > Users).
//   2. Acrescente o e-mail dele nesta lista.
//   3. Faça o deploy de novo (Vercel) — a lista vive no código.
//   4. Se ele também precisar ler/escrever no banco, acrescente o e-mail
//      nas policies de admin em supabase/schema.sql e rode o SQL de novo.
export const ADMIN_EMAILS: string[] = [
  "snhodeicaro@gmail.com",
  "giovanna.arquitetando@gmail.com",
];

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

/** true quando o e-mail está na lista de admins. */
export function isAdminEmail(email: string | null | undefined): boolean {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return ADMIN_EMAILS.map(normalizeEmail).includes(normalized);
}

/** true quando a sessão é de um admin autorizado. */
export function isAuthorizedAdmin(
  session: { user?: { email?: string | null } | null } | null | undefined
): boolean {
  if (!session?.user) return false;
  return isAdminEmail(session.user.email);
}

/** Retorna os dados do usuário quando ele é admin autorizado, senão null. */
export function getAdminUser(
  session: { user?: { email?: string | null; id?: string } | null } | null | undefined
): { email: string; id?: string } | null {
  if (!session?.user || !isAuthorizedAdmin(session)) return null;
  return { email: normalizeEmail(session.user.email), id: session.user.id };
}
