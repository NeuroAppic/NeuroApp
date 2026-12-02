/**
 * Tipos de arquivo aceitos na Biblioteca e conferência do conteúdo.
 *
 * Três camadas: (1) o navegador avisa antes de enviar; (2) o bucket do
 * Supabase recusa tipo e tamanho fora da lista; (3) o servidor lê os
 * primeiros bytes e confere a assinatura do formato — um .pdf que na verdade
 * é HTML ou um executável é apagado e recusado.
 * Nunca aceitamos HTML, JavaScript, SVG ou executáveis.
 */

export type LibraryUploadTarget = "activity-file" | "media-audio" | "media-cover";

type Signature = "pdf" | "ole" | "zip" | "jpeg" | "png" | "webp" | "mp3" | "mp4" | "wav" | "ogg";

interface FileType {
  ext: string;
  mimes: string[];
  /** MIME registrado (normalizado). */
  mime: string;
  signature: Signature;
  label: string;
}

const T = (ext: string, mime: string, signature: Signature, label: string, extra: string[] = []): FileType => ({
  ext,
  mime,
  mimes: [mime, ...extra],
  signature,
  label,
});

export const ACTIVITY_FILE_TYPES: FileType[] = [
  T("pdf", "application/pdf", "pdf", "PDF"),
  T("doc", "application/msword", "ole", "Word"),
  T("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "zip", "Word"),
  T("ppt", "application/vnd.ms-powerpoint", "ole", "PowerPoint"),
  T("pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "zip", "PowerPoint"),
  T("jpg", "image/jpeg", "jpeg", "Imagem", ["image/jpg"]),
  T("jpeg", "image/jpeg", "jpeg", "Imagem", ["image/jpg"]),
  T("png", "image/png", "png", "Imagem"),
];

export const AUDIO_FILE_TYPES: FileType[] = [
  T("mp3", "audio/mpeg", "mp3", "MP3", ["audio/mp3"]),
  T("m4a", "audio/mp4", "mp4", "M4A", ["audio/x-m4a", "audio/m4a", "audio/aac"]),
  T("wav", "audio/wav", "wav", "WAV", ["audio/x-wav", "audio/wave"]),
  T("ogg", "audio/ogg", "ogg", "OGG", ["application/ogg"]),
];

export const COVER_FILE_TYPES: FileType[] = [
  T("jpg", "image/jpeg", "jpeg", "JPG", ["image/jpg"]),
  T("jpeg", "image/jpeg", "jpeg", "JPG", ["image/jpg"]),
  T("png", "image/png", "png", "PNG"),
  T("webp", "image/webp", "webp", "WEBP"),
];

export const UPLOAD_RULES: Record<
  LibraryUploadTarget,
  { bucket: "library-files" | "library-audio" | "library-covers"; types: FileType[]; maxBytes: number; accept: string }
> = {
  "activity-file": {
    bucket: "library-files",
    types: ACTIVITY_FILE_TYPES,
    maxBytes: 20 * 1024 * 1024,
    accept: ".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png",
  },
  "media-audio": { bucket: "library-audio", types: AUDIO_FILE_TYPES, maxBytes: 30 * 1024 * 1024, accept: ".mp3,.m4a,.wav,.ogg" },
  "media-cover": { bucket: "library-covers", types: COVER_FILE_TYPES, maxBytes: 5 * 1024 * 1024, accept: ".jpg,.jpeg,.png,.webp" },
};

export function extensionOf(fileName: string): string {
  const match = /\.([A-Za-z0-9]{2,5})$/.exec(fileName.trim());
  return match ? match[1]!.toLowerCase() : "";
}

export type FileCheck = { ok: true; type: FileType } | { ok: false; message: string };

/** Conferência do nome, tipo declarado e tamanho (antes de enviar e no servidor). */
export function checkFileMeta(target: LibraryUploadTarget, file: { name: string; type: string; size: number }): FileCheck {
  const rules = UPLOAD_RULES[target];
  const ext = extensionOf(file.name);
  const type = rules.types.find((t) => t.ext === ext);
  if (!type) return { ok: false, message: `Formato não aceito. Use: ${rules.accept.replaceAll(",", ", ")}.` };
  // Alguns navegadores não informam o tipo; nesse caso vale a extensão + assinatura.
  if (file.type && !type.mimes.includes(file.type.toLowerCase())) {
    return { ok: false, message: "O tipo do arquivo não corresponde à extensão." };
  }
  if (file.size <= 0) return { ok: false, message: "O arquivo está vazio." };
  if (file.size > rules.maxBytes) {
    return { ok: false, message: `Arquivo grande demais (máximo ${Math.round(rules.maxBytes / 1024 / 1024)} MB).` };
  }
  return { ok: true, type };
}

const ascii = (bytes: Uint8Array, start: number, text: string) =>
  [...text].every((ch, i) => bytes[start + i] === ch.charCodeAt(0));

/** Confere a assinatura binária do formato nos primeiros bytes do arquivo. */
export function matchesSignature(signature: Signature, bytes: Uint8Array): boolean {
  switch (signature) {
    case "pdf":
      return ascii(bytes, 0, "%PDF-");
    case "ole":
      return [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1].every((b, i) => bytes[i] === b);
    case "zip":
      return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
    case "jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "png":
      return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b);
    case "webp":
      return ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WEBP");
    case "wav":
      return ascii(bytes, 0, "RIFF") && ascii(bytes, 8, "WAVE");
    case "ogg":
      return ascii(bytes, 0, "OggS");
    case "mp4":
      return ascii(bytes, 4, "ftyp");
    case "mp3":
      return ascii(bytes, 0, "ID3") || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0);
  }
}

/** Nome exibido para download: sem barras, controles ou espaços nas pontas. */
export function safeDisplayName(name: string): string {
  const cleaned = name
    .replace(/[\\/]/g, "-")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 200);
  return cleaned || "arquivo";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
