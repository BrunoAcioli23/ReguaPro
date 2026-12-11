# Servidor de pagamentos (Asaas)

Pequeno serviço em Node que fica na VPS. Ele faz duas coisas:

1. **`POST /assinar`**: a barbearia logada escolhe o plano. O servidor cria o cliente e a assinatura no Asaas e devolve o link de pagamento (Pix, boleto ou cartão).
2. **`POST /asaas/webhook`**: o Asaas avisa os pagamentos. O servidor libera mais um mês, marca como atrasada ou cancela, direto no Firestore.

O webhook só mexe em assinaturas criadas por este servidor. Pagamentos dos seus outros sistemas no mesmo Asaas são ignorados.

A chave do Asaas e a conta de serviço do Firebase ficam só na VPS. O navegador nunca as vê, e o preço de cada plano é definido aqui, não no site.

---

## Instalação na VPS (Ubuntu)

### 1. Endereço (DNS)

No painel onde fica o DNS de `efforedevelopment.com.br`, crie um registro:

| Tipo | Nome | Valor |
|---|---|---|
| A | `api.reguapro` | IP da VPS |

### 2. Node 22

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v   # precisa ser 20.6 ou mais
```

### 3. Arquivos

Do seu computador, copie a pasta `server` (sem `node_modules`) para a VPS:

```bash
scp -r server/index.mjs server/package.json server/package-lock.json server/.env.exemplo usuario@IP_DA_VPS:/tmp/reguapro/
```

Na VPS:

```bash
sudo mkdir -p /opt/reguapro-pagamentos
sudo cp /tmp/reguapro/* /tmp/reguapro/.env.exemplo /opt/reguapro-pagamentos/
cd /opt/reguapro-pagamentos
sudo npm ci --omit=dev
```

### 4. Conta de serviço do Firebase

No [console do Firebase](https://console.firebase.google.com/project/reguapro-4a4ce/settings/serviceaccounts/adminsdk), vá em **Configurações do projeto > Contas de serviço > Gerar nova chave privada**. Isso é grátis. Envie o arquivo para a VPS como `/opt/reguapro-pagamentos/firebase-conta-servico.json`.

> Esse arquivo dá acesso total ao banco. Nunca coloque no GitHub nem mande por WhatsApp.

### 5. Configuração

```bash
cd /opt/reguapro-pagamentos
sudo cp .env.exemplo .env
sudo nano .env        # preencha ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN
openssl rand -hex 32  # gera um bom ASAAS_WEBHOOK_TOKEN
sudo useradd --system --no-create-home reguapro || true
sudo chown -R reguapro:reguapro /opt/reguapro-pagamentos
sudo chmod 600 .env firebase-conta-servico.json
```

**Comece pelo sandbox:** `ASAAS_URL=https://api-sandbox.asaas.com/v3`, com a chave do sandbox. A conta de testes é criada em [sandbox.asaas.com](https://sandbox.asaas.com).

### 6. Deixar rodando sempre (systemd)

`/etc/systemd/system/reguapro-pagamentos.service`:

```ini
[Unit]
Description=RéguaPro pagamentos (Asaas)
After=network.target

[Service]
User=reguapro
WorkingDirectory=/opt/reguapro-pagamentos
ExecStart=/usr/bin/node --env-file=.env index.mjs
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now reguapro-pagamentos
sudo journalctl -u reguapro-pagamentos -f   # ver os logs
curl http://127.0.0.1:8787/saude            # {"ok":true}
```

### 7. HTTPS

O serviço só escuta em `127.0.0.1:8787`. Um proxy na frente cuida do HTTPS.

**Se a VPS já tem nginx** (outros sistemas):

```nginx
server {
    server_name api.reguapro.efforedevelopment.com.br;
    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
    }
}
```

```bash
sudo certbot --nginx -d api.reguapro.efforedevelopment.com.br
```

**Se a VPS não tem nada nas portas 80/443**, o Caddy é mais simples e faz o HTTPS sozinho. Arquivo `/etc/caddy/Caddyfile`:

```
api.reguapro.efforedevelopment.com.br {
    reverse_proxy 127.0.0.1:8787
}
```

Teste de fora: `https://api.reguapro.efforedevelopment.com.br/saude` deve mostrar `{"ok":true}`.

### 8. Webhook no Asaas

No Asaas (primeiro no sandbox), vá em **Integrações > Webhooks > Adicionar**:

- **URL:** `https://api.reguapro.efforedevelopment.com.br/asaas/webhook`
- **Token de autenticação:** o mesmo `ASAAS_WEBHOOK_TOKEN` do `.env`
- **Versão da API:** v3. **Tipo de envio:** sequencial
- **Eventos:** `PAYMENT_CREATED`, `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `SUBSCRIPTION_DELETED`, `SUBSCRIPTION_INACTIVATED`

### 9. Ligar o site ao servidor

No `.env` da raiz do projeto (o do site), preencha:

```
VITE_API_URL=https://api.reguapro.efforedevelopment.com.br
```

Depois faça commit e push na `main`. Enquanto estiver vazio, o botão "Assinar" abre o WhatsApp.

### 10. Testar e ir para produção

1. No sandbox, crie uma barbearia de teste no site, vá em **Configurações > Assinar** e gere a cobrança.
2. No painel do sandbox do Asaas, marque a cobrança como paga (**Confirmar recebimento**).
3. Em segundos, a barbearia deve aparecer como **Ativa** na tela `/admin`.
   Confira também, em **Clientes** no Asaas, se o cliente entrou no grupo **RéguaPro**. A documentação não diz se o grupo é criado sozinho; se não aparecer, crie um grupo com esse nome no painel do Asaas e gere outra cobrança.
4. Deu certo? No `.env` da VPS, troque `ASAAS_URL=https://api.asaas.com/v3` e a chave pela de produção. Crie o mesmo webhook no Asaas de produção e rode `sudo systemctl restart reguapro-pagamentos`.

## Separar o RéguaPro dos outros projetos

A conta do Asaas é a mesma dos seus outros sistemas. Todo cliente criado por este servidor entra no grupo **RéguaPro** (`ASAAS_GRUPO`). Para ver só o que veio do RéguaPro, filtre as cobranças por esse grupo. O dinheiro continua caindo no mesmo saldo.

Quando o RéguaPro tiver CNPJ próprio, dá para usar uma subconta ou uma conta separada. Só conta de CNPJ cria subconta, e pode haver tarifa. Basta trocar `ASAAS_API_KEY` no `.env` e criar o webhook na conta nova; o código não muda.

## Como funciona o vencimento

- **Cadastro:** 7 dias de teste. A primeira cobrança vence no fim do teste e dá para pagar antes.
- **Pagamento confirmado:** libera até um mês depois do vencimento daquela cobrança, mais `TOLERANCIA_DIAS` (3). O prazo nunca diminui.
- **Cobrança vencida:** a assinatura fica "atrasada", mas o painel continua liberado até o fim da tolerância. Depois disso, fica só para consulta.
- **Assinatura cancelada no Asaas:** fica "cancelada" e o acesso vai até o fim do que já foi pago.
- **Estorno ou chargeback:** não muda nada sozinho. Aparece no log, e você decide na tela `/admin`.
