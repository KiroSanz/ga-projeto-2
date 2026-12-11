"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

// Página para onde o link do e-mail de redefinição de senha leva.
// O Supabase reconhece a sessão de recuperação pelo token no #hash da
// URL (o AuthRedirect, no layout, traz o usuário para cá). Aqui ele
// define a nova senha com updateUser — sem ela, o link só caía na home
// e não havia onde trocar a senha.
export default function RedefinirSenhaPage() {
  const [status, setStatus] = useState<"checking" | "ready" | "no-session" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    async function check() {
      if (!supabase) {
        if (alive) setStatus("no-session");
        return;
      }
      // O link de redefinição chega em 3 formatos, dependendo de como foi
      // gerado: token no #hash (e-mail, fluxo implicit), ?code= (PKCE) ou
      // ?token_hash= (link gerado no painel do Supabase). Cada um precisa
      // ser trocado por uma sessão antes de pedir a senha nova.
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      if (code) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (alive) setStatus(!error && data.session ? "ready" : "no-session");
        return;
      }
      if (tokenHash && type === "recovery") {
        const { data, error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        if (alive) setStatus(!error && data.session ? "ready" : "no-session");
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (alive) setStatus(data.session ? "ready" : "no-session");
    }
    check();
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setError("Não consegui trocar a senha. Peça um novo e-mail de redefinição e tente de novo.");
      return;
    }
    setStatus("done");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "#f6f2ea" }}>
      <div className="bg-white rounded-xl shadow p-6 w-full max-w-md">
        <h1 className="text-2xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
          Definir nova senha
        </h1>

        {status === "checking" && (
          <p className="text-sm text-neutral-600 mt-3">Verificando o link de redefinição…</p>
        )}

        {status === "no-session" && (
          <div>
            <p className="text-sm text-neutral-600 mt-3">
              Este link expirou ou já foi usado. Peça um novo e-mail de redefinição de senha e
              abra o link que chegar.
            </p>
            <p className="mt-4 text-sm">
              <Link href="/admin" className="font-bold underline" style={{ color: "#d56a40" }}>
                Voltar para o login do admin
              </Link>
              {" — "}
              <Link href="/clientes/login" className="font-bold underline" style={{ color: "#d56a40" }}>
                ou para o login do cliente
              </Link>
            </p>
          </div>
        )}

        {status === "ready" && (
          <form onSubmit={submit} className="grid gap-3 mt-5">
            <input
              className="w-full px-3 py-2 rounded-lg border bg-white"
              type="password"
              required
              placeholder="Nova senha (mín. 6 caracteres)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
            <input
              className="w-full px-3 py-2 rounded-lg border bg-white"
              type="password"
              required
              placeholder="Repita a nova senha"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
            {error && <p className="text-sm text-red-700 font-semibold">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-full font-bold text-white"
              style={{ background: "#d56a40" }}
            >
              {busy ? "Salvando…" : "Salvar nova senha"}
            </button>
          </form>
        )}

        {status === "done" && (
          <div>
            <p className="mt-3 p-3 rounded-lg bg-green-100 font-semibold text-sm">
              ✅ Senha trocada! Agora entre com o e-mail e a senha nova.
            </p>
            <p className="mt-4 text-sm">
              <Link href="/admin" className="font-bold underline" style={{ color: "#d56a40" }}>
                Ir para o login do admin
              </Link>
              {" — "}
              <Link href="/clientes/login" className="font-bold underline" style={{ color: "#d56a40" }}>
                ou para o login do cliente
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
