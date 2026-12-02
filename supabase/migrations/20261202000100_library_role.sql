-- =============================================================================
-- Biblioteca (1/2): papel limitado de equipe para quem publica na Biblioteca
-- (professores, equipe pedagógica).
--
-- Fica em migração própria porque um valor novo de enum só pode ser usado
-- depois de confirmado (COMMIT). Quem tem só este papel:
--   - entra no painel e gerencia a Biblioteca;
--   - NÃO é clínico (is_clinician exige 'psychologist'): não lê conversas nem
--     a fila de atendimento;
--   - NÃO é administrador: não mexe em equipe, configurações ou auditoria.
-- O papel é concedido pelo administrador (admin_set_roles / admin_register_staff).
-- =============================================================================

alter type public.staff_role add value if not exists 'library_editor';
