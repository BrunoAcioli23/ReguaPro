// Cadastro de barbearias novas pelo site. Toda conta nova começa no teste grátis.
// Para fechar de novo, mude para false e troque a regra de criação em firestore.rules por `false`.
export const CADASTRO_ABERTO = true

/** Dias de teste grátis. Se mudar, mude também em firestore.rules (função validTeste). */
export const DIAS_TESTE = 7

/**
 * Conta do administrador do RéguaPro: vê todas as assinaturas e libera ou bloqueia barbearias.
 * Precisa ter o e-mail confirmado. Se mudar, mude também em firestore.rules (função isAdmin).
 */
export const ADMIN_EMAIL = 'brunoeffore@outlook.com'

/** Servidor de pagamentos (Asaas), na VPS. Vazio: o botão de assinar abre o WhatsApp. */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

const WHATSAPP = '5511942138664'

/** Link de conversa no WhatsApp com a equipe do RéguaPro. */
export const contatoLink = (mensagem: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`
