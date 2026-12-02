import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext } from "@playwright/test";

/**
 * Biblioteca: portal público (sempre) e fluxo completo da equipe com o
 * Supabase real (E2E_SUPABASE=1 e a migração da Biblioteca aplicada).
 */

test.describe("Biblioteca no portal", () => {
  test("aparece no menu e mostra as três áreas e o YouTube Kids", async ({ page, isMobile }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: isMobile ? "Principal (celular)" : "Principal" });
    await nav.getByRole("link", { name: "Biblioteca" }).click();
    await expect(page).toHaveURL(/\/biblioteca$/);
    await expect(page.getByRole("heading", { level: 1, name: "Biblioteca" })).toBeVisible();
    for (const area of ["Atividades", "Desenhos e vídeos", "Músicas"]) {
      await expect(page.getByRole("main").getByRole("link", { name: new RegExp(area) }).first()).toBeVisible();
    }
    const kids = page.getByRole("link", { name: /Abrir YouTube Kids/ }).first();
    await expect(kids).toHaveAttribute("href", "https://www.youtubekids.com/");
    await expect(kids).toHaveAttribute("target", "_blank");
    await expect(kids).toHaveAttribute("rel", /noopener/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("as áreas abrem sem conta, sem nada tocando sozinho", async ({ page }) => {
    for (const [path, title] of [
      ["/biblioteca/atividades", "Atividades"],
      ["/biblioteca/videos", "Desenhos e vídeos"],
      ["/biblioteca/musicas", "Músicas"],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      expect(await page.locator("audio[autoplay], video[autoplay], iframe").count()).toBe(0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });

  test("a política de segurança só libera o player do YouTube em modo de privacidade", async ({ request }) => {
    const csp = (await request.get("/biblioteca")).headers()["content-security-policy"] ?? "";
    const frame = csp.split(";").find((d) => d.trim().startsWith("frame-src")) ?? "";
    expect(frame).toContain("https://www.youtube-nocookie.com");
    expect(frame).not.toContain("*");
    expect(frame).not.toMatch(/https:\/\/www\.youtube\.com(\s|$)/);
  });

  test("links de arquivo inexistente ou de rascunho não abrem nada", async ({ request }) => {
    const res = await request.get("/api/library/files/00000000-0000-4000-8000-000000000000", { maxRedirects: 0 });
    expect(res.status()).toBe(404);
    const media = await request.get("/api/library/media/00000000-0000-4000-8000-000000000000/audio", { maxRedirects: 0 });
    expect(media.status()).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// Fluxo da equipe (Supabase real)
// ---------------------------------------------------------------------------
try {
  process.loadEnvFile(".env.local");
} catch {
  // variáveis podem vir do ambiente
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
/** Local (padrão) ou o site publicado, com E2E_BASE_URL. */
const BASE = process.env.E2E_BASE_URL ?? `http://localhost:${process.env.E2E_PORT ?? 3100}`;

async function signIn(context: BrowserContext, email: string, password: string) {
  const jar: { name: string; value: string }[] = [];
  const client = createServerClient(url, publishable, {
    cookies: {
      getAll: () => jar,
      setAll: (cookies) => {
        for (const c of cookies) {
          const i = jar.findIndex((x) => x.name === c.name);
          if (i >= 0) jar.splice(i, 1);
          if (c.value) jar.push({ name: c.name, value: c.value });
        }
      },
    },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await context.addCookies(jar.map((c) => ({ ...c, url: BASE, sameSite: "Lax" as const })));
}

/** PDF mínimo válido e WAV curto de silêncio (gerados no teste, sem arquivos externos). */
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
function wav(): Buffer {
  const samples = 800;
  const b = Buffer.alloc(44 + samples * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + samples * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(samples * 2, 40);
  return b;
}

test.describe("Biblioteca na Área da Equipe", () => {
  test.skip(process.env.E2E_SUPABASE !== "1", "Requer Supabase (E2E_SUPABASE=1).");
  test.describe.configure({ timeout: 150_000 });
  test.use({ actionTimeout: 20_000 });

  let admin: SupabaseClient;
  const users: string[] = [];
  const media: string[] = [];
  const activities: string[] = [];

  test.beforeAll(async () => {
    admin = createClient(url, secret, { auth: { persistSession: false } });
    const { error } = await admin.from("library_media").select("id").limit(1);
    test.skip(Boolean(error), "Migração da Biblioteca ainda não aplicada neste Supabase.");
  });

  async function staff(roles: string[]): Promise<{ email: string; password: string }> {
    const email = `acolher-teste-bib-${crypto.randomUUID().slice(0, 8)}@example.com`;
    const password = `T${crypto.randomUUID()}!`;
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) throw error;
    users.push(data.user.id);
    await admin.from("staff_profiles").insert({ user_id: data.user.id, full_name: "Teste Biblioteca", display_name: "Teste Biblioteca" });
    for (const role of roles) await admin.from("staff_roles").insert({ user_id: data.user.id, role });
    return { email, password };
  }

  test.afterAll(async () => {
    if (!admin) return;
    for (const id of activities) {
      const { data } = await admin.from("library_activity_files").select("storage_path").eq("activity_id", id);
      if (data?.length) await admin.storage.from("library-files").remove(data.map((f) => f.storage_path as string));
      await admin.from("library_activities").delete().eq("id", id);
    }
    for (const id of media) {
      const { data } = await admin.from("library_media").select("audio_path, cover_path").eq("id", id).maybeSingle();
      if (data?.audio_path) await admin.storage.from("library-audio").remove([data.audio_path as string]);
      if (data?.cover_path) await admin.storage.from("library-covers").remove([data.cover_path as string]);
      await admin.from("library_media").delete().eq("id", id);
    }
    for (const id of users) {
      await admin.from("audit_logs").delete().eq("actor_id", id);
      await admin.auth.admin.deleteUser(id);
    }
  });

  test("professor publica atividade com PDF, vídeo e música; o público vê e baixa", async ({ browser }) => {
    const teacher = await staff(["library_editor"]);
    const staffCtx = await browser.newContext();
    await signIn(staffCtx, teacher.email, teacher.password);
    const page = await staffCtx.newPage();
    const visitor = await (await browser.newContext()).newPage();

    // Quem só cuida da Biblioteca cai direto nela e não vê atendimentos.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard\/biblioteca$/);
    await expect(page.getByRole("navigation", { name: "Painel" }).getByRole("link", { name: "Atendimentos" })).toHaveCount(0);

    // --- Atividade -----------------------------------------------------------
    const tag = crypto.randomUUID().slice(0, 6);
    const title = `Atividade E2E ${tag}`;
    const videoTitle = `Vídeo E2E ${tag}`;
    const musicTitle = `Música E2E ${tag}`;
    await page.getByRole("link", { name: "Nova atividade" }).click();
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Matéria ou categoria").fill("Matemática");
    await page.getByLabel("Professor(a) responsável").fill("Prof. Teste");
    await page.getByLabel("Descrição").fill("Resolva as contas da página 3.");
    await page.getByRole("button", { name: "Salvar como rascunho" }).click();
    await expect(page).toHaveURL(/\/dashboard\/biblioteca\/atividades\/[0-9a-f-]{36}$/);
    const activityId = page.url().split("/").pop()!;
    activities.push(activityId);

    await page.locator("#anexar-arquivos").setInputFiles({ name: "contas.pdf", mimeType: "application/pdf", buffer: PDF });
    await expect(page.getByText("Arquivos anexados.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("list", { name: "Arquivos da atividade" }).locator("p", { hasText: "contas.pdf" })).toBeVisible();

    // Arquivo proibido é recusado.
    await page.locator("#anexar-arquivos").setInputFiles({ name: "pagina.html", mimeType: "text/html", buffer: Buffer.from("<script>") });
    await expect(page.getByText(/Formato não aceito/)).toBeVisible();

    // Rascunho: invisível para o público, inclusive o arquivo.
    const { data: fileRow } = await admin.from("library_activity_files").select("id").eq("activity_id", activityId).single();
    expect((await visitor.request.get(`/api/library/files/${fileRow!.id}`, { maxRedirects: 0 })).status()).toBe(404);
    expect((await visitor.goto(`/biblioteca/atividades/${activityId}`))?.status()).toBe(404);

    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText(/Atividade publicada/)).toBeVisible();

    await visitor.goto("/biblioteca/atividades");
    await visitor.getByRole("link", { name: new RegExp(title) }).click();
    await expect(visitor.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(visitor.getByText("Prof. Teste").first()).toBeVisible();
    const download = await visitor.request.get(`/api/library/files/${fileRow!.id}?download=1`, { maxRedirects: 0 });
    expect(download.status()).toBe(302);
    expect(download.headers().location).toContain("/storage/v1/object/sign/library-files/");
    const pdf = await visitor.request.get(download.headers().location!);
    expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
    await visitor.getByRole("button", { name: "Ver aqui" }).click();
    await expect(visitor.locator("iframe[title='Documento: contas.pdf']")).toBeVisible();

    // Despublicar tira do ar de novo.
    await page.getByRole("button", { name: "Despublicar" }).click();
    await expect(page.getByText("Alterações salvas.")).toBeVisible();
    expect((await visitor.request.get(`/api/library/files/${fileRow!.id}`, { maxRedirects: 0 })).status()).toBe(404);

    // --- Vídeo ---------------------------------------------------------------
    await page.goto("/dashboard/biblioteca/videos/novo");
    await page.getByLabel("Nome do vídeo").fill(videoTitle);
    await page.getByLabel("Link do YouTube").fill("https://evil.example/watch?v=dQw4w9WgXcQ");
    await expect(page.getByText(/Link do YouTube inválido/)).toBeVisible();
    await page.getByLabel("Link do YouTube").fill("https://youtu.be/dQw4w9WgXcQ");
    await expect(page.getByRole("heading", { name: /Prévia/ })).toBeVisible();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page).toHaveURL(/\/videos\/[0-9a-f-]{36}$/);
    const videoId = page.url().split("/").pop()!;
    media.push(videoId);

    await visitor.goto("/biblioteca/videos");
    await visitor.getByRole("link", { name: new RegExp(videoTitle) }).click();
    expect(await visitor.locator("iframe").count()).toBe(0);
    await visitor.getByRole("button", { name: /Assistir/ }).click();
    await expect(visitor.locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?/);

    // --- Música de arquivo ---------------------------------------------------
    await page.goto("/dashboard/biblioteca/musicas/novo");
    await page.getByLabel("Nome da música").fill(musicTitle);
    await page.getByLabel("Arquivo de áudio próprio").check();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Envie o arquivo de áudio antes de publicar.")).toBeVisible();
    await page.getByRole("button", { name: "Salvar como rascunho" }).click();
    await expect(page).toHaveURL(/\/musicas\/[0-9a-f-]{36}$/);
    const musicId = page.url().split("/").pop()!;
    media.push(musicId);
    await page.locator('input[type="file"][accept=".mp3,.m4a,.wav,.ogg"]').setInputFiles({ name: "cantiga.wav", mimeType: "audio/wav", buffer: wav() });
    await expect(page.getByText(/Áudio enviado/)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("audio[controls]")).toBeVisible();
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText(/Música publicada/)).toBeVisible();

    await visitor.goto("/biblioteca/musicas");
    await expect(visitor.getByText(musicTitle)).toBeVisible();
    await visitor.getByRole("button", { name: new RegExp(musicTitle) }).click();
    await expect(visitor.getByLabel("Tocando agora")).toContainText(musicTitle);
    const audioSrc = await visitor.locator("audio").evaluate((a) => (a as HTMLAudioElement).src);
    expect(audioSrc).toContain(`/api/library/media/${musicId}/audio`);
    expect((await visitor.request.get(`/api/library/media/${musicId}/audio`, { maxRedirects: 0 })).status()).toBe(302);

    // --- Exclusão com confirmação --------------------------------------------
    await page.goto("/dashboard/biblioteca?aba=videos");
    const row = page.locator(`[data-library-id="${videoId}"]`);
    await row.getByRole("button", { name: "Excluir" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Excluir definitivamente" }).click();
    await expect(page.getByText(/foi excluído/)).toBeVisible();
    expect((await visitor.goto(`/biblioteca/videos/${videoId}`))?.status()).toBe(404);
  });

  test("psicólogo sem o papel da Biblioteca não gerencia nem publica", async ({ browser }) => {
    const psi = await staff(["psychologist"]);
    const ctx = await browser.newContext();
    await signIn(ctx, psi.email, psi.password);
    const page = await ctx.newPage();
    await page.goto("/dashboard/biblioteca");
    await expect(page).not.toHaveURL(/\/dashboard\/biblioteca/);
    await expect(page.getByRole("navigation", { name: "Painel" }).getByRole("link", { name: "Biblioteca" })).toHaveCount(0);
    const res = await page.request.post("/api/dashboard/library/uploads", {
      headers: { origin: new URL(BASE).origin },
      data: { target: "activity-file", parentId: "11111111-1111-4111-8111-111111111111", path: "x", fileName: "a.pdf" },
    });
    expect(res.status()).toBe(403);
  });
});
