/**
 * Documentos legais do Neuro App (/privacidade e /termos).
 *
 * Alterar CHAT_POLICY_VERSION faz o portal registrar um novo consentimento na
 * próxima conversa (LGPD, art. 8º, § 6º e art. 9º, § 2º). Os textos precisam
 * de revisão jurídica antes de uso com o público.
 */
export const CHAT_POLICY_VERSION = "2026-11";
export const PRIVACY_POLICY_UPDATED_AT = "23 de novembro de 2026";

/**
 * Identificação do controlador e do encarregado (LGPD, arts. 9º, III e IV, e
 * 41; Decreto 7.962/2013, art. 2º). PREENCHA antes de divulgar o serviço.
 * Enquanto um campo começar com "[", a página mostra o aviso de pendência.
 */
export const LEGAL_ENTITY = {
  /** Nome completo (pessoa física) ou razão social (empresa). */
  controllerName: "[Nome completo ou razão social do responsável pelo Neuro App]",
  /** CPF ou CNPJ. */
  controllerDocument: "[CPF ou CNPJ]",
  /** Endereço para correspondência. */
  controllerAddress: "[Endereço para correspondência]",
  /** E-mail de atendimento (dúvidas, denúncias, pedidos sobre dados). */
  contactEmail: "[e-mail de contato]",
  /** Encarregado pelo tratamento de dados pessoais (DPO). */
  dpoName: "[Nome do encarregado (DPO)]",
  dpoEmail: "[e-mail do encarregado]",
} as const;

export const LEGAL_ENTITY_PENDING = Object.values(LEGAL_ENTITY).some((value) => value.startsWith("["));

/**
 * Plano contratado do Gemini (Google AI Studio). No plano GRATUITO, os termos
 * do Google permitem usar o conteúdo enviado para melhorar produtos e revisão
 * humana — por isso a política avisa. Mude para "pago" depois de ativar o
 * faturamento no Google AI Studio.
 */
export const GEMINI_PLAN: "gratuito" | "pago" = "gratuito";
