// Aplica os e-mails do RéguaPro no Firebase Auth (confirmar e-mail e redefinir senha)
// e aponta os links para a página /acao do site.
// Uso: GOOGLE_APPLICATION_CREDENTIALS=caminho/da/conta-de-servico.json node emails-firebase.mjs
import { readFile } from 'node:fs/promises'
import { GoogleAuth } from 'google-auth-library'

const PROJETO = 'reguapro-4a4ce'
const SITE = 'https://reguapro.efforedevelopment.com.br'
const base = await readFile(new URL('./emails/base.html', import.meta.url), 'utf8')
const montar = (v) => base.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k])

const modelo = (assunto, campos) => ({
  senderLocalPart: 'noreply',
  senderDisplayName: 'RéguaPro',
  subject: assunto,
  body: montar(campos),
  bodyFormat: 'HTML',
})

const config = {
  notification: {
    sendEmail: {
      callbackUri: `${SITE}/acao`,
      verifyEmailTemplate: modelo('Confirme seu e-mail no RéguaPro', {
        TITULO: 'Confirme seu e-mail',
        TEXTO: 'Falta só um passo para abrir o painel da sua barbearia. Toque no botão e seus 7 dias grátis começam na hora.',
        BOTAO: 'Confirmar e-mail',
        RODAPE: 'Não criou uma conta no RéguaPro? É só ignorar este e-mail.',
      }),
      resetPasswordTemplate: modelo('Redefina sua senha do RéguaPro', {
        TITULO: 'Crie uma nova senha',
        TEXTO: 'Recebemos um pedido para trocar a senha da conta %EMAIL% no RéguaPro.',
        BOTAO: 'Criar nova senha',
        RODAPE: 'Não pediu? Ignore este e-mail. Sua senha continua a mesma.',
      }),
    },
  },
}

const cliente = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] }).getClient()
const campos = ['callbackUri', 'verifyEmailTemplate', 'resetPasswordTemplate'].map((c) => `notification.sendEmail.${c}`).join(',')
const r = await cliente.request({
  url: `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJETO}/config?updateMask=${campos}`,
  method: 'PATCH',
  data: config,
})
const se = r.data.notification.sendEmail
console.log('ok:', se.callbackUri, '|', se.verifyEmailTemplate.subject, '|', se.resetPasswordTemplate.subject)
