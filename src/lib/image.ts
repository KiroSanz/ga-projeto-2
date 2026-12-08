// Compressão de imagem no navegador, antes do upload.
//
// O admin comprime cada foto automaticamente: redimensiona para no máximo
// 1600 px no lado maior e salva como JPEG com qualidade 0.82. Uma foto de
// celular de 5 MB vira ~300-600 KB, sem perda visível na tela do site.
// Isso vale tanto para o upload ao Supabase Storage quanto para o modo
// local (data URL) — ou seja, o usuário não precisa comprimir nada à mão.
export async function compressImage(file: File): Promise<File> {
  // GIF/PNG com transparência e arquivos já pequenos: não mexe.
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (file.size <= 300 * 1024) return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const MAX = 1600;
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.82)
  );
  if (!blob) return file;
  const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]+/g, "-") || "foto";
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}
