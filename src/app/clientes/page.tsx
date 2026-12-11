"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getClientSession } from "@/lib/auth/client-auth";
import { isAdminEmail } from "@/lib/auth/admin-auth";

// Área do Cliente — tela de boas-vindas.
// A lista de clientes NÃO aparece mais aqui: cada cliente só vê o
// próprio projeto, depois de logar com e-mail + senha em /clientes/login.
// Se já estiver logado, vai direto para /clientes/me — ou para o /admin,
// se quem está logado é admin.
export default function ClientesPage() {
  const router = useRouter();

  useEffect(() => {
    let alive = true;
    getClientSession().then((s) => {
      if (!alive || !s) return;
      router.replace(isAdminEmail(s.user.email) ? "/admin" : "/clientes/me");
    });
    return () => {
      alive = false;
    };
  }, [router]);

  return (
    <div>
      <section className="px-4 py-12 md:py-16 text-white" style={{ background: "#2b211c" }}>
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "#e8a07e" }}>
            GA Arquitetura e Interiores
          </p>
          <h1 className="text-3xl md:text-5xl font-bold mt-3" style={{ fontFamily: "Poppins, sans-serif" }}>
            Área do Cliente
          </h1>
          <p className="mt-4 text-neutral-200 max-w-2xl mx-auto">
            Aqui você acompanha o seu projeto e acessa a sua pasta no Google Drive,
            onde ficam os arquivos sempre atualizados: plantas, DWG, PDFs e renders.
          </p>
          <Link
            href="/clientes/login"
            className="inline-block mt-6 px-8 py-3 rounded-full font-bold text-white"
            style={{ background: "#d56a40" }}
          >
            Entrar na minha área →
          </Link>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 -mt-6">
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { n: "1", title: "Entre com seu e-mail", text: "Use o e-mail e a senha que o escritório passou para você." },
            { n: "2", title: "Veja só o seu projeto", text: "Cada login mostra apenas o projeto daquele cliente — nada de lista de outros clientes." },
            { n: "3", title: "Arquivos sempre atualizados", text: "Tudo que o escritório mexer no Drive — DWG, PDF, renders — já aparece para você, sem precisar avisar." },
          ].map((s) => (
            <div key={s.n} className="bg-white rounded-xl shadow p-5">
              <span
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-white font-bold"
                style={{ background: "#d56a40" }}
              >
                {s.n}
              </span>
              <h2 className="font-bold mt-3" style={{ fontFamily: "Poppins, sans-serif" }}>{s.title}</h2>
              <p className="text-sm text-neutral-600 mt-1">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 py-10">
        <div className="bg-white rounded-xl shadow p-5 text-sm text-neutral-600">
          <h2 className="font-bold text-base" style={{ fontFamily: "Poppins, sans-serif" }}>
            Ainda não tem acesso?
          </h2>
          <p className="mt-1">
            Fale com o escritório pelo WhatsApp (15) 99792-5520 ou pelo Instagram @arqgiovannalbuquerque
            e informe seu nome e o projeto — a gente confere o seu acesso.
          </p>
          <p className="text-xs text-neutral-500 mt-4">
            Esqueceu a senha? Na tela de login, clique em “Esqueci minha senha” para receber o link de redefinição por e-mail.
          </p>
        </div>
      </section>
    </div>
  );
}
