// @vitest-environment node
/**
 * Biblioteca: links do YouTube e conferência de arquivos (sem rede).
 */
import { describe, expect, it } from "vitest";
import { parseDuration, formatDuration } from "@/lib/library/catalog";
import { checkFileMeta, matchesSignature, safeDisplayName } from "@/lib/library/files";
import { parseYouTubeUrl, youTubeEmbedUrl, youTubeThumbnailUrl } from "@/lib/library/youtube";

const ID = "dQw4w9WgXcQ";
const LIST = "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG";

describe("links do YouTube", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, "video", ID],
    [`https://youtube.com/watch?v=${ID}&t=42s`, "video", ID],
    [`https://m.youtube.com/watch?v=${ID}`, "video", ID],
    [`https://youtu.be/${ID}?si=abc`, "video", ID],
    [`youtu.be/${ID}`, "video", ID],
    [`https://www.youtube.com/shorts/${ID}`, "video", ID],
    [`https://www.youtube.com/embed/${ID}`, "video", ID],
    [`https://www.youtube-nocookie.com/embed/${ID}`, "video", ID],
    [`https://www.youtube.com/watch?v=${ID}&list=${LIST}`, "video", ID],
    [`https://www.youtube.com/playlist?list=${LIST}`, "playlist", LIST],
    [`https://www.youtube.com/embed/videoseries?list=${LIST}`, "playlist", LIST],
  ])("aceita %s", (url, kind, id) => {
    expect(parseYouTubeUrl(url)).toEqual({ kind, id });
  });

  it.each([
    "",
    "nada a ver",
    `<iframe src="https://www.youtube.com/embed/${ID}"></iframe>`,
    `javascript:alert(1)//youtube.com/watch?v=${ID}`,
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `https://evil.example/?u=https://youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?v=${ID.slice(0, 10)}`,
    `https://www.youtube.com/watch?v=${ID}%3Cscript%3E`,
    `https://user:pass@www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com:8443/watch?v=${ID}`,
    `https://www.youtube.com/playlist?list=curta`,
    `https://www.youtube.com/@canal`,
    `ftp://www.youtube.com/watch?v=${ID}`,
  ])("recusa %s", (url) => {
    expect(parseYouTubeUrl(url)).toBeNull();
  });

  it("monta a incorporação oficial no youtube-nocookie, sem tocar sozinho e com rel=0", () => {
    const url = new URL(youTubeEmbedUrl({ kind: "video", id: ID }));
    expect(url.origin).toBe("https://www.youtube-nocookie.com");
    expect(url.pathname).toBe(`/embed/${ID}`);
    expect(url.searchParams.get("rel")).toBe("0");
    expect(url.searchParams.has("autoplay")).toBe(false);
    const playlist = new URL(youTubeEmbedUrl({ kind: "playlist", id: LIST }, { autoplay: true }));
    expect(playlist.pathname).toBe("/embed/videoseries");
    expect(playlist.searchParams.get("list")).toBe(LIST);
    expect(playlist.searchParams.get("autoplay")).toBe("1");
    expect(youTubeThumbnailUrl({ kind: "video", id: ID })).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
  });
});

describe("arquivos da Biblioteca", () => {
  const MB = 1024 * 1024;

  it("aceita os formatos previstos e recusa HTML, SVG, scripts e executáveis", () => {
    for (const name of ["a.pdf", "b.DOCX", "c.doc", "d.pptx", "e.ppt", "f.jpg", "g.jpeg", "h.png"]) {
      expect(checkFileMeta("activity-file", { name, type: "", size: 1000 }).ok).toBe(true);
    }
    for (const name of ["x.html", "x.svg", "x.js", "x.exe", "x.zip", "x.pdf.exe", "semextensao"]) {
      expect(checkFileMeta("activity-file", { name, type: "", size: 1000 }).ok).toBe(false);
    }
    expect(checkFileMeta("media-audio", { name: "m.mp3", type: "audio/mpeg", size: 1000 }).ok).toBe(true);
    expect(checkFileMeta("media-audio", { name: "m.mp3", type: "text/html", size: 1000 }).ok).toBe(false);
    expect(checkFileMeta("media-cover", { name: "c.svg", type: "image/svg+xml", size: 1000 }).ok).toBe(false);
  });

  it("respeita o limite de tamanho por tipo", () => {
    expect(checkFileMeta("activity-file", { name: "a.pdf", type: "application/pdf", size: 20 * MB }).ok).toBe(true);
    expect(checkFileMeta("activity-file", { name: "a.pdf", type: "application/pdf", size: 20 * MB + 1 }).ok).toBe(false);
    expect(checkFileMeta("media-cover", { name: "c.png", type: "image/png", size: 6 * MB }).ok).toBe(false);
    expect(checkFileMeta("media-audio", { name: "a.ogg", type: "audio/ogg", size: 0 }).ok).toBe(false);
  });

  const bytes = (...values: (number | string)[]) =>
    new Uint8Array(values.flatMap((v) => (typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v])));

  it("confere a assinatura real do conteúdo", () => {
    expect(matchesSignature("pdf", bytes("%PDF-1.7"))).toBe(true);
    expect(matchesSignature("pdf", bytes("<html><script>"))).toBe(false);
    expect(matchesSignature("zip", bytes(0x50, 0x4b, 0x03, 0x04))).toBe(true);
    expect(matchesSignature("ole", bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1))).toBe(true);
    expect(matchesSignature("png", bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a))).toBe(true);
    expect(matchesSignature("png", bytes("<svg xmlns"))).toBe(false);
    expect(matchesSignature("jpeg", bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(matchesSignature("mp3", bytes("ID3", 4, 0))).toBe(true);
    expect(matchesSignature("mp3", bytes(0xff, 0xfb, 0x90))).toBe(true);
    expect(matchesSignature("mp4", bytes(0, 0, 0, 0x20, "ftypM4A "))).toBe(true);
    expect(matchesSignature("wav", bytes("RIFF", 0, 0, 0, 0, "WAVE"))).toBe(true);
    expect(matchesSignature("webp", bytes("RIFF", 0, 0, 0, 0, "WAVE"))).toBe(false);
    expect(matchesSignature("ogg", bytes("OggS"))).toBe(true);
    expect(matchesSignature("ogg", bytes("MZ", 0x90))).toBe(false);
  });

  it("limpa o nome exibido para download", () => {
    expect(safeDisplayName("../../etc/passwd")).toBe("..-..-etc-passwd");
    expect(safeDisplayName("  tarefa\u0007 final.pdf ")).toBe("tarefa final.pdf");
    expect(safeDisplayName("   ")).toBe("arquivo");
  });

  it("duração em minutos:segundos", () => {
    expect(parseDuration("3:45")).toBe(225);
    expect(parseDuration("1:02:03")).toBe(3723);
    expect(parseDuration("")).toBeNull();
    expect(parseDuration("3:75")).toBeUndefined();
    expect(parseDuration("abc")).toBeUndefined();
    expect(formatDuration(225)).toBe("3:45");
    expect(formatDuration(3723)).toBe("1:02:03");
  });
});
