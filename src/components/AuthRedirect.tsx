"use client";

import { useEffect } from "react";

// O link do e-mail de redefinição de senha do Supabase volta para a
// página inicial (Site URL) com o token na URL — e na home não há
// nenhum formulário para trocar a senha. Este componente intercepta
// esse retorno e leva para /redefinir-senha, mantendo o token na URL
// para a página trocar a sessão. Vale para o admin e para o cliente
// (os dois usam o mesmo e-mail de redefinição). Cobre os 3 formatos
// de link do Supabase: token no #hash (implicit), ?code= (PKCE) e
// ?token_hash= (link gerado no painel).
function isRecoveryUrl() {
  if (typeof window === "undefined") return false;
  const h = window.location.hash || "";
  const q = window.location.search || "";
  return (
    h.includes("type=recovery") ||
    q.includes("type=recovery") ||
    q.includes("token_hash=") ||
    q.includes("code=")
  );
}

export function AuthRedirect() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.pathname === "/redefinir-senha") return;
    if (isRecoveryUrl()) {
      window.location.replace(
        `/redefinir-senha${window.location.search}${window.location.hash}`
      );
    }
  }, []);
  return null;
}
