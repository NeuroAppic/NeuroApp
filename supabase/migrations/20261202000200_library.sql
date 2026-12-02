-- =============================================================================
-- Biblioteca (2/2): atividades escolares, desenhos/vídeos e músicas infantis.
--
-- Leitura pública (visitante sem conta, inclusive sem sessão) somente do que
-- está PUBLICADO. Rascunhos e arquivados só para quem gerencia a Biblioteca:
-- administradores e equipe com o papel 'library_editor'. Psicólogos sem esse
-- papel não publicam nem editam.
--
-- Arquivos ficam em buckets PRIVADOS. O portal nunca recebe um endereço
-- permanente: o servidor confere (com RLS) se o conteúdo está publicado e só
-- então gera uma URL assinada de curta duração.
--
-- Vídeos e músicas do YouTube guardam apenas o IDENTIFICADOR validado; o
-- endereço de incorporação (youtube-nocookie.com) é montado pela aplicação.
-- Nunca guardamos HTML, iframe ou URL livre.
-- =============================================================================

create type public.library_status as enum ('draft', 'published', 'archived');
create type public.library_media_kind as enum ('video', 'music');
create type public.library_media_source as enum ('youtube_video', 'youtube_playlist', 'audio_file');

-- ---------------------------------------------------------------------------
-- Permissão
-- ---------------------------------------------------------------------------
create or replace function public.can_manage_library()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or public.has_staff_role('library_editor');
$$;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
create table public.library_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 2 and 160),
  description text not null default '' check (char_length(description) <= 5000),
  subject text not null check (char_length(btrim(subject)) between 2 and 60),
  teacher_name text not null check (char_length(btrim(teacher_name)) between 2 and 120),
  due_date date,
  status public.library_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index library_activities_status_idx on public.library_activities (status, published_at desc);

create table public.library_activity_files (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.library_activities (id) on delete cascade,
  -- <id da atividade>/<uuid>.<extensão permitida> no bucket library-files
  storage_path text not null unique check (
    storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(pdf|doc|docx|ppt|pptx|jpg|jpeg|png)$'
  ),
  file_name text not null check (char_length(btrim(file_name)) between 1 and 200),
  mime_type text not null check (mime_type in (
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png'
  )),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 20971520),
  sort_order integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index library_activity_files_activity_idx on public.library_activity_files (activity_id, sort_order);

