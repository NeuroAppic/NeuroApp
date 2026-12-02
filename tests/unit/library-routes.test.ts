// @vitest-environment node
/**
 * Rotas da Biblioteca: confirmação de envio (permissão, caminho e conteúdo
 * real) e links temporários só para o que o RLS deixa ver.
 */
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.fn();
const readHead = vi.fn();
const signed = vi.fn();
const info = vi.fn();
const remove = vi.fn();
const maybeSingle = vi.fn();
const insertSingle = vi.fn();

vi.mock("@/lib/auth/dal", () => ({ getStaffSession: () => session() }));
vi.mock("@/lib/library/server", async (orig) => ({
  ...(await orig<typeof import("@/lib/library/server")>()),
  readObjectHead: (...a: unknown[]) => readHead(...a),
  redirectToSignedObject: (...a: unknown[]) => signed(...a),
}));
vi.mock("@/lib/supabase/admin", () => ({
  getAdminSupabase: () => ({ storage: { from: () => ({ info, remove }) } }),
}));
vi.mock("@/lib/supabase/server", () => ({
  getServerSupabase: async () => ({
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        maybeSingle,
        insert: () => ({ select: () => ({ single: insertSingle }) }),
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ count: 0 }).then(ok),
      };
      return chain;
    },
  }),
}));

const PARENT = "11111111-1111-4111-8111-111111111111";
const OBJECT = "22222222-2222-4222-8222-222222222222";

async function complete(body: Record<string, unknown>, origin = "http://localhost") {
  const { POST } = await import("@/app/api/dashboard/library/uploads/route");
  return POST(
    new NextRequest("http://localhost/api/dashboard/library/uploads", {
      method: "POST",
      headers: { "content-type": "application/json", origin, host: "localhost" },
      body: JSON.stringify(body),
    }),
  );
}

const pdfUpload = { target: "activity-file", parentId: PARENT, path: `${PARENT}/${OBJECT}.pdf`, fileName: "Tarefa 1.pdf" };

describe("confirmação de envio de arquivo", () => {
  beforeEach(() => {
    for (const fn of [session, readHead, signed, info, remove, maybeSingle, insertSingle]) fn.mockReset();
    session.mockResolvedValue({ canManageLibrary: true });
    maybeSingle.mockResolvedValue({ data: { id: PARENT } });
    info.mockResolvedValue({ data: { size: 1234, contentType: "application/pdf" }, error: null });
    readHead.mockResolvedValue(new TextEncoder().encode("%PDF-1.7 xxxxxxx"));
    insertSingle.mockResolvedValue({ data: { id: "f1" }, error: null });
    remove.mockResolvedValue({ error: null });
  });

  it("registra o anexo quando permissão, caminho, tipo e conteúdo conferem", async () => {
    const res = await complete(pdfUpload);
    expect(res.status).toBe(200);
    expect(insertSingle).toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("psicólogo sem o papel da Biblioteca e origem externa são recusados", async () => {
    session.mockResolvedValue({ canManageLibrary: false });
    expect((await complete(pdfUpload)).status).toBe(403);
    session.mockResolvedValue({ canManageLibrary: true });
    expect((await complete(pdfUpload, "https://malicioso.example")).status).toBe(403);
    expect(insertSingle).not.toHaveBeenCalled();
  });

  it("caminho fora da pasta do item ou com extensão trocada é recusado", async () => {
    expect((await complete({ ...pdfUpload, path: `outra/${OBJECT}.pdf` })).status).toBe(400);
    expect((await complete({ ...pdfUpload, path: `${PARENT}/${OBJECT}.png` })).status).toBe(400);
    expect(insertSingle).not.toHaveBeenCalled();
  });

  it("formato proibido (HTML) é recusado e apagado do armazenamento", async () => {
    info.mockResolvedValue({ data: { size: 100, contentType: "text/html" }, error: null });
    const res = await complete({ ...pdfUpload, path: `${PARENT}/${OBJECT}.html`, fileName: "x.html" });
    expect(res.status).toBe(422);
    expect(remove).toHaveBeenCalledWith([`${PARENT}/${OBJECT}.html`]);
    expect(insertSingle).not.toHaveBeenCalled();
  });

  it("conteúdo que não é o formato declarado (ex.: HTML com nome .pdf) é apagado", async () => {
    readHead.mockResolvedValue(new TextEncoder().encode("<html><script>a"));
    const res = await complete(pdfUpload);
    expect(res.status).toBe(422);
    expect(remove).toHaveBeenCalledWith([pdfUpload.path]);
    expect(insertSingle).not.toHaveBeenCalled();
  });

  it("arquivo maior que o limite é apagado", async () => {
    info.mockResolvedValue({ data: { size: 25 * 1024 * 1024, contentType: "application/pdf" }, error: null });
    expect((await complete(pdfUpload)).status).toBe(422);
    expect(remove).toHaveBeenCalled();
  });
});

describe("links temporários para o público", () => {
  beforeEach(() => {
    maybeSingle.mockReset();
    signed.mockReset();
    signed.mockResolvedValue(new Response(null, { status: 302 }));
  });

  async function getFile(id: string, query = "") {
    const { GET } = await import("@/app/api/library/files/[id]/route");
    return GET(new NextRequest(`http://localhost/api/library/files/${id}${query}`), { params: Promise.resolve({ id }) });
  }

  it("rascunho (invisível pelo RLS) não gera link", async () => {
    maybeSingle.mockResolvedValue({ data: null });
    expect((await getFile(OBJECT)).status).toBe(404);
    expect(signed).not.toHaveBeenCalled();
  });

  it("conteúdo publicado gera link temporário; com download=1 usa o nome do arquivo", async () => {
    maybeSingle.mockResolvedValue({ data: { storage_path: pdfUpload.path, file_name: "Tarefa 1.pdf" } });
    expect((await getFile(OBJECT, "?download=1")).status).toBe(302);
    expect(signed).toHaveBeenCalledWith("library-files", pdfUpload.path, { downloadName: "Tarefa 1.pdf" });
  });

  it("identificador inválido nem consulta o banco", async () => {
    expect((await getFile("../../etc")).status).toBe(404);
    expect(maybeSingle).not.toHaveBeenCalled();
  });
});
