/** Textos do site em português do Brasil. Mesma forma e marcadores que es.mjs (a base). */
export default {
  lang: 'pt',
  htmlLang: 'pt-BR',
  locale: 'pt-BR',
  name: 'Português',
  paths: { home: '/pt/', privacy: '/pt/privacidade/', terms: '/pt/termos/' },

  ui: {
    skip: 'Pular para o conteúdo',
    nav: { flow: 'Como funciona', clona: 'Clona', faq: 'Perguntas', privacy: 'Privacidade', terms: 'Termos' },
    language: 'Idioma',
    updated: 'Última atualização: {updated}',
    summary: 'Resumindo',
    contents: 'Conteúdo',
    back: 'Voltar ao início',
    contact: 'Contato',
    rights: '© {year} {operator}. MiMain é um projeto de fãs.',
    draft: 'Rascunho: faltam dados em web/site.local.json. Não publique esta versão.',
  },

  home: {
    title: 'MiMain · Seu main, suas partidas e seu ânimo',
    description:
      'App gratuito para Android que mostra seu campeão principal de League of Legends, seu histórico e seu nível de estresse. Com a Clona, uma mascote que cresce com você.',
    hero: {
      kicker: 'App gratuito para Android',
      h1: 'Seu main, suas partidas e seu ânimo, num relance',
      lead:
        'O MiMain mostra seu campeão principal, suas últimas partidas e como vai sua sessão de League of Legends. E a Clona faz companhia: uma mascote que cresce cada vez que você termina uma partida.',
      store: 'Baixar no Google Play',
      storeSoon: 'Em breve no Google Play',
      test: 'Quero testar',
      testSubject: 'Quero testar o MiMain',
      note: 'Sem anúncios. Sem senhas. Seus dados ficam no seu celular.',
      artAlt:
        'A Clona na forma Ancestral: uma criatura verde com um broto na cabeça, armadura dourada, espada rúnica e asas de folhas douradas.',
    },
    flow: {
      h: 'Como funciona',
      intro: 'Não precisa criar conta: digite seu Riot ID e pronto.',
      sample: 'Capturas do app com dados de exemplo.',
      steps: [
        {
          img: 'login',
          h: 'Digite seu Riot ID',
          p: 'Coloque seu nome, sua tag e seu servidor, como aparecem no cliente do LoL. O MiMain nunca pede sua senha.',
          alt: 'Tela de entrada com os campos de Riot ID, tag e servidor.',
        },
        {
          img: 'home',
          h: 'Veja seu main',
          p: 'Seu campeão mais jogado, com a arte, sua maestria e seu elo na Solo/Duo. O fundo ganha a cor do seu elo.',
          alt: 'Cartão do campeão principal com a arte, a maestria e o elo.',
        },
        {
          img: 'history',
          h: 'Confira suas partidas',
          p: 'Suas últimas 20 partidas, sem poluição: campeão, fila, resultado, KDA e duração. Inclusive as de Arena.',
          alt: 'Histórico com a lista de partidas recentes, vitórias e derrotas.',
        },
        {
          img: 'stress',
          h: 'Como você está?',
          p: 'Você escolhe verde, amarelo ou vermelho. O MiMain mostra o que vê na sua sessão, como derrotas seguidas ou horas de jogo, e sugere uma pausa. A decisão é sua.',
          alt: 'Tela de nível de estresse com os botões verde, amarelo e vermelho.',
        },
        {
          img: 'pet',
          h: 'Cuide da Clona',
          p: 'Ela ganha experiência quando você termina partidas sem AFK, joga em equipe ou cumpre a pausa que escolheu.',
          alt: 'Tela da Clona com o nível, o ânimo e o progresso dela.',
        },
      ],
    },
    clona: {
      h: 'Conheça a Clona',
      lead:
        'A Clona nasce como um broto no dia em que você instala o MiMain e cresce com suas partidas. Cada forma traz equipamento novo, e ela nunca o perde.',
      points: [
        '<strong>O nível dela nunca cai.</strong> A experiência só aumenta.',
        '<strong>Ela premia jogar bem, não só ganhar.</strong> Terminar partidas sem AFK e jogar em equipe dão mais experiência do que vencer.',
        '<strong>O ânimo dela acompanha você.</strong> Sobe e desce com suas partidas recentes e se recupera com o tempo.',
        '<strong>Descansar também conta.</strong> Se você cumprir a pausa que escolheu, a Clona ganha experiência.',
      ],
      level: (n) => `Nível ${n}`,
      stages: [
        { key: 'brote', name: 'Broto', level: 1 },
        { key: 'aprendiz', name: 'Aprendiz', level: 3 },
        { key: 'escudero', name: 'Escudeira', level: 6 },
        { key: 'guardian', name: 'Guardiã', level: 10 },
        { key: 'ancestral', name: 'Ancestral', level: 15 },
      ],
    },
    principles: {
      h: 'Feito para jogadores',
      items: [
        { h: 'Grátis e sem anúncios', p: 'Tudo o que você vê nesta página é grátis, e o app não mostra publicidade.' },
        { h: 'Sem senhas', p: 'Você só digita seu Riot ID. Nunca vamos pedir a senha da sua conta Riot.' },
        { h: 'Seus dados, no seu celular', p: 'Seu Riot ID e o progresso da Clona ficam no seu celular, não num servidor nosso.' },
        { h: 'Só dados oficiais', p: 'Tudo vem da API oficial da Riot Games. Nada de dados ocultos nem calculadoras de MMR.' },
      ],
    },
    faq: {
      h: 'Perguntas frequentes',
      items: [
        {
          q: 'O MiMain é da Riot Games?',
          a: 'Não. É um app feito por fãs que usa a API oficial da Riot. A Riot Games não o endossa nem patrocina.',
        },
        { q: 'Funciona no iPhone?', a: 'Por enquanto, só no Android. A versão para iPhone virá mais tarde.' },
        { q: 'Em quais servidores funciona?', a: 'LAN, LAS, NA, BR, EUW, EUNE, TR, KR, JP e OCE.' },
        {
          q: 'Por que não entro com minha conta Riot?',
          a: 'Hoje o MiMain só precisa do seu Riot ID, porque usa dados públicos do jogo. Quando a Riot liberar o login dela para o MiMain, você poderá entrar com sua conta sem digitar nada.',
        },
        {
          q: 'O app pode fechar o League of Legends?',
          a: 'Não. O MiMain não mexe no seu PC nem no jogo. Se você escolher vermelho, ele encerra sua sessão no app e lembra você de fechar o jogo.',
        },
        {
          q: 'Como apago meus dados?',
          a: 'Saia da conta no app ou apague os dados dele nas configurações do Android. Os detalhes estão na <a href="{privacyPath}#apagar">política de privacidade</a>.',
        },
      ],
    },
  },

  privacy: {
    title: 'Política de privacidade',
    description: 'Quais dados o MiMain usa, onde ficam, com quem são compartilhados e como apagá-los.',
    intro: [
      'Esta política explica quais dados o <strong>MiMain</strong>, o app para Android, e este site usam, com quem são compartilhados e como você pode apagá-los.',
    ],
    summary: [
      'Não pedimos que você crie uma conta nem sua senha da Riot.',
      'Seu Riot ID e o progresso da Clona ficam só no seu celular.',
      'Sem anúncios, sem análise de uso e sem rastreamento. Não vendemos dados.',
      'Para mostrar suas partidas, o app consulta a API oficial da Riot Games pelo servidor do MiMain.',
    ],
    sections: [
      {
        id: 'responsavel',
        h: '1. Quem é o responsável',
        blocks: ['O responsável pelo MiMain é {operator} ({country}). Para qualquer dúvida sobre privacidade, escreva para {emailLink}.'],
      },
      {
        id: 'dados',
        h: '2. Quais dados o app usa',
        blocks: [
          [
            '<strong>Seu Riot ID e seu servidor.</strong> Você os digita ao entrar (por exemplo, “Nome#BR1”). A Riot também devolve o identificador público da sua conta (PUUID). Ficam salvos no celular para você não precisar digitá-los toda vez.',
            '<strong>Dados públicos do jogo</strong> dessa conta: nível de invocador, elo, maestria de campeões e histórico de partidas. O app os pede à API da Riot ao ser aberto ou atualizado e os mantém na memória do celular enquanto você o usa.',
            '<strong>O progresso da Clona:</strong> nível, experiência, ânimo e quais partidas ela já contou. É calculado e salvo só no seu celular.',
            '<strong>Um identificador aleatório de instalação:</strong> 32 caracteres sorteados que o app cria na primeira vez que é aberto. Não vem da sua conta nem do seu celular e não permite saber quem você é. Serve só para dividir o limite de consultas do servidor entre as instalações.',
            '<strong>Se você entrar com sua conta Riot</strong> (quando a Riot liberar isso para o MiMain): você faz login na página da Riot, não no MiMain, e a Riot pede sua permissão. O servidor do MiMain recebe um acesso temporário, usa-o uma única vez para saber seu Riot ID, seu PUUID e seu servidor, e o descarta sem guardar. O MiMain nunca vê sua senha. No seu celular, a conta fica marcada como verificada.',
            '<strong>O idioma e o país do seu celular.</strong> São lidos no próprio celular para escolher o idioma do app e seu servidor padrão. Não são enviados a lugar nenhum.',
          ],
          'O que você escolhe em “Como você está se sentindo agora?” (verde, amarelo ou vermelho) não é enviado a nenhum servidor. A Clona só anota se você cumpriu a pausa ou o descanso, para dar experiência, e isso também fica no seu celular.',
          'O app não usa sua localização, seus contatos, sua câmera, seu microfone nem seus arquivos.',
        ],
      },
      {
        id: 'servidor',
        h: '3. O que acontece com suas consultas',
        blocks: [
          'O app não fala direto com a API da Riot: passa pelo servidor do MiMain, que roda no Cloudflare Workers. Esse servidor acrescenta a chave da API (que nunca fica dentro do app), confere se a consulta é uma das que o MiMain precisa e a repassa à Riot. Para isso, ele recebe:',
          [
            'a consulta, que inclui o Riot ID ou o PUUID da conta que você busca;',
            'seu endereço IP, como qualquer site;',
            'o identificador aleatório de instalação.',
          ],
          'Com o IP e o identificador, o servidor conta quantas consultas são feitas por minuto, para frear abusos. Essa contagem é temporária e não é guardada.',
          'A Cloudflare guarda registros técnicos de cada consulta (o que foi pedido, quando, o resultado e o país aproximado) por até 7 dias. Nós os usamos só para encontrar erros e abusos.',
          'As respostas da Riot, que são dados públicos do jogo, ficam no cache da Cloudflare por até 7 dias, para não repetir as mesmas consultas à Riot.',
        ],
      },
      {
        id: 'terceiros',
        h: '4. Com quem são compartilhados',
        blocks: [
          [
            '<strong>Riot Games</strong> recebe as consultas à API pelo servidor do MiMain. Além disso, seu celular baixa direto dos servidores da Riot (Data Dragon) as imagens dos campeões e outros dados do jogo, então a Riot vê seu IP nesses downloads. Veja o <a href="https://www.riotgames.com/en/privacy-notice">aviso de privacidade</a> dela.',
            '<strong>Cloudflare</strong> hospeda o servidor do MiMain e este site. Veja a <a href="https://www.cloudflare.com/privacypolicy/">política de privacidade</a> dela.',
            '<strong>Google</strong>, se você instalar o MiMain pelo Google Play, trata os dados do download segundo as próprias políticas.',
          ],
          'A Riot e a Cloudflare podem tratar esses dados fora do seu país, por exemplo nos Estados Unidos.',
          'Não vendemos nem alugamos dados, nem os compartilhamos com anunciantes. Só os entregaríamos a uma autoridade se a lei nos obrigar.',
        ],
      },
      {
        id: 'site',
        h: '5. Este site',
        blocks: [
          'Este site não usa cookies, análise de uso, nem fontes ou scripts de outros sites. Só lembra no seu navegador o idioma que você escolhe. A Cloudflare, que o hospeda, processa seu IP para exibi-lo.',
        ],
      },
      {
        id: 'prazos',
        h: '6. Por quanto tempo são guardados',
        blocks: [
          [
            'No seu celular: seu Riot ID, até você sair da conta no app; todo o resto, até você apagar os dados do app ou desinstalá-lo.',
            'Registros técnicos do servidor: até 7 dias.',
            'Cache das respostas da Riot: até 7 dias.',
          ],
        ],
      },
      {
        id: 'apagar',
        h: '7. Como apagar seus dados',
        blocks: [
          [
            '<strong>Sair da conta</strong> no MiMain esquece seu Riot ID. O progresso da Clona dessa conta continua no celular, para você não perdê-la se entrar de novo.',
            'Para apagar tudo, vá em <strong>Configurações → Apps → MiMain → Armazenamento → Limpar dados</strong>, ou desinstale o app.',
          ],
          'O MiMain não guarda seus dados num servidor próprio, então não há conta para apagar. Se tiver dúvidas, escreva para {emailLink}.',
        ],
      },
      {
        id: 'direitos',
        h: '8. Seus direitos',
        blocks: [
          'Você pode pedir acesso aos seus dados, corrigi-los, apagá-los ou se opor ao uso deles, conforme a lei do seu país (no Brasil, a LGPD; no Peru, a Lei 29733). Como quase tudo fica no seu celular, você mesmo pode fazer isso com os passos acima. Para o resto, escreva para {emailLink}. Você também pode recorrer à autoridade de proteção de dados do seu país.',
        ],
      },
      {
        id: 'menores',
        h: '9. Menores de idade',
        blocks: [
          'O MiMain não é voltado a menores de 14 anos. Se você tem menos que isso, use-o só com permissão da sua mãe, do seu pai ou do seu responsável. Não pedimos sua idade nem dados que a revelem.',
        ],
      },
      {
        id: 'mudancas',
        h: '10. Mudanças nesta política',
        blocks: [
          'Se o MiMain ganhar funções que usem outros dados (por exemplo, entrar com sua conta Riot), atualizaremos esta política antes de lançá-las e mudaremos a data acima. Se a mudança for importante, também avisaremos no app.',
        ],
      },
    ],
  },

  terms: {
    title: 'Termos de uso',
    description: 'As regras para usar o MiMain e este site.',
    intro: [
      'Estes termos regem o uso do <strong>MiMain</strong>, o app para Android, e deste site. Ao usá-los, você aceita estes termos. Se não concordar, não use o MiMain.',
    ],
    sections: [
      {
        id: 'o-que-e',
        h: '1. O que é o MiMain',
        blocks: [
          'O MiMain é um app gratuito, feito por fãs, que mostra dados públicos da sua conta de League of Legends: seu campeão principal, seu histórico de partidas e sinais de cansaço na sua sessão. Inclui a Clona, uma mascote virtual que cresce com suas partidas.',
          'Quem o oferece é {operator} ({country}). Contato: {emailLink}.',
        ],
      },
      {
        id: 'riot',
        h: '2. Relação com a Riot Games',
        blocks: [
          'O MiMain não é endossado pela Riot Games e não reflete as opiniões dela. League of Legends, Riot Games e suas marcas pertencem à Riot Games, Inc. O MiMain usa a API oficial da Riot conforme as políticas da Riot para desenvolvedores.',
          'Para usar o MiMain, você precisa de uma conta de League of Legends e deve respeitar os <a href="https://www.riotgames.com/en/terms-of-service">termos de serviço da Riot</a>.',
        ],
      },
      {
        id: 'uso',
        h: '3. Uso permitido',
        blocks: [
          'Você pode usar o MiMain para fins pessoais e não comerciais. Você não pode:',
          [
            'automatizar consultas, burlar os limites ou usar o servidor do MiMain para algo diferente do app;',
            'tentar obter a chave da API da Riot ou atacar o servidor;',
            'usar o MiMain para assediar, expor ou prejudicar outros jogadores;',
            'copiar, vender ou redistribuir o app, a arte dele ou a Clona sem permissão.',
          ],
          'Se alguém abusar do serviço, podemos limitar ou cortar o acesso.',
        ],
      },
      {
        id: 'dados-do-jogo',
        h: '4. Dados do jogo',
        blocks: [
          'Os dados vêm da API da Riot. Podem chegar com atraso, ter erros ou deixar de estar disponíveis se a Riot mudar a API ou as regras dela. O MiMain não garante que estejam sempre completos nem atualizados.',
          'Como em outros sites de estatísticas, qualquer pessoa pode consultar um Riot ID, porque são dados públicos do jogo. O MiMain não mostra dados ocultos nem calcula o MMR.',
        ],
      },
      {
        id: 'bem-estar',
        h: '5. Nível de estresse e Clona',
        blocks: [
          'O nível de estresse e as dicas do app são sugestões gerais de bem-estar. Não são diagnóstico nem conselho médico ou psicológico, e não substituem um profissional de saúde. Você decide se continua jogando: o MiMain nunca decide por você.',
          'O MiMain não pode fechar o League of Legends no seu PC. Se você escolher vermelho, o app encerra sua sessão no MiMain e lembra você de fechar o jogo.',
          'Se o estresse, a ansiedade ou a frustração ficarem frequentes, procure apoio profissional.',
          'A Clona é um jogo dentro do app. O nível e a experiência dela não valem dinheiro, não podem ser trocados e não afetam sua conta Riot.',
        ],
      },
      {
        id: 'propriedade',
        h: '6. Propriedade intelectual',
        blocks: [
          'O nome MiMain, o código do app, este site e o design da Clona pertencem a {operator}. A arte, os nomes e os dados de League of Legends pertencem à Riot Games e são usados conforme as políticas dela para conteúdo de fãs.',
        ],
      },
      {
        id: 'garantias',
        h: '7. Sem garantias',
        blocks: [
          'O MiMain é oferecido “no estado em que se encontra” e “conforme disponibilidade”, sem garantias de nenhum tipo, na medida permitida pela lei. Pode ter erros, pausas ou parar de funcionar.',
        ],
      },
      {
        id: 'responsabilidade',
        h: '8. Responsabilidade',
        blocks: [
          'Na medida permitida pela lei, {operator} não responde por danos indiretos nem por perdas decorrentes do uso do MiMain, como partidas, PDL ou decisões tomadas com base no app. Nada disso limita os direitos que a lei de defesa do consumidor dá a você.',
        ],
      },
      {
        id: 'mudancas',
        h: '9. Mudanças e fim do serviço',
        blocks: [
          'Podemos mudar estes termos. Se a mudança for importante, avisaremos no app ou neste site antes de ela valer. Também podemos mudar o MiMain ou deixar de oferecê-lo a qualquer momento.',
        ],
      },
      {
        id: 'lei',
        h: '10. Lei aplicável e contato',
        blocks: [
          'Estes termos são regidos pelas leis do país do responsável ({country}). Antes de qualquer reclamação, escreva para {emailLink}: tentaremos resolver de boa-fé.',
          'O uso dos seus dados é explicado na <a href="{privacyPath}">política de privacidade</a>.',
        ],
      },
    ],
  },
};
