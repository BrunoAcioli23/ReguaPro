import { Contato, DocLegal } from './DocLegal'

export default function Privacidade() {
  return (
    <DocLegal titulo="Política de privacidade" atualizado="11/12/2026">
      <section>
        <h2>1. Quem trata os dados</h2>
        <p>
          O RéguaPro é um sistema usado por barbearias. Os dados da <strong>conta da barbearia</strong> são tratados pelo RéguaPro, como controlador. Os dados dos{' '}
          <strong>clientes da barbearia</strong> (quem entra na fila, marca horário ou é atendido) pertencem à barbearia, que é a controladora; o RéguaPro só os guarda e
          processa em nome dela, como operador, seguindo a Lei Geral de Proteção de Dados (Lei 13.709/2018).
        </p>
      </section>

      <section>
        <h2>2. Quais dados guardamos</h2>
        <ul>
          <li>
            <strong>Da barbearia:</strong> nome da barbearia e do responsável, e-mail de acesso, telefone, endereço, logo, serviços, preços e horários.
          </li>
          <li>
            <strong>Para cobrança:</strong> nome ou razão social e CPF ou CNPJ, enviados ao Asaas para emitir as cobranças. Não guardamos dados de cartão.
          </li>
          <li>
            <strong>Dos clientes da barbearia:</strong> nome e, se a pessoa informar, telefone; horários marcados, lugar na fila e atendimentos registrados pela barbearia.
          </li>
          <li>
            <strong>No navegador:</strong> o próprio celular guarda o lugar na fila e os horários marcados, para a pessoa não precisar digitar de novo. Não usamos cookies de
            propaganda nem de rastreamento.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Para que usamos</h2>
        <ul>
          <li>Fazer o sistema funcionar: mostrar a fila, a agenda, os relatórios e o histórico de cada cliente para a barbearia.</li>
          <li>Permitir que a barbearia chame o cliente, inclusive pelo WhatsApp, quando ele informar o número.</li>
          <li>Cobrar a assinatura e dar suporte à barbearia.</li>
        </ul>
        <p>Não vendemos dados e não usamos os dados dos clientes das barbearias para nenhum outro fim.</p>
      </section>

      <section>
        <h2>4. Com quem compartilhamos</h2>
        <ul>
          <li>
            <strong>Google (Firebase):</strong> hospeda o banco de dados e o login. Os servidores podem ficar fora do Brasil, com as garantias previstas na LGPD.
          </li>
          <li>
            <strong>Asaas:</strong> processa os pagamentos das assinaturas.
          </li>
          <li>
            <strong>Hostinger:</strong> hospeda o servidor que se comunica com o Asaas.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Por quanto tempo</h2>
        <p>
          Os dados ficam guardados enquanto a conta da barbearia existir. Quando a conta é encerrada, apagamos os dados em até 30 dias, salvo o que a lei obriga a manter (por
          exemplo, registros de pagamento).
        </p>
      </section>

      <section>
        <h2>6. Segurança</h2>
        <p>
          Cada barbearia só acessa os próprios dados, por regras de acesso aplicadas no servidor. A comunicação é sempre criptografada (HTTPS). O nome e o telefone de quem
          entra na fila não ficam visíveis para outros clientes.
        </p>
      </section>

      <section>
        <h2>7. Seus direitos</h2>
        <p>
          Você pode pedir acesso, correção, cópia ou exclusão dos seus dados. Se você é <strong>cliente de uma barbearia</strong>, faça o pedido à própria barbearia; nós a
          ajudamos a atender. Se você é <strong>dono de barbearia</strong>, fale com a gente: <Contato />.
        </p>
      </section>

      <section>
        <h2>8. Mudanças</h2>
        <p>Se esta política mudar, a data no topo é atualizada e as barbearias são avisadas pelo painel ou por e-mail.</p>
      </section>
    </DocLegal>
  )
}
