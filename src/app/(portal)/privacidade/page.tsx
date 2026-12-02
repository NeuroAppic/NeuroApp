import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocument, LegalTable } from "@/components/layout/legal-document";
import { GEMINI_PLAN, LEGAL_ENTITY, PRIVACY_POLICY_UPDATED_AT } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de privacidade" };

/**
 * Política de privacidade do Neuro App.
 * Fundamentos: LGPD (Lei 13.709/2018), Marco Civil da Internet (Lei 12.965/2014)
 * e Decreto 8.771/2016, ECA (Lei 8.069/1990), ECA Digital (Lei 15.211/2025),
 * Código de Defesa do Consumidor (Lei 8.078/1990) e Lei de Telessaúde (Lei 14.510/2022).
 * Os prazos citados refletem a configuração real do banco (app_settings.retention).
 */
export default function PrivacidadePage() {
  const e = LEGAL_ENTITY;
  return (
    <LegalDocument title="Política de privacidade" updatedAt={PRIVACY_POLICY_UPDATED_AT}>
      <h2 id="resumo">Resumo em linguagem simples</h2>
      <ul>
        <li>Você pode conversar sem criar conta e sem dizer seu nome, e-mail ou diagnóstico.</li>
        <li>
          O que você escreve pode revelar informações sobre sua <strong>saúde emocional</strong>. A lei chama isso de
          dado sensível. Só tratamos essas informações com o seu <strong>consentimento</strong>, que você dá ao enviar a
          primeira mensagem, depois de ver o aviso junto ao campo de mensagem.
        </li>
        <li>
          A conversa começa com uma <strong>inteligência artificial</strong> (IA). Ela não é uma pessoa. Se você pedir, um
          profissional da equipe pode ler a conversa para atender você.
        </li>
        <li>
          As mensagens ficam guardadas em servidores <strong>fora do Brasil</strong> (Estados Unidos), usados para guardar a
          conversa e gerar as respostas da IA.
        </li>
        <li>Não vendemos dados, não mostramos anúncios e não criamos perfis para publicidade.</li>
        <li>
          Você pode baixar seus dados, apagar conversas ou apagar tudo a qualquer momento, em{" "}
          <Link href="/conta">Minha conta</Link>.
        </li>
        <li>Sons, jogos e a página de ajuda funcionam sem guardar nenhum dado seu no servidor.</li>
      </ul>

      <h2 id="controlador">1. Quem é responsável pelos seus dados</h2>
      <p>
        O responsável pelo tratamento (controlador) é <strong>{e.controllerName}</strong>, {e.controllerDocument},{" "}
        {e.controllerAddress}, e-mail <strong>{e.contactEmail}</strong> (LGPD, art. 9º, III e IV).
      </p>
      <p>
        O encarregado pelo tratamento de dados pessoais (DPO) é <strong>{e.dpoName}</strong>, e-mail{" "}
        <strong>{e.dpoEmail}</strong>. Ele recebe pedidos, reclamações e comunicações sobre seus dados (LGPD, art. 41).
      </p>
      <p>
        O Neuro App é um projeto gratuito, em desenvolvimento, oferecido com finalidade de estudo. Mesmo assim, por ser
        aberto ao público, segue a Lei Geral de Proteção de Dados (LGPD) e as demais leis brasileiras aplicáveis.
      </p>

      <h2 id="dados">2. Quais dados tratamos</h2>
      <ul>
        <li>
          <strong>Identificador de sessão:</strong> um código aleatório criado quando você envia a primeira mensagem, como
          visitante anônimo ou com conta. Ele fica num cookie essencial do seu navegador.
        </li>
        <li>
          <strong>Mensagens:</strong> o que você escreve e as respostas da IA e da equipe. Podem conter dados sensíveis de
          saúde que você escolhe compartilhar.
        </li>
        <li>
          <strong>Sinais de segurança:</strong> um nível de atenção (nenhum, atenção, alto ou crítico) calculado
          automaticamente a partir das mensagens, para mostrar contatos de ajuda e priorizar o atendimento humano. Os
          registros técnicos guardam só o nível, nunca o texto.
        </li>
        <li>
          <strong>Registro do consentimento:</strong> data, hora e versão desta política que você aceitou (LGPD, art. 8º,
          § 2º).
        </li>
        <li>
          <strong>Histórico da conversa:</strong> horários, mudanças de estado (IA, aguardando pessoa, em atendimento,
          encerrada) e qual profissional atendeu.
        </li>
        <li>
          <strong>Preferências:</strong> tema, tamanho do texto, baixo estímulo e jeito das respostas. Ficam no seu
          navegador e, se você tiver conta, também na conta.
        </li>
        <li>
          <strong>Apelido e e-mail:</strong> somente se você criar uma conta.
        </li>
        <li>
          <strong>Uso da IA:</strong> quantidade de palavras processadas, tempo de resposta e resultado (ok ou erro), sem o
          conteúdo.
        </li>
        <li>
          <strong>Equipe:</strong> de profissionais e administradores, tratamos e-mail, nome exibido, papel e registros de
          acesso às conversas.
        </li>
      </ul>
      <p>
        Não pedimos documentos, localização, contatos, fotos ou dados de pagamento. Não guardamos o endereço IP no nosso
        banco de dados. Os provedores de hospedagem mantêm registros técnicos de curta duração, que podem incluir o IP,
        para segurança e funcionamento.
      </p>

      <h2 id="finalidades">3. Para que usamos e com qual base legal</h2>
      <LegalTable caption="Finalidades e bases legais do tratamento">
        <thead>
          <tr>
            <th scope="col">Finalidade</th>
            <th scope="col">Dados</th>
            <th scope="col">Base legal (LGPD)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Conversar com você pela IA e guardar o histórico para dar continuidade</td>
            <td>Mensagens, identificador de sessão</td>
            <td>Consentimento específico e destacado para dados sensíveis (art. 11, I)</td>
          </tr>
          <tr>
            <td>Atendimento por um profissional, quando você pedir</td>
            <td>Mensagens, histórico da conversa</td>
            <td>
              Consentimento (art. 11, I) e tutela da saúde em procedimento realizado por profissional de saúde (art. 11,
              II, “f”)
            </td>
          </tr>
          <tr>
            <td>Identificar sinais de risco e mostrar contatos de ajuda (CVV 188, SAMU 192)</td>
            <td>Mensagens, sinais de segurança</td>
            <td>Proteção da vida e da incolumidade física (art. 11, II, “e”)</td>
          </tr>
          <tr>
            <td>Guardar o registro do atendimento profissional pelo prazo exigido pelo conselho profissional</td>
            <td>Mensagens e histórico de conversas atendidas</td>
            <td>Cumprimento de obrigação legal ou regulatória (art. 11, II, “a”, e art. 16, I)</td>
          </tr>
          <tr>
            <td>Guardar e processar seus dados em servidores fora do Brasil</td>
            <td>Mensagens e dados da conta</td>
            <td>Consentimento específico e em destaque para a transferência (art. 33, VIII) — ver item 6</td>
          </tr>
          <tr>
            <td>Conta, preferências e acesso da equipe</td>
            <td>E-mail, apelido, preferências, dados da equipe</td>
            <td>Execução de contrato ou de procedimentos preliminares, a seu pedido (art. 7º, V)</td>
          </tr>
          <tr>
            <td>Segurança, prevenção de abuso, limites de uso e auditoria de acessos</td>
            <td>Metadados de uso, registros de acesso da equipe</td>
            <td>Legítimo interesse (art. 7º, IX) e prestação de contas (art. 6º, X)</td>
          </tr>
          <tr>
            <td>Comprovar que você consentiu</td>
            <td>Registro do consentimento</td>
            <td>Exercício regular de direitos e ônus da prova do controlador (art. 7º, VI, e art. 8º, § 2º)</td>
          </tr>
        </tbody>
      </LegalTable>
      <p>
        <strong>Se você não consentir</strong>, não conseguimos oferecer a conversa, porque ela depende de guardar e
        processar o que você escreve (LGPD, art. 9º, § 3º, e art. 18, VIII). Sons, jogos e a página de ajuda continuam
        disponíveis sem isso.
      </p>
      <p>
        Não usamos seus dados para publicidade, não os vendemos e não os usamos para treinar modelos de inteligência
        artificial. Veja no item 4 o que vale para o provedor de IA.
      </p>

      <h2 id="ia">4. Inteligência artificial</h2>
      <ul>
        <li>
          As respostas automáticas são geradas pelo <strong>Google Gemini</strong> (Google LLC). A cada resposta, enviamos
          ao Google as instruções do assistente e um trecho recente da conversa, sem seu e-mail ou identificador. Se você
          tiver informado um apelido, ele pode ser incluído para a IA chamar você por ele.
        </li>
        {GEMINI_PLAN === "gratuito" ? (
          <li>
            <strong>Atenção:</strong> nesta fase usamos o plano gratuito da API do Gemini. Pelos termos do Google, nesse
            plano o conteúdo enviado pode ser usado para melhorar os produtos do Google e pode ser lido por revisores
            humanos. Por isso, evite escrever nome completo, endereço, documentos ou outros dados que identifiquem você.
          </li>
        ) : (
          <li>
            Usamos o plano pago da API do Gemini. Nesse plano, o Google não usa o conteúdo para treinar ou melhorar seus
            modelos e o retém apenas pelo tempo limitado previsto nos seus termos, para monitorar abusos.
          </li>
        )}
        <li>
          A IA não é uma pessoa, não é profissional de saúde, não faz diagnósticos e pode errar. A tela sempre mostra se
          quem responde é a IA ou uma pessoa.
        </li>
        <li>
          O nível de atenção (item 2) é calculado de forma automática e serve apenas para mostrar contatos de ajuda e
          priorizar o atendimento humano. Ele não limita seus direitos nem seu acesso ao serviço. Você pode pedir
          informações sobre os critérios e a revisão dessa classificação por uma pessoa (LGPD, art. 20).
        </li>
      </ul>

      <h2 id="compartilhamento">5. Com quem compartilhamos</h2>
      <p>Compartilhamos dados apenas com quem é necessário para o serviço funcionar (operadores, LGPD, art. 39):</p>
      <ul>
        <li>
          <strong>Supabase Inc.</strong> — banco de dados, autenticação e mensagens em tempo real (servidores nos EUA).
        </li>
        <li>
          <strong>Vercel Inc.</strong> — hospedagem do site e do servidor da aplicação (EUA).
        </li>
        <li>
          <strong>Google LLC</strong> — geração das respostas da IA (Gemini), conforme o item 4.
        </li>
        <li>
          <strong>Profissionais da equipe</strong> — leem uma conversa somente quando ela é encaminhada para atendimento
          humano. Administradores não leem conversas. Todo acesso de profissional ao conteúdo fica registrado.
        </li>
        <li>
          <strong>Autoridades</strong> — somente por ordem judicial ou obrigação legal (Marco Civil da Internet, arts. 7º,
          II e III, 10 e 15, § 3º).
        </li>
      </ul>

      <h2 id="transferencia">6. Transferência internacional</h2>
      <p>
        Os provedores listados no item 5 guardam e processam os dados nos Estados Unidos. Essa transferência se baseia no
        seu <strong>consentimento específico e em destaque</strong>, pedido junto ao campo de mensagem, separado das
        demais finalidades (LGPD, art. 33, VIII). Além disso, os provedores se comprometem contratualmente com
        confidencialidade, segurança e uso dos dados apenas para prestar o serviço.
      </p>

      <h2 id="retencao">7. Por quanto tempo guardamos</h2>
      <LegalTable caption="Prazos de guarda dos dados">
        <thead>
          <tr>
            <th scope="col">Dado</th>
            <th scope="col">Prazo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Conversa parada (sem mensagens novas)</td>
            <td>Encerrada automaticamente após 24 horas e arquivada 7 dias depois</td>
          </tr>
          <tr>
            <td>Conversa sem atendimento profissional</td>
            <td>Apagada 180 dias após a última mensagem</td>
          </tr>
          <tr>
            <td>Conversa com atendimento profissional</td>
            <td>
              5 anos após a última mensagem, como registro do atendimento exigido pelas normas do Conselho Federal de
              Psicologia (LGPD, art. 16, I)
            </td>
          </tr>
          <tr>
            <td>Sessão de visitante anônimo inativa</td>
            <td>Apagada após 90 dias sem uso</td>
          </tr>
          <tr>
            <td>Metadados de uso da IA (sem conteúdo)</td>
            <td>400 dias</td>
          </tr>
          <tr>
            <td>Conta, preferências e registros de consentimento</td>
            <td>Enquanto a conta existir; apagados quando você exclui a conta</td>
          </tr>
          <tr>
            <td>Cópias de segurança</td>
            <td>Substituídas em até 30 dias. Um dado apagado pode ficar nesse período só na cópia, sem uso</td>
          </tr>
          <tr>
            <td>Preferências, jogos e player guardados no seu aparelho</td>
            <td>Até você limpar os dados do navegador</td>
          </tr>
        </tbody>
      </LegalTable>
      <p>
        A limpeza é feita automaticamente todos os dias. Quando o prazo termina, os dados são eliminados (LGPD, arts. 15 e
        16). Uma conversa pode ser mantida por mais tempo somente por ordem judicial ou obrigação legal.
      </p>

      <h2 id="direitos">8. Seus direitos</h2>
      <p>Pela LGPD (art. 18), você pode pedir a qualquer momento, sem custo:</p>
      <ol>
        <li>confirmação de que tratamos seus dados;</li>
        <li>acesso aos seus dados;</li>
        <li>correção de dados incompletos, inexatos ou desatualizados;</li>
        <li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;</li>
        <li>portabilidade dos seus dados;</li>
        <li>eliminação dos dados tratados com seu consentimento;</li>
        <li>informação sobre com quem compartilhamos seus dados;</li>
        <li>informação sobre a possibilidade de não consentir e as consequências;</li>
        <li>revogação do consentimento.</li>
      </ol>
      <p>
        <strong>Como exercer:</strong> em <Link href="/conta">Minha conta</Link> você baixa seus dados (acesso e
        portabilidade), apaga conversas e apaga tudo, o que também revoga o consentimento. Para os demais pedidos, escreva
        para <strong>{e.dpoEmail}</strong>. Respondemos de forma simplificada imediatamente, ou com uma declaração completa
        em até 15 dias (LGPD, art. 19). Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em
        gov.br/anpd (art. 18, § 1º).
      </p>
      <p>
        Se a conversa foi atendida por um profissional, parte dos dados pode precisar ser mantida pelo prazo do item 7,
        mesmo após o pedido de exclusão (LGPD, art. 16, I). Nesse caso, explicamos o motivo e o prazo.
      </p>

      <h2 id="cookies">9. Cookies e armazenamento no aparelho</h2>
      <p>Usamos apenas o que é estritamente necessário para o serviço funcionar:</p>
      <ul>
        <li>
          <strong>Cookie de sessão</strong> (prefixo <code>sb-</code>): mantém sua conversa ou conta conectada.
        </li>
        <li>
          <strong>Armazenamento local</strong> do navegador: preferências de acessibilidade, progresso dos jogos e o último
          som tocado. Esses dados ficam só no seu aparelho.
        </li>
      </ul>
      <p>
        Não usamos cookies de publicidade, de análise de audiência nem de rastreamento entre sites. As fontes do site são
        servidas pelo próprio Neuro App, sem chamar serviços externos.
      </p>

      <h2 id="criancas">10. Crianças e adolescentes</h2>
      <p>
        O Neuro App pode ser usado por pessoas de qualquer idade. Tratamos dados de crianças e adolescentes sempre no seu
        melhor interesse (LGPD, art. 14; Estatuto da Criança e do Adolescente; Estatuto Digital da Criança e do
        Adolescente, Lei 15.211/2025).
      </p>
      <ul>
        <li>
          <strong>Menores de 12 anos</strong> devem usar o Neuro App com um dos pais ou responsável legal, a quem cabe dar
          o consentimento (LGPD, art. 14, § 1º). Ao enviar a primeira mensagem, quem usa declara ter 12 anos ou mais, ou
          estar com o consentimento do responsável.
        </li>
        <li>
          <strong>Adolescentes</strong> podem usar o serviço. Recomendamos que pais e responsáveis acompanhem o uso.
        </li>
        <li>
          O serviço já funciona, por padrão, no modo mais protetivo: não exige cadastro, não pede dados de identificação,
          não tem anúncios, não cria perfis comportamentais, não tem rede social entre usuários e não incentiva o uso
          contínuo (Lei 15.211/2025, arts. 7º, 8º, 22 e 26).
        </li>
        <li>
          A IA é orientada a não fornecer instruções sobre automutilação, suicídio ou outras práticas prejudiciais e a
          indicar ajuda profissional (Lei 15.211/2025, art. 6º, III).
        </li>
        <li>
          <strong>Pais e responsáveis</strong> podem pedir acesso aos dados ou a exclusão da conversa de uma criança pelo
          e-mail <strong>{e.dpoEmail}</strong>. Para relatar uma violação aos direitos de crianças e adolescentes, escreva
          para <strong>{e.contactEmail}</strong> (Lei 15.211/2025, art. 28).
        </li>
      </ul>

      <h2 id="seguranca">11. Segurança</h2>
      <ul>
        <li>Conexão criptografada (HTTPS) e dados criptografados no armazenamento do provedor de banco de dados.</li>
        <li>
          Controle de acesso por papéis, verificado no servidor e no banco de dados: cada pessoa só acessa as próprias
          conversas; profissionais só acessam conversas encaminhadas para atendimento.
        </li>
        <li>Registro de auditoria de todo acesso de profissional ao conteúdo das conversas.</li>
        <li>Coleta mínima: não pedimos dados de identificação para conversar.</li>
      </ul>
      <p>
        Em caso de incidente de segurança que possa causar risco ou dano relevante, avisaremos você e a ANPD no prazo
        definido pela autoridade (LGPD, art. 48).
      </p>

      <h2 id="alteracoes">12. Alterações desta política</h2>
      <p>
        Se mudarmos algo importante, como finalidades, prazos ou com quem compartilhamos, avisaremos em destaque no site.
        Quando a mudança depender do seu consentimento, pediremos um novo antes da próxima conversa, e você poderá recusar
        (LGPD, art. 8º, § 6º, e art. 9º, § 2º).
      </p>

      <h2 id="contato">13. Contato</h2>
      <p>
        Dúvidas sobre esta política ou sobre seus dados: <strong>{e.dpoEmail}</strong> (encarregado) ou{" "}
        <strong>{e.contactEmail}</strong>. Veja também os <Link href="/termos">Termos de uso</Link>.
      </p>
    </LegalDocument>
  );
}
