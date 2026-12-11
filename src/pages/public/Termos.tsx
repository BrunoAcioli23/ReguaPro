import { Link } from 'react-router'
import { DIAS_TESTE } from '@/lib/config'
import { money } from '@/lib/format'
import { PLANOS } from '@/lib/plans'
import { Contato, DocLegal } from './DocLegal'

export default function Termos() {
  return (
    <DocLegal titulo="Termos de uso" atualizado="11/12/2026">
      <section>
        <h2>1. O que é o RéguaPro</h2>
        <p>
          O RéguaPro é um sistema on-line para barbearias: registro de atendimentos, fila pelo celular, agendamento on-line, cadastro de clientes, serviços e produtos, e
          relatórios de faturamento. Ao criar uma conta, a barbearia (chamada aqui de <strong>você</strong>) aceita estes termos.
        </p>
      </section>

      <section>
        <h2>2. Conta</h2>
        <ul>
          <li>Cada conta corresponde a uma barbearia e precisa de um e-mail confirmado.</li>
          <li>Você é responsável por manter sua senha em segredo e por tudo o que for feito com a sua conta.</li>
          <li>As informações da barbearia (nome, endereço, telefone, horários e preços) devem ser verdadeiras, porque aparecem para os seus clientes.</li>
        </ul>
      </section>

      <section>
        <h2>3. Teste grátis</h2>
        <p>
          Toda conta nova tem {DIAS_TESTE} dias grátis no plano escolhido, sem pedir cartão. Se não houver assinatura ao fim do teste, o painel fica só para consulta: seus
          dados continuam guardados, mas não é possível registrar nada novo, e a fila e a agenda on-line param de aceitar clientes.
        </p>
      </section>

      <section>
        <h2>4. Planos e pagamento</h2>
        <ul>
          {PLANOS.map((p) => (
            <li key={p.id}>
              <strong>{p.nome}</strong>: {money(p.preco)} por mês.
            </li>
          ))}
        </ul>
        <p>
          A cobrança é mensal e recorrente, feita pelo Asaas, por Pix, boleto ou cartão. O RéguaPro não vê nem guarda dados de cartão. Se uma mensalidade não for paga até o
          vencimento, o painel fica só para consulta até o pagamento. Os preços podem mudar; se mudarem, avisamos com pelo menos 30 dias de antecedência.
        </p>
      </section>

      <section>
        <h2>5. Cancelamento e reembolso</h2>
        <ul>
          <li>Você pode cancelar quando quiser, sem multa, <Contato>falando com a gente</Contato>. O acesso continua até o fim do mês já pago.</li>
          <li>Até 7 dias depois do primeiro pagamento, você pode desistir e receber o valor de volta (direito de arrependimento, art. 49 do Código de Defesa do Consumidor).</li>
          <li>Depois disso, não há reembolso do mês em andamento.</li>
        </ul>
      </section>

      <section>
        <h2>6. Seus dados e os dos seus clientes</h2>
        <p>
          Os dados que você registra são seus. Os dados dos seus clientes (como nome e telefone) são tratados por você, como controlador, e pelo RéguaPro em seu nome, como
          operador, só para fazer o sistema funcionar. Detalhes na <Link to="/privacidade" className="text-ink underline">política de privacidade</Link>. Você pode pedir uma
          cópia dos seus dados ou a exclusão da conta a qualquer momento.
        </p>
      </section>

      <section>
        <h2>7. Uso permitido</h2>
        <p>
          Não é permitido usar o RéguaPro para atividades ilegais, para enviar mensagens não solicitadas, para tentar acessar dados de outras barbearias ou para sobrecarregar
          o sistema. Contas que fizerem isso podem ser bloqueadas.
        </p>
      </section>

      <section>
        <h2>8. Disponibilidade e responsabilidade</h2>
        <p>
          Trabalhamos para o sistema ficar no ar o tempo todo, mas podem acontecer falhas e manutenções. O RéguaPro não responde por perdas causadas por falta de internet,
          por uso incorreto do sistema ou por informações erradas cadastradas pela barbearia. Nossa responsabilidade se limita ao valor pago nos últimos 3 meses.
        </p>
      </section>

      <section>
        <h2>9. Mudanças nestes termos</h2>
        <p>Se estes termos mudarem, avisamos pelo painel ou por e-mail antes de a mudança valer.</p>
      </section>

      <section>
        <h2>10. Contato</h2>
        <p>
          Dúvidas, cancelamento ou pedidos sobre seus dados: <Contato />.
        </p>
      </section>
    </DocLegal>
  )
}
