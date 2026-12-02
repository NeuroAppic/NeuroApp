/**
 * Biblioteca: leitura pública só do que está publicado; gestão só por
 * administradores e pelo papel "library_editor"; arquivos privados; autoria
 * e auditoria registradas pelo banco.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { as, createAuthUser, createDb, createStaff, type Db, type Tx } from "./harness";

const VIDEO_ID = "dQw4w9WgXcQ";

describe("Biblioteca", () => {
  let db: Db;
  let admin: string;
  let editor: string;
  let psi: string;
  let visitor: string;

  beforeAll(async () => {
    db = await createDb();
    admin = await createStaff(db, { roles: ["admin"], name: "Admin" });
    editor = await createStaff(db, { roles: ["library_editor"], name: "Professora" });
    psi = await createStaff(db, { roles: ["psychologist"], name: "Psi" });
    visitor = await createAuthUser(db, { anonymous: true });
  });

  const asEditor = <T,>(fn: (tx: Tx) => Promise<T>) => as(db, { role: "authenticated", uid: editor }, fn);

  async function newActivity(status: "draft" | "published", title = "Tarefa"): Promise<string> {
    return asEditor(async (tx) => {
      const r = await tx.query<{ id: string }>(
        `insert into public.library_activities (title, subject, teacher_name, status)
         values ($1, 'Matemática', 'Prof. Ana', $2) returning id`,
        [title, status],
      );
      return r.rows[0]!.id;
    });
  }

  async function addFile(activityId: string): Promise<string> {
    return asEditor(async (tx) => {
      const r = await tx.query<{ id: string }>(
        `insert into public.library_activity_files (activity_id, storage_path, file_name, mime_type, size_bytes)
         values ($1::uuid, $1::text || '/' || gen_random_uuid() || '.pdf', 'tarefa.pdf', 'application/pdf', 1000) returning id`,
        [activityId],
      );
      return r.rows[0]!.id;
    });
  }

  const count = async (identity: Parameters<typeof as>[1], sql: string, params: unknown[] = []) =>
    as(db, identity, async (tx) => (await tx.query<{ n: number }>(sql, params)).rows[0]!.n);

  it("público (sem sessão e visitante anônimo) vê só atividades publicadas, nunca rascunhos", async () => {
    const draft = await newActivity("draft", "Rascunho secreto");
    const published = await newActivity("published", "Publicada");
    const sql = "select count(*)::int as n from public.library_activities where id = $1";
    for (const identity of [{ role: "anon" as const }, { role: "authenticated" as const, uid: visitor }]) {
      expect(await count(identity, sql, [draft])).toBe(0);
      expect(await count(identity, sql, [published])).toBe(1);
    }
    // A equipe da Biblioteca vê o rascunho (prévia).
    expect(await count({ role: "authenticated", uid: editor }, sql, [draft])).toBe(1);
  });

  it("anexos de rascunho ficam ocultos; aparecem quando a atividade é publicada", async () => {
    const activity = await newActivity("draft");
    const file = await addFile(activity);
    const sql = "select count(*)::int as n from public.library_activity_files where id = $1";
    expect(await count({ role: "anon" }, sql, [file])).toBe(0);
    await asEditor((tx) => tx.query("update public.library_activities set status = 'published' where id = $1", [activity]));
    expect(await count({ role: "anon" }, sql, [file])).toBe(1);
  });

  it("visitante não consegue criar, alterar nem excluir conteúdo", async () => {
    const published = await newActivity("published");
    await expect(
      as(db, { role: "anon" }, (tx) =>
        tx.query("insert into public.library_activities (title, subject, teacher_name) values ('X', 'Ciências', 'Prof')"),
      ),
    ).rejects.toThrow();
    await expect(
      as(db, { role: "authenticated", uid: visitor }, (tx) =>
        tx.query("insert into public.library_activities (title, subject, teacher_name) values ('X', 'Ciências', 'Prof')"),
      ),
    ).rejects.toThrow(/row-level security/);
    const changed = await as(db, { role: "authenticated", uid: visitor }, async (tx) =>
      (await tx.query("update public.library_activities set title = 'Invadido' where id = $1", [published])).affectedRows,
    );
    expect(changed).toBe(0);
    const removed = await as(db, { role: "authenticated", uid: visitor }, async (tx) =>
      (await tx.query("delete from public.library_activities where id = $1", [published])).affectedRows,
    );
    expect(removed).toBe(0);
  });

  it("psicólogo sem o papel da Biblioteca não publica, não edita e não vê rascunhos", async () => {
    const draft = await newActivity("draft");
    await expect(
      as(db, { role: "authenticated", uid: psi }, (tx) =>
        tx.query("insert into public.library_media (kind, title, category, source, youtube_id) values ('video', 'Vídeo', 'desenhos', 'youtube_video', $1)", [VIDEO_ID]),
      ),
    ).rejects.toThrow(/row-level security/);
    const published = await as(db, { role: "authenticated", uid: psi }, async (tx) =>
      (await tx.query("update public.library_activities set status = 'published' where id = $1", [draft])).affectedRows,
    );
    expect(published).toBe(0);
    expect(await count({ role: "authenticated", uid: psi }, "select count(*)::int as n from public.library_activities where id = $1", [draft])).toBe(0);
  });

  it("o papel da Biblioteca não dá acesso a conversas nem a funções administrativas", async () => {
    const person = await createAuthUser(db, { anonymous: true });
    const conv = await as(db, { role: "authenticated", uid: person }, async (tx) => {
      const id = (await tx.query<{ r: string }>("select public.start_conversation('2026-11') as r")).rows[0]!.r;
      await tx.query("select public.request_human($1)", [id]);
      return id;
    });
    expect(await count({ role: "authenticated", uid: editor }, "select count(*)::int as n from public.conversations where id = $1", [conv])).toBe(0);
    expect(await count({ role: "authenticated", uid: editor }, "select count(*)::int as n from public.messages where conversation_id = $1", [conv])).toBe(0);
    await expect(
      as(db, { role: "authenticated", uid: editor }, (tx) => tx.query("select public.claim_conversation($1)", [conv])),
    ).rejects.toThrow();
    await expect(
      as(db, { role: "authenticated", uid: editor }, (tx) => tx.query("select public.admin_set_staff_active($1, false)", [psi])),
    ).rejects.toThrow(/forbidden/);
  });

  it("administrador comum concede e retira o papel da Biblioteca (sem virar admin de ninguém)", async () => {
    const teacher = await createStaff(db, { roles: ["psychologist"], name: "Prof" });
    await as(db, { role: "authenticated", uid: admin }, (tx) =>
      tx.query("select public.admin_set_roles($1, array['psychologist', 'library_editor']::public.staff_role[])", [teacher]),
    );
    expect(await count({ role: "authenticated", uid: teacher }, "select count(*)::int as n from (select public.can_manage_library() where public.can_manage_library()) s")).toBe(1);
    await expect(
      as(db, { role: "authenticated", uid: admin }, (tx) =>
        tx.query("select public.admin_set_roles($1, array['admin']::public.staff_role[])", [teacher]),
      ),
    ).rejects.toThrow(/forbidden/);
  });

  it("autoria e datas vêm do banco; publicar registra a data e a auditoria guarda o autor", async () => {
    const id = await asEditor(async (tx) => {
      const r = await tx.query<{ id: string; created_by: string; published_at: string | null }>(
        `insert into public.library_media (kind, title, category, source, youtube_id, created_by)
         values ('video', 'Histórias', 'historias', 'youtube_video', $1, $2) returning id, created_by, published_at`,
        [VIDEO_ID, admin],
      );
      // Não dá para se passar por outra pessoa.
      expect(r.rows[0]!.created_by).toBe(editor);
      expect(r.rows[0]!.published_at).toBeNull();
      return r.rows[0]!.id;
    });
    const after = await asEditor(async (tx) =>
      (await tx.query<{ published_at: string | null; updated_by: string }>(
        "update public.library_media set status = 'published' where id = $1 returning published_at, updated_by",
        [id],
      )).rows[0]!,
    );
    expect(after.published_at).not.toBeNull();
    expect(after.updated_by).toBe(editor);
    const logs = await db.query<{ action: string; actor_id: string }>(
      "select action, actor_id from public.audit_logs where target_id = $1 order by id",
      [id],
    );
    expect(logs.rows.map((l) => l.action)).toEqual(["library.create", "library.publish"]);
    expect(logs.rows.every((l) => l.actor_id === editor)).toBe(true);
  });

  it("links do YouTube: só identificadores válidos; nada de HTML ou endereço livre", async () => {
    for (const bad of ["<iframe src=x>", "https://evil.example/watch?v=abc", "dQw4w9WgXc", "javascript:alert(1)"]) {
      await expect(
        asEditor((tx) =>
          tx.query("insert into public.library_media (kind, title, category, source, youtube_id) values ('video', 'X1', 'desenhos', 'youtube_video', $1)", [bad]),
        ),
      ).rejects.toThrow(/library_media_youtube/);
    }
    // Vídeo não pode ser arquivo de áudio; música de arquivo só publica com o áudio enviado.
    await expect(
      asEditor((tx) => tx.query("insert into public.library_media (kind, title, category, source) values ('video', 'X2', 'desenhos', 'audio_file')")),
    ).rejects.toThrow(/library_media_source_kind/);
    await expect(
      asEditor((tx) =>
        tx.query("insert into public.library_media (kind, title, category, source, status) values ('music', 'X3', 'cantigas', 'audio_file', 'published')"),
      ),
    ).rejects.toThrow(/library_media_audio_ready/);
  });

  it("arquivos ficam em buckets privados que só a equipe da Biblioteca acessa diretamente", async () => {
    const buckets = await db.query<{ id: string; public: boolean; file_size_limit: number; allowed_mime_types: string[] }>(
      "select id, public, file_size_limit, allowed_mime_types from storage.buckets where id like 'library-%' order by id",
    );
    expect(buckets.rows.map((b) => b.id)).toEqual(["library-audio", "library-covers", "library-files"]);
    for (const b of buckets.rows) {
      expect(b.public).toBe(false);
      expect(b.file_size_limit).toBeLessThanOrEqual(31457280);
      expect(b.allowed_mime_types.join(" ")).not.toMatch(/html|javascript|svg|octet-stream|x-msdownload/);
    }
    await db.query("insert into storage.objects (bucket_id, name) values ('library-files', 'a/rascunho.pdf')");
    const sql = "select count(*)::int as n from storage.objects where bucket_id = 'library-files'";
    expect(await count({ role: "authenticated", uid: visitor }, sql)).toBe(0);
    expect(await count({ role: "authenticated", uid: psi }, sql)).toBe(0);
    expect(await count({ role: "authenticated", uid: editor }, sql)).toBeGreaterThan(0);
    await expect(
      as(db, { role: "authenticated", uid: psi }, (tx) =>
        tx.query("insert into storage.objects (bucket_id, name) values ('library-files', 'b/x.pdf')"),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("caminho e tipo dos anexos são conferidos pelo banco", async () => {
    const activity = await newActivity("draft");
    await expect(
      asEditor((tx) =>
        tx.query(
          `insert into public.library_activity_files (activity_id, storage_path, file_name, mime_type, size_bytes)
           values ($1::uuid, $1::text || '/' || gen_random_uuid() || '.html', 'x.html', 'text/html', 10)`,
          [activity],
        ),
      ),
    ).rejects.toThrow(/check constraint/);
    const file = await addFile(activity);
    await expect(
      asEditor((tx) => tx.query("update public.library_activity_files set size_bytes = 5 where id = $1", [file])),
    ).rejects.toThrow(/library_file_immutable/);
  });

  it("excluir a atividade apaga os anexos (e fica na auditoria)", async () => {
    const activity = await newActivity("published");
    await addFile(activity);
    await asEditor((tx) => tx.query("delete from public.library_activities where id = $1", [activity]));
    const left = await db.query<{ n: number }>("select count(*)::int as n from public.library_activity_files where activity_id = $1", [activity]);
    expect(left.rows[0]!.n).toBe(0);
    const log = await db.query<{ n: number }>("select count(*)::int as n from public.audit_logs where target_id = $1 and action = 'library.delete'", [activity]);
    expect(log.rows[0]!.n).toBe(1);
  });
});
