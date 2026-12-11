import type { Client } from "@/lib/data";

// Cartão "Andamento do seu projeto" — informação PRIVADA da Área do
// Cliente (etapa, %, o que está sendo feito, próximos passos, previsão).
// Só aparece quando o admin preencheu algo no /admin > Clientes, e nunca
// aparece no site público: os dados moram na linha do cliente, que não
// tem leitura pública no Supabase.
export default function ClientProgress({ client }: { client: Client }) {
  const hasInfo = Boolean(
    client.stage ||
      typeof client.progress === "number" ||
      client.currentWork ||
      client.nextSteps ||
      client.forecast
  );
  if (!hasInfo) return null;

  const updatedAt = client.progressUpdatedAt
    ? new Date(client.progressUpdatedAt).toLocaleDateString("pt-BR")
    : null;

  return (
    <section className="rounded-xl shadow p-6 mt-8 bg-white border border-neutral-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
          Andamento do seu projeto
        </h2>
        <span className="text-xs text-neutral-500">🔒 Só você vê estas informações</span>
      </div>

      {client.stage && (
        <p className="mt-4">
          <span className="text-sm text-neutral-600">Etapa atual: </span>
          <span
            className="text-sm font-bold px-3 py-1 rounded-full text-white"
            style={{ background: "#d56a40" }}
          >
            {client.stage}
          </span>
        </p>
      )}

      {typeof client.progress === "number" && (
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Progresso</span>
            <span className="font-bold" style={{ color: "#d56a40" }}>
              {client.progress}%
            </span>
          </div>
          <div className="h-3 rounded-full bg-neutral-200 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${client.progress}%`, background: "#d56a40" }}
            />
          </div>
        </div>
      )}

      {client.currentWork && (
        <div className="mt-5">
          <h3 className="font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
            O que está sendo feito agora
          </h3>
          <p className="text-neutral-700 mt-1 whitespace-pre-line">{client.currentWork}</p>
        </div>
      )}

      {client.nextSteps && (
        <div className="mt-5">
          <h3 className="font-bold" style={{ fontFamily: "Poppins, sans-serif" }}>
            Próximos passos
          </h3>
          <p className="text-neutral-700 mt-1 whitespace-pre-line">{client.nextSteps}</p>
        </div>
      )}

      {client.forecast && (
        <p className="mt-5 text-neutral-700">
          <strong>Previsão:</strong> {client.forecast}
        </p>
      )}

      {updatedAt && (
        <p className="text-xs text-neutral-500 mt-5">Atualizado em {updatedAt}</p>
      )}
    </section>
  );
}
