"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInClient, requestClientPasswordReset } from "@/lib/auth/client-auth";
import { isAdminEmail } from "@/lib/auth/admin-auth";

const inputCls = "w-full px-3 py-2 rounded-lg border bg-white";

// Tela de login do cliente — e-mail + senha (Supabase Auth).
// O useSearchParams precisa ficar dentro de um <Suspense> no Next.js,
// senão o build falha — por isso o conteúdo está em LoginConteudo.
function LoginConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/clientes/me";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    const { session, error: loginError } = await signInClient(email, password);
    setBusy(false);
    if (loginError || !session) {
      setError(loginError ?? "Não consegui entrar. Confira o e-mail e a senha.");
      return;
    }
    // Admin que entra pela Área do Cliente vai direto para o painel —
    // sem cair no aviso de "conta não vinculada". Se o destino era uma
    // página específica (ex.: ver um cliente), respeita o destino.
    const genericNext = next === "/clientes/me" || next === "/clientes";
    if (isAdminEmail(session.user.email) && genericNext) {
      router.replace("/admin");
      return;
    }
    router.replace(next.startsWith("/") ? next : "/clientes/me");
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setError("Digite seu e-mail no campo acima e clique de novo em “Esqueci minha senha”.");
      return;
    }
    setResetBusy(true);
    setError("");
    setInfo("");
    const { error: resetError } = await requestClientPasswordReset(email);
    setResetBusy(false);
    if (resetError) {
      setError(resetError);
      return;
    }
    setInfo("Enviamos um link de redefinição para o seu e-mail. Confira a caixa de entrada (e o spam).");
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#f6f2ea" }}>
      <div className="bg-white rounded-xl shadow p-6 w-full max-w-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo.png" alt="GA Arquitetura e Interiores" className="h-12 w-auto" />
        <h1 className="text-2xl font-bold mt-4" style={{ fontFamily: "Poppins, sans-serif" }}>
          Entrar na Área do Cliente
        </h1>
        <p className="text-sm text-neutral-600 mt-1">
          Entre com o e-mail e a senha que o escritório passou para você.
          Você vai ver só o seu projeto.
        </p>
        <form onSubmit={handleLogin} className="grid gap-3 mt-5">
          <input
            className={inputCls}
            type="email"
            required
            placeholder="Seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            className={inputCls}
            type="password"
            required
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {error && <p className="text-sm text-red-700 font-semibold">{error}</p>}
          {info && <p className="text-sm text-green-700 font-semibold">{info}</p>}
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 rounded-full font-bold text-white"
            style={{ background: "#d56a40" }}
          >
            {busy ? "Entrando…" : "Entrar"}
          </button>
        </form>
        <button
          type="button"
          onClick={handleForgotPassword}
          disabled={resetBusy}
          className="w-full mt-3 font-bold underline text-sm"
          style={{ color: "#d56a40" }}
        >
          {resetBusy ? "Enviando…" : "Esqueci minha senha"}
        </button>
        <p className="text-center mt-4 text-sm">
          <Link href="/clientes" className="font-bold underline" style={{ color: "#d56a40" }}>
            ← Voltar para a Área do Cliente
          </Link>
        </p>
        <p className="text-xs text-neutral-500 mt-4 text-center">
          Ainda não tem acesso? Fale com o escritório pelo WhatsApp (15) 99792-5520.
        </p>
      </div>
    </div>
  );
}

export default function ClienteLoginPage() {
  return (
    <Suspense fallback={<p className="max-w-md mx-auto px-4 py-12">Carregando…</p>}>
      <LoginConteudo />
    </Suspense>
  );
}
