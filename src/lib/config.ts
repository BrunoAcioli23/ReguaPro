// Cadastro de barbearias novas pelo site. Fechado por enquanto: a conta é criada pelo administrador.
// Para reabrir, mude para true e volte a regra de criação em firestore.rules.
export const CADASTRO_ABERTO = false

const WHATSAPP = '5511942138664'

/** Link de conversa no WhatsApp com a equipe do RéguaPro. */
export const contatoLink = (mensagem: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`
