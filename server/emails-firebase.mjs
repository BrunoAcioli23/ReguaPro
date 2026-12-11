// Ajusta os e-mails do Firebase Auth: remetente "RéguaPro" e modelos em português.
// O Firebase não deixa este projeto mudar assunto, texto nem link dos e-mails (EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED).
// Para um e-mail com a marca, o servidor gera o link e envia ele mesmo, com o modelo em emails/base.html.
// Uso: GOOGLE_APPLICATION_CREDENTIALS=caminho/da/conta-de-servico.json node emails-firebase.mjs
import { GoogleAuth } from 'google-auth-library'

const cliente = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] }).getClient()
const mascara = ['notification.defaultLocale', 'notification.sendEmail.verifyEmailTemplate.senderDisplayName', 'notification.sendEmail.resetPasswordTemplate.senderDisplayName'].join(',')
const r = await cliente.request({
  url: `https://identitytoolkit.googleapis.com/admin/v2/projects/reguapro-4a4ce/config?updateMask=${mascara}`,
  method: 'PATCH',
  data: {
    notification: {
      defaultLocale: 'pt_br',
      sendEmail: { verifyEmailTemplate: { senderDisplayName: 'RéguaPro' }, resetPasswordTemplate: { senderDisplayName: 'RéguaPro' } },
    },
  },
})
console.log('ok:', r.data.notification.defaultLocale, r.data.notification.sendEmail.verifyEmailTemplate.senderDisplayName)
