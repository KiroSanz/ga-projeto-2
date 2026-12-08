// Cliente Supabase — lê as chaves de .env.local (nunca commitar .env.local).
//
// NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY vêm de
// .env.local (copie .env.example para .env.local e preencha).
// Se alguma das duas estiver vazia/ausente, `supabase` é null e
// `hasSupabase` é false — o site continua funcionando com o seed JSON +
// localStorage, sem quebrar o build nem a página.
// Nenhuma chave real existe neste repositório: não invente valores aqui.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export const hasSupabase = Boolean(supabaseUrl && supabaseAnonKey);

// URL pública do projeto (só para exibir no admin quando configurado).
export const supabaseUrlPublic = supabaseUrl || "";

export const supabase: SupabaseClient | null = hasSupabase
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/** Faz upload de uma imagem para o bucket público `imagens` e devolve a URL pública.
 *  Retorna null quando o Supabase não está configurado ou o upload falha.
 *  O caminho inclui um prefixo por data + nome sanitizado, para não colidir.
 */
export async function uploadImageToStorage(file: File): Promise<string | null> {
  if (!supabase) return null;
  const safeName = file.name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .toLowerCase();
  const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from("imagens").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) return null;
  const { data } = supabase.storage.from("imagens").getPublicUrl(path);
  return data?.publicUrl ?? null;
}
