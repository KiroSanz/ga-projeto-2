"use client";

import { usePathname } from "next/navigation";

// Botão flutuante de WhatsApp — aparece em todo o site público (e na
// Área do Cliente), menos no /admin. A mensagem já vai preenchida:
// quem está na área do cliente é cliente, o resto é pedido de orçamento.
const WHATSAPP_NUMBER = "5515997925520"; // (15) 99792-5520

export default function WhatsAppButton() {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/admin")) return null;

  const message = pathname.startsWith("/clientes")
    ? "Olá! Sou cliente e preciso de ajuda com meu projeto."
    : "Olá! Vim pelo site e gostaria de um orçamento.";
  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Conversar no WhatsApp"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full text-white font-bold shadow-lg transition-transform hover:scale-105"
      style={{ background: "#25d366", padding: "14px" }}
    >
      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.2-.8l.4-.5c.1-.2.1-.3 0-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.5 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" />
      </svg>
      <span className="hidden sm:inline pr-2">Orçamento pelo WhatsApp</span>
    </a>
  );
}
