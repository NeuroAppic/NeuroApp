import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument } from "@/components/layout/legal-document";
import { LEGAL_ENTITY, PRIVACY_POLICY_UPDATED_AT } from "@/lib/legal";

export const metadata: Metadata = { title: "Termos de uso" };

/**
 * Termos de uso do Neuro App.
 * Fundamentos: Código de Defesa do Consumidor (Lei 8.078/1990), Marco Civil da
 * Internet (Lei 12.965/2014), Decreto 7.962/2013, LGPD (Lei 13.709/2018), ECA e
 * ECA Digital (Leis 8.069/1990 e 15.211/2025), Lei de Telessaúde (Lei 14.510/2022),
 * Lei Brasileira de Inclusão (Lei 13.146/2015) e Lei 12.764/2012 (pessoas autistas).
 */
export default function TermosPage() {
  const e = LEGAL_ENTITY;
  return (
    <LegalDocument title="Termos de uso" updatedAt={PRIVACY_POLICY_UPDATED_AT}>
      <h2 id="resumo">Resumo em linguagem simples</h2>
      <ul>
        <li>O Neuro App é gratuito e oferece conversa com uma IA, atendimento humano quando houver alguém disponível, sons e jogos tranquilos.</li>
        <li>
          <strong>Não é serviço de emergência.</strong> Em perigo, ligue <a href="tel:192">192</a> (SAMU) ou{" "}
          <a href="tel:188">188</a> (CVV, 24 horas).
        </li>
        <li>A IA não é uma pessoa nem profissional de saúde, e pode errar.</li>
        <li>Use com respeito. Seus direitos de consumidor continuam valendo.</li>
      </ul>

      <h2 id="quem">1. Quem oferece o serviço</h2>
      <p>
        O Neuro App é oferecido por <strong>{e.controllerName}</strong>, {e.controllerDocument}, {e.controllerAddress},
        e-mail <strong>{e.contactEmail}</strong> (Decreto 7.962/2013, art. 2º). É um projeto gratuito, em
        desenvolvimento, com finalidade de estudo.
      </p>
      <p>
        Ao usar o Neuro App, você concorda com estes termos. O tratamento dos seus dados está na{" "}
        <Link href="/privacidade">Política de privacidade</Link>, que faz parte destes termos.
      </p>

      <h2 id="servico">2. O que o Neuro App oferece</h2>
      <ul>
        <li>Conversa com um assistente virtual de inteligência artificial, no seu ritmo, sem cadastro.</li>
        <li>Pedido de atendimento por um profissional da equipe, quando houver alguém disponível.</li>
        <li>Sons relaxantes e jogos tranquilos, que funcionam sem guardar dados no servidor.</li>
        <li>Contatos de ajuda em situações de crise (CVV, SAMU, Polícia Militar), sempre a um toque.</li>
      </ul>
      <p>O serviço é gratuito, sem anúncios e sem compras dentro do aplicativo.</p>

      <h2 id="limites">3. O que o Neuro App não é</h2>
      <ul>
        <li>
          <strong>Não é serviço de emergência.</strong> Não há monitoramento contínuo nem envio de socorro. Em perigo
          imediato, ligue 192 (SAMU), 190 (Polícia) ou 188 (CVV).
        </li>
        <li>
          <strong>A IA não substitui profissionais de saúde.</strong> Ela não faz diagnósticos, não indica medicamentos e
          não faz tratamento. As respostas são automáticas e podem conter erros.
        </li>
        <li>
          <strong>Não garantimos atendimento humano imediato.</strong> A tela mostra com honestidade se há alguém
          disponível, sem tempo de espera inventado.
        </li>
        <li>A detecção automática de risco pode falhar. Se você está em perigo, não espere: ligue para os números acima.</li>
      </ul>

      <h2 id="ia">4. Inteligência artificial</h2>
      <p>
        Você sempre saberá se quem responde é a IA ou uma pessoa: a conversa mostra isso no topo e em cada mensagem. A IA
        segue instruções para acolher com respeito, não julgar, não incentivar comportamentos prejudiciais e indicar
        ajuda profissional e serviços de emergência quando necessário. Não tome decisões sobre saúde, medicamentos ou
        segurança com base apenas nas respostas da IA.
      </p>

      <h2 id="profissionais">5. Atendimento por profissionais</h2>
      <p>
        O atendimento humano é feito por psicólogos da equipe, responsáveis pela própria atuação, conforme o Código de
        Ética Profissional do Psicólogo, as normas do Conselho Federal de Psicologia para serviços por meios de tecnologia
        e a Lei de Telessaúde (Lei 14.510/2022). A administração do Neuro App cria as contas da equipe e é responsável por
        confirmar que cada profissional tem registro ativo no Conselho Regional de Psicologia.
      </p>
      <ul>
        <li>O atendimento só começa se você pedir, e você pode encerrá-lo quando quiser.</li>
        <li>O profissional decide com autonomia se o atendimento on-line é adequado e pode recomendar atendimento presencial.</li>
        <li>O conteúdo do atendimento é confidencial e segue o sigilo profissional.</li>
      </ul>

      <h2 id="idade">6. Idade</h2>
      <p>
        O Neuro App pode ser usado por pessoas de qualquer idade. <strong>Menores de 12 anos</strong> devem usar com um
        dos pais ou responsável legal, que dá o consentimento para o tratamento dos dados (LGPD, art. 14, § 1º).
        Recomendamos que pais e responsáveis acompanhem o uso por adolescentes. Veja o item 10 da{" "}
        <Link href="/privacidade#criancas">Política de privacidade</Link>.
      </p>

      <h2 id="uso">7. Uso adequado</h2>
      <p>Para manter o espaço seguro para todos, não é permitido:</p>
      <ul>
        <li>ofender, ameaçar, assediar ou discriminar profissionais da equipe ou outras pessoas;</li>
        <li>enviar conteúdo ilegal, inclusive qualquer conteúdo de exploração ou abuso de crianças e adolescentes;</li>
        <li>tentar acessar conversas de outras pessoas, burlar limites de uso ou atacar o serviço;</li>
        <li>usar robôs ou automações para enviar mensagens em massa.</li>
      </ul>
      <p>
        Em caso de violação, podemos limitar ou suspender o acesso, com aviso e explicação sempre que possível. Conteúdo de
        exploração ou abuso sexual de crianças e adolescentes será removido e comunicado às autoridades (Lei 15.211/2025,
        art. 27). Para denunciar, escreva para <strong>{e.contactEmail}</strong>.
      </p>

      <h2 id="conteudo">8. Seu conteúdo e o conteúdo do Neuro App</h2>
      <p>
        O que você escreve continua sendo seu. Você nos autoriza a usar esse conteúdo apenas para prestar o serviço, como
        descrito na Política de privacidade. A marca, as logos, os textos, os sons e os jogos do Neuro App são protegidos
        por direitos autorais e não podem ser copiados para outros fins sem autorização.
      </p>

      <h2 id="acessibilidade">9. Acessibilidade</h2>
      <p>
        O Neuro App é projetado para pessoas autistas, neurodivergentes e com deficiência, seguindo as diretrizes
        internacionais de acessibilidade (WCAG 2.2, nível AA), conforme a Lei Brasileira de Inclusão (Lei 13.146/2015,
        art. 63) e a Lei 12.764/2012. Você pode ajustar tema, tamanho do texto, movimento e estímulos em{" "}
        <Link href="/configuracoes">Configurações</Link>. Se encontrar alguma barreira, avise pelo e-mail{" "}
        <strong>{e.contactEmail}</strong>.
      </p>

      <h2 id="responsabilidade">10. Disponibilidade e responsabilidade</h2>
      <p>
        Trabalhamos para manter o serviço disponível e seguro, mas ele pode ficar fora do ar por manutenção, falhas de
        provedores ou de conexão. Respondemos pelos danos causados pelo serviço nos termos da lei. Nada nestes termos
        limita ou exclui os direitos garantidos pelo Código de Defesa do Consumidor (Lei 8.078/1990).
      </p>

      <h2 id="alteracoes">11. Alterações</h2>
      <p>
        Podemos atualizar estes termos para refletir mudanças no serviço ou na lei. Mudanças importantes serão avisadas
        em destaque no site antes de valerem. Se você não concordar, pode deixar de usar o serviço e apagar seus dados em{" "}
        <Link href="/conta">Minha conta</Link>.
      </p>

      <h2 id="foro">12. Lei aplicável e foro</h2>
      <p>
        Estes termos seguem as leis brasileiras. Eventuais disputas podem ser resolvidas no foro do seu domicílio (Código
        de Defesa do Consumidor, art. 101, I; Marco Civil da Internet, art. 8º, parágrafo único, II).
      </p>

      <h2 id="contato">13. Contato</h2>
      <p>
        Dúvidas, sugestões, reclamações ou denúncias: <strong>{e.contactEmail}</strong>. Pedidos sobre dados pessoais:{" "}
        <strong>{e.dpoEmail}</strong> (encarregado).
      </p>
    </LegalDocument>
  );
}
