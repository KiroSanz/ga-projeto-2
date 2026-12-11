"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { loadProjectsAsync, seedProjects, isPublicProject, type Project } from "@/lib/data";
import { ProjectCard } from "@/components/ProjectCard";

// Home — lê os projetos da MESMA fonte de dados do /projetos e do /admin.
// Adicionou um projeto no /admin (com "Aparece na home" marcado)? Ele cai aqui sozinho.
export default function Home() {
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  useEffect(() => { let alive = true; loadProjectsAsync().then((list) => { if (alive) setProjects(list); }); return () => { alive = false; }; }, []);

  const [formStatus, setFormStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  // Formulário de contato — igual ao site original: Formspree, endpoint
  // https://formspree.io/f/xvgkbkab, mesmos campos (nome, email, cidade,
  // celular, mensagem). Envio via fetch para não sair do site; em caso de
  // erro de rede, o formulário cai no POST normal do Formspree (action).
  async function handleContactSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormStatus("sending");
    try {
      const res = await fetch("https://formspree.io/f/xvgkbkab", {
        method: "POST",
        body: new FormData(e.currentTarget),
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Formspree recusou o envio");
      setFormStatus("sent");
      e.currentTarget.reset();
    } catch {
      setFormStatus("error");
    }
  }

  // Destaque na home só para projeto marcado para aparecer no site
  // (ver isPublicProject em data.ts).
  const featured = projects.filter((p) => p.featured && isPublicProject(p));

  return (
    <div>
      <section className="relative h-[420px]">
        <Image src="/img/hero.jpg" alt="Projeto de arquitetura — GA Arquitetura e Interiores" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white px-4" style={{ background: "rgba(43,33,28,0.45)" }}>
          <h1 className="text-3xl md:text-5xl font-bold max-w-2xl" style={{ fontFamily: "Poppins, sans-serif" }}>
            TRANSFORME SEU ESPAÇO COM EXCLUSIVIDADE
          </h1>
          <p className="mt-3 tracking-widest">SINGULARES E EFICIENTES</p>
          <Link href="/projetos" className="mt-6 px-6 py-3 rounded-full font-bold text-white" style={{ background: "#d56a40" }}>
            CONHEÇA NOSSOS PROJETOS
          </Link>
        </div>
      </section>

      <section id="portfolio" className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>Portfólio</h2>
        <p className="text-neutral-600 mt-1">Nesta seção você pode ver os nossos trabalhos e saber mais sobre eles!</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {featured.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
        <div className="text-center mt-8">
          <Link href="/projetos" className="font-bold underline" style={{ color: "#d56a40" }}>
            Ver todos os projetos →
          </Link>
        </div>
      </section>

      <section id="sobre" className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-8 items-center">
        <Image src="/img/giovanna.jpg" alt="Giovanna Albuquerque, arquiteta" width={600} height={750} sizes="(max-width: 768px) 100vw, 400px" className="w-full max-w-sm mx-auto rounded-xl object-cover" loading="lazy" />
        <div>
          <h2 className="text-3xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>Sobre mim</h2>
          <p className="mt-3">
            Giovanna Albuquerque, <strong>Arquiteta e Urbanista, formada pela Universidade de Sorocaba (UNISO).</strong>
          </p>
          <p className="mt-3">
            A minha paixão pela arquitetura surgiu da busca por soluções criativas que promovam acessibilidade e
            bem-estar, impactando positivamente a vida das pessoas. Assim surgiu a <strong>GA Arquitetura e Interiores</strong>,
            um espaço para transformar sonhos em realidade e criar ambientes que contam histórias e geram afetos.
          </p>
        </div>
      </section>

      {/* Contato — igual ao site original (id="formulario") */}
      <section id="formulario" className="py-20 px-4" style={{ background: "#ece9e0" }}>
        <div className="max-w-xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-10" style={{ fontFamily: "Poppins, sans-serif", color: "#d56a40" }}>
            RECEBA SEU ORÇAMENTO
          </h2>
          {formStatus === "sent" ? (
            <p className="text-center font-bold p-6 rounded-lg bg-white" style={{ color: "#15803d" }}>
              Mensagem enviada! A Giovanna vai responder em breve.
            </p>
          ) : (
            <form action="https://formspree.io/f/xvgkbkab" method="POST" id="contact-form" onSubmit={handleContactSubmit}>
              <input type="hidden" name="_subject" value="Novo orçamento — site GA Arquitetura" />
              <div className="mb-5">
                <label htmlFor="nome" className="block mb-1">Nome completo:</label>
                <input type="text" name="nome" id="nome" required className="w-full p-3 border border-neutral-300 rounded-md bg-white" />
              </div>
              <div className="mb-5">
                <label htmlFor="email" className="block mb-1">E-mail:</label>
                <input type="email" name="email" id="email" required className="w-full p-3 border border-neutral-300 rounded-md bg-white" />
              </div>
              <div className="mb-5">
                <label htmlFor="cidade" className="block mb-1">Cidade:</label>
                <input type="text" name="cidade" id="cidade" required className="w-full p-3 border border-neutral-300 rounded-md bg-white" />
              </div>
              <div className="mb-5">
                <label htmlFor="celular" className="block mb-1">Celular:</label>
                <input type="tel" name="celular" id="celular" className="w-full p-3 border border-neutral-300 rounded-md bg-white" />
              </div>
              <div className="mb-5">
                <label htmlFor="mensagem" className="block mb-1">Mensagem:</label>
                <textarea name="mensagem" id="mensagem" required rows={4} className="w-full p-3 border border-neutral-300 rounded-md bg-white" />
              </div>
              {formStatus === "error" && (
                <p className="mb-4 font-bold" style={{ color: "#b91c1c" }}>
                  Não foi possível enviar. Tente de novo ou fale pelo WhatsApp (15) 99792-5520.
                </p>
              )}
              <button type="submit" disabled={formStatus === "sending"} className="w-full py-4 rounded-md font-bold text-white disabled:opacity-60" style={{ background: "#d56a40" }}>
                {formStatus === "sending" ? "ENVIANDO..." : "ENVIAR"}
              </button>
            </form>
          )}
          <p className="text-center mt-6">
            Prefere falar direto?{" "}
            <a href="https://api.whatsapp.com/send?phone=5515997925520" target="_blank" rel="noreferrer" className="font-bold underline" style={{ color: "#d56a40" }}>
              WhatsApp (15) 99792-5520
            </a>{" "}
            ou{" "}
            <a href="https://www.instagram.com/arqgiovannalbuquerque/" target="_blank" rel="noreferrer" className="font-bold underline" style={{ color: "#d56a40" }}>
              @arqgiovannalbuquerque
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
