"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { loadProjectsAsync, seedProjects, isPublicProject, type Project } from "@/lib/data";
import { ProjectCard } from "@/components/ProjectCard";

// Home no estilo do site original: hero de tela cheia com a foto
// escurecida, Portfólio e Sobre sobre o fundo creme e o formulário
// de orçamento no fim. Por trás, os projetos continuam vindo do
// Supabase/admin, com a mesma regra de visibilidade de sempre.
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
      {/* Hero de tela cheia, como o original */}
      <section className="relative flex h-screen min-h-[560px] items-center justify-center px-5 pb-20 pt-[150px] text-center md:pb-0 md:pt-20">
        <Image src="/img/hero.jpg" alt="Projeto de arquitetura — GA Arquitetura e Interiores" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-black/40" />
        <div className="relative text-[#fffcf4]">
          <h1
            className="mx-auto max-w-3xl text-[clamp(1.5rem,6vw,2.5rem)] font-bold uppercase leading-snug [text-shadow:2px_2px_10px_rgba(0,0,0,0.8)]"
          >
            Transforme seu espaço com exclusividade
          </h1>
          <p className="mt-3 text-[clamp(1rem,4vw,1.4rem)] uppercase [text-shadow:2px_2px_10px_rgba(0,0,0,0.8)]">
            Singulares e eficientes
          </p>
          <Link
            href="/projetos"
            className="mt-6 inline-block rounded-[4px] bg-[#d56a40] px-6 py-3 text-base font-medium uppercase text-[#ece9e0] transition-all duration-[400ms] hover:-translate-y-[2px] hover:bg-[#d56a59]"
          >
            Conheça nossos projetos
          </Link>
        </div>
      </section>

      {/* Portfólio — título terracota centrado e grade de fotos */}
      <section id="portfolio" className="scroll-mt-20 px-[5%] py-20 text-center">
        <h2 className="text-[2.5rem] font-bold leading-tight text-[#d56a40]">Portfólio</h2>
        <p className="mt-2 text-[1.1rem]">
          Nesta sessão você poderá ver os meus trabalhos e saber mais sobre eles!
        </p>
        <div className="mx-auto mt-12 grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8 text-left">
          {featured.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
        <Link
          href="/projetos"
          className="mt-12 inline-block rounded-[5px] bg-[#d56a40] px-[30px] py-3 font-semibold text-[#ece9e0] transition-colors duration-[400ms] hover:bg-[#d56a59]"
        >
          Mais Projetos →
        </Link>
      </section>

      {/* Sobre — cartão creme com sombra difusa, texto à esquerda e foto à direita */}
      <section id="sobre" className="scroll-mt-20 px-[5%] py-20">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center rounded-[15px] shadow-[0_0_35px_#dad1ba] lg:flex-row">
          <div className="flex-1 px-5 py-10 lg:p-[50px]">
            <h2 className="mb-[30px] text-center text-[1.8rem] font-bold uppercase leading-tight text-[#d56a40] lg:text-left lg:text-[2.2rem]">
              Sobre mim
            </h2>
            <p className="text-justify text-[1.1rem]">
              Giovanna Albuquerque, <strong>Arquiteta e Urbanista, formada pela Universidade de Sorocaba (UNISO).</strong>
            </p>
            <p className="mt-4 text-justify text-[1.1rem]">
              A minha paixão pela arquitetura surgiu da busca por soluções criativas que promovam acessibilidade e
              bem-estar, impactando positivamente a vida das pessoas. Assim surgiu a <strong>GA Arquitetura e Interiores</strong>,
              um espaço para transformar sonhos em realidade e criar ambientes que contam histórias e geram afetos.
            </p>
          </div>
          <div className="flex flex-1 justify-center p-[30px]">
            <Image
              src="/img/giovanna.jpg"
              alt="Giovanna Albuquerque, arquiteta"
              width={600}
              height={750}
              sizes="(max-width: 1024px) 100vw, 400px"
              className="w-full max-w-[400px] rounded-[8px] object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Contato — igual ao site original (id="formulario") */}
      <section id="formulario" className="scroll-mt-20 px-[5%] py-20">
        <h2 className="mb-10 text-center text-[2.5rem] font-bold uppercase leading-tight text-[#d56a40]">
          Receba seu orçamento
        </h2>
        <div className="mx-auto max-w-[600px]">
          {formStatus === "sent" ? (
            <p className="rounded-[5px] bg-white p-6 text-center font-bold" style={{ color: "#15803d" }}>
              Mensagem enviada! A Giovanna vai responder em breve.
            </p>
          ) : (
            <form action="https://formspree.io/f/xvgkbkab" method="POST" id="contact-form" onSubmit={handleContactSubmit}>
              <input type="hidden" name="_subject" value="Novo orçamento — site GA Arquitetura" />
              <div className="mb-5">
                <label htmlFor="nome" className="mb-1 block">Nome completo:</label>
                <input type="text" name="nome" id="nome" required className="w-full rounded-[5px] border border-[#ccc] bg-white p-3" />
              </div>
              <div className="mb-5">
                <label htmlFor="email" className="mb-1 block">E-mail:</label>
                <input type="email" name="email" id="email" required className="w-full rounded-[5px] border border-[#ccc] bg-white p-3" />
              </div>
              <div className="mb-5">
                <label htmlFor="cidade" className="mb-1 block">Cidade:</label>
                <input type="text" name="cidade" id="cidade" required className="w-full rounded-[5px] border border-[#ccc] bg-white p-3" />
              </div>
              <div className="mb-5">
                <label htmlFor="celular" className="mb-1 block">Celular:</label>
                <input type="tel" name="celular" id="celular" className="w-full rounded-[5px] border border-[#ccc] bg-white p-3" />
              </div>
              <div className="mb-5">
                <label htmlFor="mensagem" className="mb-1 block">Mensagem:</label>
                <textarea name="mensagem" id="mensagem" required rows={4} className="w-full rounded-[5px] border border-[#ccc] bg-white p-3" />
              </div>
              {formStatus === "error" && (
                <p className="mb-4 font-bold" style={{ color: "#b91c1c" }}>
                  Não foi possível enviar. Tente de novo ou fale pelo WhatsApp (15) 99792-5520.
                </p>
              )}
              <button
                type="submit"
                disabled={formStatus === "sending"}
                className="w-full rounded-[5px] bg-[#d56a40] p-[15px] font-semibold uppercase text-white transition-colors duration-[400ms] hover:bg-[#d56a59] disabled:opacity-60"
              >
                {formStatus === "sending" ? "Enviando..." : "Enviar"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