create table public.library_media (
  id uuid primary key default gen_random_uuid(),
  kind public.library_media_kind not null,
  title text not null check (char_length(btrim(title)) between 2 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null,
  source public.library_media_source not null,
  youtube_id text,
  -- <id do item>/<uuid>.<extensão> nos buckets library-audio e library-covers
  audio_path text unique check (audio_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp3|m4a|wav|ogg)$'),
  audio_mime text check (audio_mime in ('audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'audio/ogg')),
  cover_path text unique check (cover_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'),
  duration_seconds integer check (duration_seconds between 1 and 86399),
  sort_order integer not null default 0,
  status public.library_status not null default 'draft',
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint library_media_category check (
    (kind = 'video' and category in ('desenhos', 'historias', 'aprendizado', 'musicais', 'educativos'))
    or (kind = 'music' and category in ('cantigas', 'educativas', 'relaxar', 'movimento'))
  ),
  -- Vídeos só do YouTube; músicas do YouTube ou de arquivo próprio.
  constraint library_media_source_kind check (source <> 'audio_file' or kind = 'music'),
  constraint library_media_youtube check (
    (source = 'youtube_video' and youtube_id ~ '^[A-Za-z0-9_-]{11}$' and audio_path is null)
    or (source = 'youtube_playlist' and youtube_id ~ '^[A-Za-z0-9_-]{12,64}$' and audio_path is null)
    or (source = 'audio_file' and youtube_id is null)
  ),
  -- Música de arquivo só pode ser publicada depois que o áudio foi enviado.
  constraint library_media_audio_ready check (
    source <> 'audio_file' or status <> 'published' or (audio_path is not null and audio_mime is not null)
  )
);
create index library_media_kind_status_idx on public.library_media (kind, status, sort_order, published_at desc);

-- ---------------------------------------------------------------------------
-- Autoria, datas e publicação (o cliente não escolhe esses campos)
-- ---------------------------------------------------------------------------
create or replace function public.library_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := coalesce(v_uid, new.created_by);
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  new.updated_at := now();
  new.updated_by := coalesce(v_uid, new.updated_by);
  -- Publicar é uma ação explícita; a data marca a última publicação.
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    new.published_at := now();
  elsif new.status <> 'published' then
    new.published_at := null;
  end if;
  return new;
end;
$$;

create trigger library_activities_stamp before insert or update on public.library_activities
  for each row execute function public.library_stamp();
create trigger library_media_stamp before insert or update on public.library_media
  for each row execute function public.library_stamp();

create or replace function public.library_file_stamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.created_at := now();
  new.created_by := coalesce((select auth.uid()), new.created_by);
  return new;
end;
$$;

create trigger library_activity_files_stamp before insert on public.library_activity_files
  for each row execute function public.library_file_stamp();

-- Arquivos não mudam de lugar: substituir = excluir e enviar outro.
create or replace function public.library_file_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.activity_id <> old.activity_id or new.storage_path <> old.storage_path
     or new.mime_type <> old.mime_type or new.size_bytes <> old.size_bytes then
    raise exception 'library_file_immutable' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger library_activity_files_immutable before update on public.library_activity_files
  for each row execute function public.library_file_immutable();

-- ---------------------------------------------------------------------------
-- Auditoria: quem criou, publicou, alterou ou excluiu cada conteúdo.
-- SECURITY DEFINER para gravar em audit_logs; o autor vem de auth.uid().
-- ---------------------------------------------------------------------------
create or replace function public.library_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_type text := case when tg_table_name = 'library_activities' then 'library_activity' else 'library_media' end;
  v_action text;
begin
  if tg_op = 'DELETE' then
    v_row := old;
  else
    v_row := new;
  end if;
  if tg_op = 'INSERT' then
    v_action := 'library.create';
  elsif tg_op = 'DELETE' then
    v_action := 'library.delete';
  elsif new.status is distinct from old.status then
    v_action := case new.status
      when 'published' then 'library.publish'
      when 'archived' then 'library.archive'
      else 'library.unpublish'
    end;
  else
    v_action := 'library.update';
  end if;
  perform public.write_audit(v_action, v_type, v_row.id,
    jsonb_build_object('title', v_row.title, 'status', v_row.status));
  return null;
end;
$$;

create trigger library_activities_audit after insert or update or delete on public.library_activities
  for each row execute function public.library_audit();
create trigger library_media_audit after insert or update or delete on public.library_media
  for each row execute function public.library_audit();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.library_activities enable row level security;
alter table public.library_activity_files enable row level security;
alter table public.library_media enable row level security;

-- Público (visitante sem sessão, visitante anônimo ou conta): só publicados.
create policy library_activities_public_read on public.library_activities
  for select to anon, authenticated using (status = 'published');
create policy library_activity_files_public_read on public.library_activity_files
  for select to anon, authenticated using (
    exists (select 1 from public.library_activities a where a.id = activity_id and a.status = 'published')
  );
create policy library_media_public_read on public.library_media
  for select to anon, authenticated using (status = 'published');

-- Gestão: administradores e equipe com o papel 'library_editor'.
create policy library_activities_manage_read on public.library_activities
  for select to authenticated using (public.can_manage_library());
create policy library_activities_manage_insert on public.library_activities
  for insert to authenticated with check (public.can_manage_library());
create policy library_activities_manage_update on public.library_activities
  for update to authenticated using (public.can_manage_library()) with check (public.can_manage_library());
create policy library_activities_manage_delete on public.library_activities
  for delete to authenticated using (public.can_manage_library());

create policy library_activity_files_manage_read on public.library_activity_files
  for select to authenticated using (public.can_manage_library());
create policy library_activity_files_manage_insert on public.library_activity_files
  for insert to authenticated with check (public.can_manage_library());
create policy library_activity_files_manage_update on public.library_activity_files
  for update to authenticated using (public.can_manage_library()) with check (public.can_manage_library());
create policy library_activity_files_manage_delete on public.library_activity_files
  for delete to authenticated using (public.can_manage_library());

create policy library_media_manage_read on public.library_media
  for select to authenticated using (public.can_manage_library());
create policy library_media_manage_insert on public.library_media
  for insert to authenticated with check (public.can_manage_library());
create policy library_media_manage_update on public.library_media
  for update to authenticated using (public.can_manage_library()) with check (public.can_manage_library());
create policy library_media_manage_delete on public.library_media
  for delete to authenticated using (public.can_manage_library());

-- Privilégios explícitos (além das políticas): o público só lê.
revoke all on public.library_activities, public.library_activity_files, public.library_media from anon, authenticated;
grant select on public.library_activities, public.library_activity_files, public.library_media to anon;
grant select, insert, update, delete on public.library_activities, public.library_activity_files, public.library_media to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: buckets privados com limites por arquivo e tipos permitidos.
-- Sem HTML, JavaScript, SVG ou executáveis. O conteúdo de cada arquivo é
-- conferido de novo no servidor (assinatura binária) antes de ser registrado.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('library-files', 'library-files', false, 20971520, array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/jpeg',
    'image/png'
  ]),
  ('library-audio', 'library-audio', false, 31457280, array[
    'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'audio/ogg'
  ]),
  ('library-covers', 'library-covers', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Só quem gerencia a Biblioteca lê ou grava objetos diretamente. O público
-- recebe apenas URLs assinadas geradas pelo servidor para conteúdo publicado.
create policy library_objects_manage_select on storage.objects
  for select to authenticated
  using (bucket_id in ('library-files', 'library-audio', 'library-covers') and public.can_manage_library());
create policy library_objects_manage_insert on storage.objects
  for insert to authenticated
  with check (bucket_id in ('library-files', 'library-audio', 'library-covers') and public.can_manage_library());
create policy library_objects_manage_update on storage.objects
  for update to authenticated
  using (bucket_id in ('library-files', 'library-audio', 'library-covers') and public.can_manage_library());
create policy library_objects_manage_delete on storage.objects
  for delete to authenticated
  using (bucket_id in ('library-files', 'library-audio', 'library-covers') and public.can_manage_library());

-- ---------------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------------
revoke execute on function public.can_manage_library() from public, anon;
revoke execute on function public.library_stamp() from public, anon, authenticated;
revoke execute on function public.library_file_stamp() from public, anon, authenticated;
revoke execute on function public.library_file_immutable() from public, anon, authenticated;
revoke execute on function public.library_audit() from public, anon, authenticated;
grant execute on function public.can_manage_library() to authenticated, service_role;
