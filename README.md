# RéguaPro

Gestão para barbearias: atendimentos, clientes, faturamento e agenda online.

**v2** — Vite + React 19 + TypeScript + Tailwind 4 + Firebase (Auth e Firestore, cabe no plano gratuito).
A v1 (HTML/JS puro) está guardada em [`legacy/`](legacy/) só para consulta.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/ (com 404.html para as rotas funcionarem no GitHub Pages)
npm run typecheck
```

### Modo demonstração

```bash
npm run demo       # abre http://localhost:5173 já logado numa barbearia fictícia
```

Troca o Firebase por um banco falso no navegador ([`src/demo/`](src/demo/)), com quatro meses de atendimentos,
clientes e agenda de exemplo. Tudo funciona (registrar, editar, agendar, confirmar) e fica salvo só no
localStorage; "Recomeçar" na faixa do topo gera os dados de novo. Qualquer e-mail e senha entram na
barbearia de exemplo. Esse modo não existe no build de produção.

A config web do Firebase fica em `.env`. Ela não é segredo: a proteção vem das regras.

## Rotas

| Rota | Quem usa |
|---|---|
| `/` | Landing e planos |
| `/entrar`, `/criar-conta` | Dono da barbearia |
| `/painel` | Hoje (faturamento, gráfico, próximos horários) |
| `/painel/fila` | Fila por ordem de chegada: chamar, registrar, QR code (todos os planos) |
| `/painel/fila/cartaz` | Cartaz com o QR code para imprimir |
| `/painel/agenda` | Agenda do dia, confirmar e recusar pedidos (Platinum+) |
| `/painel/atendimentos` | Atendimentos do mês, editar e excluir |
| `/painel/clientes`, `/painel/catalogo` | Clientes, serviços e produtos |
| `/painel/configuracoes` | Dados, logo, horários, agendamento online, plano |
| `/agendar` | Cliente procura a barbearia |
| `/b/:id` | Página de agendamento da barbearia |
| `/meus-agendamentos` | Horários que o cliente marcou neste aparelho |
| `/f/:id` | Fila online: cliente vê quantos aguardam, entra e acompanha a vez |

## Dados (Firestore)

```
estabelecimentos/{uid}            perfil público, plano, horários
  servicos/{id}                   público (a página de agendamento lê)
  produtos/{id}                   privado
  clientes/{id}                   privado, com visitas e total gasto
  atendimentos/{id}               privado
  agendamentos/{id}               privado (nome e telefone do cliente)
  ocupados/{AAAA-MM-DD_HHMM}      público, sem dados pessoais
  fila/{id}                       privado (nome, telefone, token de quem entrou)
  filaPublica/{id}                público, só status e hora de entrada
```

O cliente agenda sem login. Na mesma escrita ele cria o `agendamento` (privado) e um `ocupado` para cada
horário que o serviço cobre. O id do `ocupado` é o próprio horário e as regras só deixam criá-lo uma vez,
então dois clientes nunca ficam com o mesmo horário. Recusar ou cancelar apaga os `ocupados` e libera o horário.

A fila segue a mesma ideia. Quem entra cria, na mesma escrita, `fila/{id}` (privado) e `filaPublica/{id}`
(público, com o mesmo id). As regras só deixam entrar com a fila aberta (`filaAberta` no perfil) e com status
`aguardando`. O aparelho do cliente guarda um token aleatório. Para sair sozinho ele envia esse token, e as regras
conferem com o do documento privado. Chamar, registrar e tirar da fila são feitos só pela barbearia.

## Publicar

1. **Regras do Firebase** (obrigatório antes de usar):
   `firebase deploy --only firestore`
   No console: ative o login por **E-mail/senha** e inclua o domínio do site em *Domínios autorizados*.
   Não precisa de Storage: o logo é reduzido pelo app e fica no documento da barbearia.
2. **Site**: o workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica no GitHub Pages a cada push na `main`
   (*Settings → Pages* com origem **GitHub Actions** e o domínio em *Custom domain*).

## Cadastro de barbearias

Fechado por enquanto: o site manda quem quer usar para o WhatsApp, e as regras do Firestore recusam criar
`estabelecimentos/{uid}`. A conta é criada pelo administrador. Para reabrir, mude `CADASTRO_ABERTO` em
[`src/lib/config.ts`](src/lib/config.ts) e volte a regra de criação comentada em `firestore.rules`.

## Ainda não existe

- Cobrança dos planos (hoje o plano é escolhido livremente).
- Recursos do Empresarial: agenda por barbeiro, comissões, várias unidades.
- Proteção contra spam no agendamento e na fila pública (Firebase App Check é o próximo passo).
- Aviso da fila com a página fechada (notificação push). Hoje o cliente precisa deixar a página aberta.
