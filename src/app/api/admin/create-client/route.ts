// POST /api/admin/create-client — cria o login (usuário do Supabase Auth)
// de um cliente direto pelo /admin, sem precisar abrir o painel do
// Supabase. O usuário já nasce confirmado (email_confirm) e a rota
// devolve o UID para o admin vincular em clients.user_id.
//
// Segurança:
// - Só roda no servidor, com a chave service_role (nunca vai ao navegador).
// - Quem chama precisa estar logado como admin: o token da sessão vai no
//   header Authorization e o e-mail é conferido contra ADMIN_EMAILS.
import { NextResponse } from "next/server";
import { supabaseAdmin, hasServiceRole } from "@/lib/supabase-admin";
import { isAdminEmail } from "@/lib/auth/admin-auth";

export async function POST(request: Request) {
  if (!hasServiceRole || !supabaseAdmin) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY não configurada. Pegue a chave em Settings > API (service_role) no painel do Supabase e coloque no .env.local (e nas Environment Variables da Vercel).",
      },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    return NextResponse.json(
      { error: "Você precisa estar logado como admin para criar o login do cliente." },
      { status: 401 }
    );
  }

  const { data: caller, error: callerError } = await supabaseAdmin.auth.getUser(token);
  if (callerError || !caller.user || !isAdminEmail(caller.user.email)) {
    return NextResponse.json(
      { error: "Acesso negado: só admin pode criar login de cliente." },
      { status: 403 }
    );
  }

  let email = "";
  let password = "";
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    email = (body.email ?? "").trim().toLowerCase();
    password = body.password ?? "";
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  if (!email || password.length < 6) {
    return NextResponse.json(
      { error: "Informe o e-mail do cliente e uma senha inicial com pelo menos 6 caracteres." },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    return NextResponse.json(
      {
        error:
          error?.message ??
          "Não consegui criar o login do cliente no Supabase.",
      },
      { status: 400 }
    );
  }

  return NextResponse.json({ userId: data.user.id, email: data.user.email });
}
