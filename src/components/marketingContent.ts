import { parseSiteRoute } from '../lib/siteRouting.ts'

export type SiteLocale = 'en-US' | 'pt-BR' | 'es-ES' | 'fr-FR'

export function detectSiteLocale(): SiteLocale {
  try {
    const route = parseSiteRoute(window.location.pathname)
    if (route && window.location.pathname !== '/') return route.locale
  } catch { /* no window */ }
  try {
    const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase() ?? ''
    if (param.startsWith('pt')) return 'pt-BR'
    if (param.startsWith('es')) return 'es-ES'
    if (param.startsWith('fr')) return 'fr-FR'
    if (param.startsWith('en')) return 'en-US'
  } catch { /* no window */ }
  try {
    const saved = window.localStorage.getItem('ctq-site-locale')
    if (saved === 'en-US' || saved === 'pt-BR' || saved === 'es-ES' || saved === 'fr-FR') return saved
  } catch { /* private mode */ }
  const languages = typeof navigator === 'undefined' ? [] : [...(navigator.languages ?? []), navigator.language].filter(Boolean)
  for (const language of languages) {
    const value = language.toLowerCase()
    if (value.startsWith('pt')) return 'pt-BR'
    if (value.startsWith('es')) return 'es-ES'
    if (value.startsWith('fr')) return 'fr-FR' // fr-CA included: one French for everyone
    if (value.startsWith('en')) return 'en-US'
  }
  return 'en-US'
}

export interface MarketingCopy {
  navFeatures: string; navHow: string; navPricing: string; navFaq: string
  navLabel: string; footerLabel: string
  login: string; cta: string; language: string; menuOpen: string; menuClose: string
  badge: string; heroTitle: string; heroAccent: string; heroSub: string
  heroNote: string; heroSecondary: string
  mockPipeline: string; mockOpen: string; mockViewed: string; mockCloseRate: string
  mockProposal: string; mockApproved: string; mockMargin: string; mockFollow: string
  painKicker: string; painTitle: string; pains: { title: string; text: string }[]
  howKicker: string; howTitle: string; steps: { title: string; text: string }[]
  featuresKicker: string; featuresTitle: string; featuresSub: string
  features: { title: string; text: string }[]
  compareKicker: string; compareTitle: string; compareSub: string
  compareCols: [string, string, string]; compareRows: [string, string, string][]
  pricingKicker: string; pricingTitle: string; pricingSub: string
  monthly: string; annual: string; perMonth: string; perYear: string
  mostPopular: string; betaNote: string; featureInfo: string
  plans: { name: string; blurb: string; monthly: string; annual: string; features: { label: string; info: string }[] }[]
  faqKicker: string; faqTitle: string; faqs: { q: string; a: string }[]
  finalTitle: string; finalSub: string
  footerTagline: string; footerNote: string
}

const en: MarketingCopy = {
  navFeatures: 'Features', navHow: 'How it works', navPricing: 'Pricing', navFaq: 'FAQ',
  navLabel: 'Main navigation', footerLabel: 'Footer',
  login: 'Log in', cta: 'Create my first quote', language: 'Language', menuOpen: 'Open menu', menuClose: 'Close menu',
  badge: 'Built for small contractors · Beta founding pricing',
  heroTitle: 'Price it. Send it.', heroAccent: 'Close more of it.',
  heroSub: 'CrushTheQuote is contractor quote software that turns the jobs you already quoted into signed work — with real margins, a proposal clients actually open, and follow-up that never slips. No bloated CRM. No lead-selling. Just closing.',
  heroNote: '15 days free with full Business · Set up in minutes · Cancel anytime',
  heroSecondary: 'See how it works',
  mockPipeline: 'Open pipeline', mockOpen: 'Needs action', mockViewed: 'Viewed, not decided',
  mockCloseRate: 'Close rate', mockProposal: 'Kitchen remodel proposal', mockApproved: 'Approved',
  mockMargin: 'Gross margin protected', mockFollow: 'Follow-up due today',
  painKicker: 'The leak', painTitle: 'You do the hard part. Then the quote goes quiet.',
  pains: [
    { title: 'Sent and forgotten', text: 'The estimate goes out, life gets busy, and nobody follows up. The client hires whoever called back.' },
    { title: 'Priced on gut feel', text: 'Materials, labor, contingency, margin — guessed in your head, so profit leaks before the job even starts.' },
    { title: 'A PDF nobody reads', text: 'A plain document with one number gives the client nothing to say yes to: no photos, no options, no easy approval.' },
  ],
  howKicker: 'How it works', howTitle: 'From first quote to signed job in three steps',
  steps: [
    { title: 'Price with your margin showing', text: 'Add materials, labor and other costs. Contingency, margin or markup, tax and deposit are calculated live — you see the profit before you send.' },
    { title: 'Send a proposal worth opening', text: 'Photos, clear scope, Good / Better / Best options and payment terms, delivered by email with a secure link and PDF. WhatsApp and SMS open ready to send from your phone.' },
    { title: 'Follow up until it closes', text: 'See who viewed, who went quiet and who is due a nudge. Ready-made messages and a rescue list turn “maybe” into booked work.' },
  ],
  featuresKicker: 'Tools that pay for themselves', featuresTitle: 'Everything a small crew needs to close. Nothing it doesn’t.',
  featuresSub: 'Every tool exists for one reason: more signed jobs, less time quoting, margin protected.',
  features: [
    { title: 'Live price & margin', text: 'Costs, contingency, margin/markup, tax, deposit and a discount simulator — know exactly what a price cut does to your profit.' },
    { title: 'Proposals with photos & options', text: 'Before/after photos, optional upgrades and Good / Better / Best packages, so clients choose a level instead of choosing a competitor.' },
    { title: 'Secure approval link', text: 'Clients open one link, review, pick options and approve with their name. You see views and approvals as they happen.' },
    { title: 'Follow-up & rescue', text: 'A 1-3-7-14 day cadence, heat score per quote, objection scripts and a rescue list for viewed-but-quiet proposals.' },
    { title: 'Price book & templates', text: 'Save your real costs once, reuse them forever. Full proposal templates per job type, with CSV import/export.' },
    { title: 'Dashboard & goals', text: 'Open pipeline, close rate, money leaks and monthly goals on one screen — start the day knowing exactly who to call.' },
  ],
  compareKicker: 'Honest comparison', compareTitle: 'Not another heavy CRM',
  compareSub: 'Big field-service platforms are built for dispatching fleets. CrushTheQuote is built for one job: closing the quotes you already have.',
  compareCols: ['', 'CrushTheQuote', 'Typical all-in-one CRM'],
  compareRows: [
    ['Focus', 'Closing proposals & protecting margin', 'Scheduling, dispatch, GPS, invoicing…'],
    ['Setup', 'Minutes, 3 questions', 'Long onboarding, training, migration'],
    ['Price', 'Friendly beta pricing from US$9.99/mo', 'Often several times more, plus add-ons'],
    ['Follow-up & rescue', 'Core of the product', 'Locked in higher tiers or add-ons'],
    ['Learning curve', 'Built for the owner on a phone', 'Built for office teams'],
  ],
  pricingKicker: 'Pricing', pricingTitle: 'Friendly pricing while we build with you',
  pricingSub: 'Beta founding prices in US dollars. No per-message fees, no surprise add-ons for the tools that close jobs.',
  monthly: 'Monthly', annual: 'Annual', perMonth: '/month', perYear: '/year',
  mostPopular: 'Most popular', featureInfo: 'More about',
  betaNote: 'Every plan starts with 15 free days on the plan you choose — card collected upfront, then Pro on day 16 unless you cancel or change plan; we remind you before the charge. Beta founding pricing: founding members keep their price while subscribed.',
  plans: [
    { name: 'Starter', blurb: 'For solo operators getting organized.', monthly: '9.99', annual: '99', features: [{ label: '1 user', info: 'Your account is personal. Pro adds a second user (2 total); Business goes up to 5.' }, { label: 'Up to 10 quotes per month', info: 'New quotes created in the month count toward the limit. Old quotes stay saved and editable.' }, { label: 'Client list with job history', info: 'Name, phone, address and every quote for each client, all in one place.' }, { label: 'Your logo & brand on proposals', info: 'Your proposal goes out looking like your business, not ours.' }, { label: 'Price right, never at a loss', info: 'Enter materials and labor, pick your margin, and the app calculates the final price.' }, { label: 'Online proposal + PDF: email, WhatsApp & SMS*', info: '* WhatsApp and SMS open ready to send from your phone — you just press send. Clients open it, approve, and can download the PDF.' }, { label: 'Status of every proposal: sent, approved or lost', info: 'See at a glance what is waiting, what closed and what slipped away.' }, { label: 'Invoice from the approved proposal', info: 'Deposit, progress payments by job stage and final balance, with due-date reminders.' }, { label: 'Get paid by card or ACH, straight to your bank', info: 'Optional: connect your Stripe account once and money lands directly in your bank, never through CrushTheQuote. Your client pays without creating an account. Without connecting, mark cash, check or Zelle payments as paid.' }, { label: 'Monthly summary: open, approved & pending value', info: 'Start the day knowing how much work is out there and how much already closed.' }, { label: 'Team chat with photos & files', info: 'Included in every plan. Starter has 1 user, so chat comes alive when a second user joins on Pro (2 users) or Business (up to 5) — and during the trial, Business is unlocked.' }] },
    { name: 'Pro', blurb: 'For contractors who quote every week.', monthly: '14.99', annual: '149', features: [{ label: 'Everything in Starter', info: 'All Starter tools included, plus everything below.' }, { label: '2 users', info: 'You plus one more person, like a partner or office helper, quoting from the same account.' }, { label: 'Unlimited quotes', info: 'Quote as much as you want, with no monthly cap.' }, { label: 'Price book & ready-made templates', info: 'Save services and materials once and reuse them without retyping everything.' }, { label: 'Photos, options & upgrades in the proposal', info: 'Clients pick extras and Good / Better / Best packages, spending more by choice.' }, { label: 'License, insurance & warranty on the proposal', info: 'Trust proof in plain sight, so clients can decide without fear.' }, { label: 'See when the client opened your proposal', info: 'Know the moment they look, so your follow-up lands at the right time.' }, { label: 'Follow-up reminders on the right days', info: 'Ready-to-send messages at 1, 3, 7 and 14 days, so proposals never die of silence.' }, { label: 'Rescue list & closing coach', info: 'Stalled proposals with a suggested next step: adjust scope, timing or deposit, or answer the objection.' }, { label: 'Change orders when the job changes', info: 'Create an add-on from the approved quote and get the client to approve it.' }, { label: 'Review & referral requests', info: 'Ready-made message to ask for a review and referrals right after the job.' }, { label: 'Full metrics & goals', info: 'Close rate, average ticket, monthly goal and how much is left to hit it.' }, { label: 'Team chat with photos & files', info: 'Message your team inside the app, direct or to everyone, with read ticks, photos and documents attached.' }] },
    { name: 'Business', blurb: 'For small teams that quote together.', monthly: '29.99', annual: '299', features: [{ label: 'Everything in Pro', info: 'All Pro tools included, plus everything below.' }, { label: 'Up to 5 users with permissions', info: 'Everyone gets their own login; you control who sees and does what.' }, { label: 'Your team never sees your costs or margin', info: 'Staff quote from the selling price. Profit stays visible only to you.' }, { label: 'Same price book & clauses for everyone', info: 'Nobody quotes with old prices or the wrong contract wording.' }, { label: 'Pipeline by team member', info: 'See who has stalled proposals and who is closing the most.' }, { label: 'Reports by job type & margin', info: 'Find which jobs make money and which only make work.' }, { label: 'Import & export your data', info: 'Bring clients and price book from a spreadsheet; take your data out anytime.' }, { label: 'API and Zapier integrations', info: 'Connect CrushTheQuote to Zapier and your other tools: when a quote is approved, trigger tasks, messages and records automatically.' }, { label: 'Team chat with photos & files', info: 'Message your team inside the app, direct or to everyone, with read ticks, photos and documents attached.' }] },
  ],
  faqKicker: 'FAQ', faqTitle: 'Straight answers',
  faqs: [
    { q: 'Does CrushTheQuote bring me leads?', a: 'No — and that is the point. It helps you close more of the opportunities you already have, instead of selling you more leads to lose.' },
    { q: 'Do I need to replace my CRM or accounting?', a: 'No. CrushTheQuote sits before the job starts: quoting, proposing, following up and getting approval. Keep whatever you use after that.' },
    { q: 'How do clients receive the proposal?', a: 'By email from our server with a PDF attached and a secure link, or through WhatsApp/SMS from your own phone with the message ready. Clients approve right on the link.' },
    { q: 'Is follow-up automatic?', a: 'The app tells you who to contact, when, and gives you the message ready to send. You press send — no automatic SMS or WhatsApp charges.' },
    { q: 'Which languages and currencies?', a: 'English, Português (BR), Español and Français, with USD, BRL, EUR and CAD, configurable taxes and local payment wording.' },
    { q: 'How does the 15-day free trial work?', a: 'Every plan starts with 15 free days on the plan you choose. Your card is collected upfront at checkout and Pro (US$14.99/month) starts on day 16 unless you cancel or change plan before then — we remind you before the first charge.' },
    { q: 'What does beta mean for pricing?', a: 'You get founding prices while we finish the public launch with real contractors. Prices shown are in US dollars.' },
  ],
  finalTitle: 'Your next job is already in your sent folder.',
  finalSub: 'Create your account, answer three questions, and send your first quote today.',
  footerTagline: 'Price it. Send it. Close it.',
  footerNote: 'Built for small contractors. Beta — founding pricing in USD.',
}

const pt: MarketingCopy = {
  navFeatures: 'Ferramentas', navHow: 'Como funciona', navPricing: 'Preços', navFaq: 'Perguntas',
  navLabel: 'Navegação principal', footerLabel: 'Rodapé',
  login: 'Entrar', cta: 'Criar meu primeiro orçamento', language: 'Idioma', menuOpen: 'Abrir menu', menuClose: 'Fechar menu',
  badge: 'Feito para pequenos prestadores · Preço de fundador no beta',
  heroTitle: 'Precifique. Envie.', heroAccent: 'Feche mais propostas.',
  heroSub: 'O CrushTheQuote é um software de orçamentos para prestadores que transforma os orçamentos que você já fez em trabalho assinado — com margem real, proposta que o cliente abre e follow-up que não escapa. Sem CRM inchado. Sem vender leads. Só fechar.',
  heroNote: '15 dias grátis com Business completo · Configuração em minutos · Cancele quando quiser',
  heroSecondary: 'Ver como funciona',
  mockPipeline: 'Pipeline aberto', mockOpen: 'Precisa de ação', mockViewed: 'Viu e não decidiu',
  mockCloseRate: 'Taxa de fechamento', mockProposal: 'Proposta de reforma de cozinha', mockApproved: 'Aprovada',
  mockMargin: 'Margem bruta protegida', mockFollow: 'Follow-up para hoje',
  painKicker: 'O vazamento', painTitle: 'Você faz a parte difícil. Depois o orçamento fica em silêncio.',
  pains: [
    { title: 'Enviado e esquecido', text: 'O orçamento sai, a rotina aperta e ninguém faz follow-up. O cliente contrata quem ligou de volta.' },
    { title: 'Preço no achismo', text: 'Materiais, mão de obra, contingência e margem chutados de cabeça — o lucro vaza antes da obra começar.' },
    { title: 'Um PDF que ninguém lê', text: 'Um documento simples com um número só não dá motivo para dizer sim: sem fotos, sem opções, sem aprovação fácil.' },
  ],
  howKicker: 'Como funciona', howTitle: 'Do primeiro orçamento ao trabalho assinado em três passos',
  steps: [
    { title: 'Precifique vendo sua margem', text: 'Lance materiais, mão de obra e outros custos. Contingência, margem ou markup, imposto e entrada calculados ao vivo — você vê o lucro antes de enviar.' },
    { title: 'Envie uma proposta que vale abrir', text: 'Fotos, escopo claro, opções Essencial / Recomendado / Premium e condições de pagamento, por e-mail com link seguro e PDF. WhatsApp e SMS abrem prontos no seu celular.' },
    { title: 'Faça follow-up até fechar', text: 'Veja quem visualizou, quem sumiu e quem precisa de um empurrão. Mensagens prontas e lista de resgate transformam “talvez” em trabalho fechado.' },
  ],
  featuresKicker: 'Ferramentas que se pagam', featuresTitle: 'Tudo que uma equipe pequena precisa para fechar. Nada além disso.',
  featuresSub: 'Cada ferramenta existe por um motivo: mais trabalhos assinados, menos tempo orçando, margem protegida.',
  features: [
    { title: 'Preço e margem ao vivo', text: 'Custos, contingência, margem/markup, imposto, entrada e simulador de desconto — saiba exatamente o que um desconto faz com seu lucro.' },
    { title: 'Propostas com fotos e opções', text: 'Fotos de antes/depois, upgrades opcionais e pacotes Essencial / Recomendado / Premium, para o cliente escolher um nível em vez de escolher o concorrente.' },
    { title: 'Link seguro de aprovação', text: 'O cliente abre um link, revisa, escolhe opções e aprova com o nome. Você vê visualizações e aprovações quando acontecem.' },
    { title: 'Follow-up e resgate', text: 'Cadência de 1-3-7-14 dias, pontuação de calor por orçamento, roteiros para objeções e lista de resgate das propostas vistas e paradas.' },
    { title: 'Tabela de preços e modelos', text: 'Salve seus custos reais uma vez e reutilize para sempre. Modelos completos por tipo de serviço, com importar/exportar CSV.' },
    { title: 'Dashboard e metas', text: 'Pipeline aberto, taxa de fechamento, vazamentos de dinheiro e metas mensais numa tela — comece o dia sabendo exatamente para quem ligar.' },
  ],
  compareKicker: 'Comparação honesta', compareTitle: 'Não é outro CRM pesado',
  compareSub: 'Plataformas grandes são feitas para despachar frotas. O CrushTheQuote é feito para uma coisa: fechar os orçamentos que você já tem.',
  compareCols: ['', 'CrushTheQuote', 'CRM tudo-em-um típico'],
  compareRows: [
    ['Foco', 'Fechar propostas e proteger margem', 'Agenda, despacho, GPS, faturamento…'],
    ['Configuração', 'Minutos, 3 perguntas', 'Onboarding longo, treinamento, migração'],
    ['Preço', 'Preço camarada de beta a partir de US$ 9,99/mês', 'Muitas vezes bem mais caro, mais adicionais'],
    ['Follow-up e resgate', 'Coração do produto', 'Preso em planos altos ou adicionais'],
    ['Curva de aprendizado', 'Feito para o dono no celular', 'Feito para equipes de escritório'],
  ],
  pricingKicker: 'Preços', pricingTitle: 'Preço camarada enquanto construímos com você',
  pricingSub: 'Preços de fundador no beta, em dólares americanos. Sem taxa por mensagem, sem adicional surpresa nas ferramentas que fecham trabalho.',
  monthly: 'Mensal', annual: 'Anual', perMonth: '/mês', perYear: '/ano',
  mostPopular: 'Mais popular', featureInfo: 'Mais sobre',
  betaNote: 'Todo plano começa com 15 dias grátis no plano que você escolher — cartão coletado no checkout e Pro no dia 16, salvo cancelamento ou troca de plano; avisamos antes da cobrança. Preços de fundador no beta: fundadores mantêm o preço enquanto assinarem.',
  plans: [
    { name: 'Starter', blurb: 'Para quem trabalha sozinho e quer se organizar.', monthly: '9.99', annual: '99', features: [{ label: '1 usuário', info: 'Sua conta é pessoal. O Pro adiciona um segundo usuário (2 no total); o Business vai até 5.' }, { label: 'Até 10 orçamentos por mês', info: 'Contam os orçamentos novos criados no mês. Os antigos ficam salvos e editáveis.' }, { label: 'Cadastro de clientes com histórico de trabalhos', info: 'Nome, telefone, endereço e todos os orçamentos de cada cliente num lugar só.' }, { label: 'Logo e marca da sua empresa na proposta', info: 'Sua proposta sai com a sua cara, não com a nossa.' }, { label: 'Preço certo sem vender no prejuízo', info: 'Você lança material e mão de obra, escolhe sua margem e o app calcula o preço final.' }, { label: 'Proposta online + PDF: e‑mail, WhatsApp e SMS*', info: '* WhatsApp e SMS abrem com a mensagem pronta no seu celular; você só aperta enviar. O cliente abre, aprova e baixa o PDF se quiser.' }, { label: 'Status de cada proposta: enviada, aprovada ou perdida', info: 'Veja de relance o que está esperando, o que fechou e o que escapou.' }, { label: 'Fatura a partir da proposta aprovada', info: 'Entrada, parcelas por etapa da obra e saldo final, com lembrete de vencimento.' }, { label: 'Receba por cartão ou ACH direto na sua conta', info: 'Opcional: conecte sua conta Stripe uma vez e o dinheiro cai direto no seu banco, sem passar pelo CrushTheQuote. Seu cliente paga sem criar conta. Sem conectar, marque pagamentos em dinheiro, cheque ou Zelle como pagos.' }, { label: 'Resumo do mês: abertos, aprovados e valor pendente', info: 'Comece o dia sabendo quanto trabalho está na rua e quanto já fechou.' }, { label: 'Chat da equipe com fotos e arquivos', info: 'Incluído em todos os planos. O Starter tem 1 usuário, então o chat ganha vida quando um segundo usuário entra no Pro (2 usuários) ou no Business (até 5) — e no trial o Business fica liberado.' }] },
    { name: 'Pro', blurb: 'Para quem faz orçamento toda semana.', monthly: '14.99', annual: '149', features: [{ label: 'Tudo do Starter', info: 'Todas as ferramentas do Starter, mais tudo abaixo.' }, { label: '2 usuários', info: 'Você e mais uma pessoa, como um sócio ou ajudante do escritório, orçando na mesma conta.' }, { label: 'Orçamentos ilimitados', info: 'Orce quanto quiser, sem limite mensal.' }, { label: 'Tabela de preços e modelos prontos', info: 'Cadastre serviços e materiais uma vez e reaproveite sem digitar tudo de novo.' }, { label: 'Fotos, opções e upgrades na proposta', info: 'O cliente escolhe extras e pacotes Essencial / Recomendado / Premium e gasta mais por vontade própria.' }, { label: 'Licença, seguro e garantia na proposta', info: 'Prova de confiança visível para o cliente decidir sem medo.' }, { label: 'Saiba quando o cliente abriu sua proposta', info: 'Saiba o momento em que ele olha, para o follow-up cair na hora certa.' }, { label: 'Lembrete de cobrar resposta nos dias certos', info: 'Mensagem pronta de follow-up em 1, 3, 7 e 14 dias para a proposta não morrer no esquecimento.' }, { label: 'Lista de resgate e coach de fechamento', info: 'Propostas paradas com o próximo passo sugerido: ajustar escopo, prazo ou entrada, ou responder à objeção.' }, { label: 'Aditivo quando o trabalho muda', info: 'Change order a partir do orçamento aprovado, com aprovação do cliente.' }, { label: 'Pedido de avaliação e indicação', info: 'Mensagem pronta para pedir review e indicação logo após o trabalho.' }, { label: 'Métricas completas e metas', info: 'Taxa de fechamento, ticket médio, meta do mês e quanto falta para bater.' }, { label: 'Chat da equipe com fotos e arquivos', info: 'Fale com sua equipe dentro do aplicativo, direto ou para todos, com risquinhos de leitura, fotos e documentos anexados.' }] },
    { name: 'Business', blurb: 'Para equipes pequenas que orçam juntas.', monthly: '29.99', annual: '299', features: [{ label: 'Tudo do Pro', info: 'Todas as ferramentas do Pro, mais tudo abaixo.' }, { label: 'Até 5 usuários com permissões', info: 'Cada um com seu login; você controla quem vê e faz o quê.' }, { label: 'Equipe não vê seus custos nem sua margem', info: 'Funcionário orça pelo preço de venda; lucro só você enxerga.' }, { label: 'Tabela de preços e cláusulas iguais para todos', info: 'Ninguém orça com preço velho ou texto errado.' }, { label: 'Pipeline por responsável', info: 'Veja quem está com proposta parada e quem está fechando mais.' }, { label: 'Relatórios por tipo de serviço e margem', info: 'Descubra quais trabalhos dão lucro e quais só dão trabalho.' }, { label: 'Importar e exportar seus dados', info: 'Traga clientes e tabela de planilha; tire seus dados quando quiser.' }, { label: 'Integrações com API e Zapier', info: 'Conecte o CrushTheQuote ao Zapier e às suas outras ferramentas: proposta aprovada dispara tarefas, mensagens e registros automaticamente.' }, { label: 'Chat da equipe com fotos e arquivos', info: 'Fale com sua equipe dentro do aplicativo, direto ou para todos, com risquinhos de leitura, fotos e documentos anexados.' }] },
  ],
  faqKicker: 'Perguntas frequentes', faqTitle: 'Respostas diretas',
  faqs: [
    { q: 'O CrushTheQuote traz leads para mim?', a: 'Não — e esse é o ponto. Ele ajuda você a fechar mais das oportunidades que já tem, em vez de vender mais leads para perder.' },
    { q: 'Preciso trocar meu CRM ou contabilidade?', a: 'Não. O CrushTheQuote atua antes da obra começar: orçar, propor, fazer follow-up e conseguir aprovação. Mantenha o que você já usa depois disso.' },
    { q: 'Como o cliente recebe a proposta?', a: 'Por e-mail do nosso servidor com PDF anexado e link seguro, ou por WhatsApp/SMS do seu celular com a mensagem pronta. O cliente aprova direto no link.' },
    { q: 'O follow-up é automático?', a: 'O app mostra quem contatar, quando, e entrega a mensagem pronta. Você aperta enviar — sem custo de SMS ou WhatsApp automático.' },
    { q: 'Quais idiomas e moedas?', a: 'English, Português (BR), Español e Français, com USD, BRL, EUR e CAD, impostos configuráveis e textos de pagamento locais.' },
    { q: 'Como funciona o trial grátis de 15 dias?', a: 'Todo plano começa com 15 dias grátis no plano que você escolher. O cartão é coletado no checkout e o Pro (US$14.99/mês) começa no dia 16, salvo cancelamento ou troca de plano antes disso — avisamos antes da primeira cobrança.' },
    { q: 'O que o beta significa para o preço?', a: 'Você garante preço de fundador enquanto terminamos o lançamento público com prestadores reais. Preços exibidos em dólares americanos.' },
  ],
  finalTitle: 'Seu próximo trabalho já está na sua caixa de enviados.',
  finalSub: 'Crie sua conta, responda três perguntas e envie seu primeiro orçamento hoje.',
  footerTagline: 'Precifique. Envie. Feche.',
  footerNote: 'Feito para pequenos prestadores. Beta — preços de fundador em USD.',
}

const es: MarketingCopy = {
  navFeatures: 'Herramientas', navHow: 'Cómo funciona', navPricing: 'Precios', navFaq: 'Preguntas',
  navLabel: 'Navegación principal', footerLabel: 'Pie de página',
  login: 'Entrar', cta: 'Crear mi primer presupuesto', language: 'Idioma', menuOpen: 'Abrir menú', menuClose: 'Cerrar menú',
  badge: 'Hecho para pequeños contratistas · Precio fundador en beta',
  heroTitle: 'Pon el precio. Envíalo.', heroAccent: 'Cierra más propuestas.',
  heroSub: 'CrushTheQuote es un software de presupuestos para contratistas que convierte los presupuestos que ya hiciste en trabajo firmado — con margen real, una propuesta que el cliente abre y seguimiento que no se escapa. Sin CRM pesado. Sin vender leads. Solo cerrar.',
  heroNote: '15 días gratis con Business completo · Configuración en minutos · Cancela cuando quieras',
  heroSecondary: 'Ver cómo funciona',
  mockPipeline: 'Pipeline abierto', mockOpen: 'Necesita acción', mockViewed: 'Visto, sin decidir',
  mockCloseRate: 'Tasa de cierre', mockProposal: 'Propuesta de reforma de cocina', mockApproved: 'Aprobada',
  mockMargin: 'Margen bruto protegido', mockFollow: 'Seguimiento para hoy',
  painKicker: 'La fuga', painTitle: 'Haces la parte difícil. Luego el presupuesto queda en silencio.',
  pains: [
    { title: 'Enviado y olvidado', text: 'El presupuesto sale, la rutina aprieta y nadie hace seguimiento. El cliente contrata a quien devolvió la llamada.' },
    { title: 'Precio a ojo', text: 'Materiales, mano de obra, contingencia y margen estimados de memoria: la ganancia se fuga antes de empezar la obra.' },
    { title: 'Un PDF que nadie lee', text: 'Un documento simple con un solo número no da razones para decir sí: sin fotos, sin opciones, sin aprobación fácil.' },
  ],
  howKicker: 'Cómo funciona', howTitle: 'Del primer presupuesto al trabajo firmado en tres pasos',
  steps: [
    { title: 'Pon el precio viendo tu margen', text: 'Carga materiales, mano de obra y otros costos. Contingencia, margen o markup, impuestos y anticipo calculados en vivo: ves la ganancia antes de enviar.' },
    { title: 'Envía una propuesta que vale la pena abrir', text: 'Fotos, alcance claro, opciones Esencial / Recomendado / Premium y condiciones de pago, por email con enlace seguro y PDF. WhatsApp y SMS se abren listos en tu teléfono.' },
    { title: 'Haz seguimiento hasta cerrar', text: 'Mira quién lo vio, quién desapareció y quién necesita un empujón. Mensajes listos y lista de rescate convierten el “quizás” en trabajo cerrado.' },
  ],
  featuresKicker: 'Herramientas que se pagan solas', featuresTitle: 'Todo lo que un equipo pequeño necesita para cerrar. Nada más.',
  featuresSub: 'Cada herramienta existe por una razón: más trabajos firmados, menos tiempo presupuestando, margen protegido.',
  features: [
    { title: 'Precio y margen en vivo', text: 'Costos, contingencia, margen/markup, impuestos, anticipo y simulador de descuento: sabe exactamente qué hace un descuento con tu ganancia.' },
    { title: 'Propuestas con fotos y opciones', text: 'Fotos de antes/después, mejoras opcionales y paquetes Esencial / Recomendado / Premium, para que el cliente elija un nivel en vez de elegir a la competencia.' },
    { title: 'Enlace seguro de aprobación', text: 'El cliente abre un enlace, revisa, elige opciones y aprueba con su nombre. Tú ves las vistas y aprobaciones cuando ocurren.' },
    { title: 'Seguimiento y rescate', text: 'Cadencia de 1-3-7-14 días, puntuación de interés por presupuesto, guiones para objeciones y lista de rescate de propuestas vistas y paradas.' },
    { title: 'Lista de precios y plantillas', text: 'Guarda tus costos reales una vez y reutilízalos siempre. Plantillas completas por tipo de trabajo, con importar/exportar CSV.' },
    { title: 'Panel y metas', text: 'Pipeline abierto, tasa de cierre, fugas de dinero y metas mensuales en una pantalla: empieza el día sabiendo exactamente a quién llamar.' },
  ],
  compareKicker: 'Comparación honesta', compareTitle: 'No es otro CRM pesado',
  compareSub: 'Las plataformas grandes están hechas para despachar flotas. CrushTheQuote está hecho para una cosa: cerrar los presupuestos que ya tienes.',
  compareCols: ['', 'CrushTheQuote', 'CRM todo-en-uno típico'],
  compareRows: [
    ['Enfoque', 'Cerrar propuestas y proteger el margen', 'Agenda, despacho, GPS, facturación…'],
    ['Configuración', 'Minutos, 3 preguntas', 'Onboarding largo, formación, migración'],
    ['Precio', 'Precio amable de beta desde US$9.99/mes', 'A menudo mucho más, más extras'],
    ['Seguimiento y rescate', 'El corazón del producto', 'Bloqueado en planes altos o extras'],
    ['Curva de aprendizaje', 'Hecho para el dueño en el teléfono', 'Hecho para equipos de oficina'],
  ],
  pricingKicker: 'Precios', pricingTitle: 'Precio amable mientras construimos contigo',
  pricingSub: 'Precios fundador en beta, en dólares estadounidenses. Sin costo por mensaje, sin extras sorpresa en las herramientas que cierran trabajos.',
  monthly: 'Mensual', annual: 'Anual', perMonth: '/mes', perYear: '/año',
  mostPopular: 'El más popular', featureInfo: 'Más sobre',
  betaNote: 'Todo plan empieza con 15 días gratis en el plan que elijas: tarjeta recogida en el checkout y Pro el día 16 salvo cancelación o cambio de plan; te avisamos antes del cargo. Precios fundador en beta: los fundadores mantienen su precio mientras estén suscritos.',
  plans: [
    { name: 'Starter', blurb: 'Para quien trabaja solo y quiere organizarse.', monthly: '9.99', annual: '99', features: [{ label: '1 usuario', info: 'Tu cuenta es personal. Pro agrega un segundo usuario (2 en total); Business llega hasta 5.' }, { label: 'Hasta 10 presupuestos por mes', info: 'Cuentan los presupuestos nuevos creados en el mes. Los antiguos quedan guardados y editables.' }, { label: 'Clientes con historial de trabajos', info: 'Nombre, teléfono, dirección y todos los presupuestos de cada cliente en un solo lugar.' }, { label: 'Tu logo y marca en la propuesta', info: 'Tu propuesta sale con tu imagen, no con la nuestra.' }, { label: 'Precio correcto sin vender a pérdida', info: 'Carga materiales y mano de obra, elige tu margen y la app calcula el precio final.' }, { label: 'Propuesta online + PDF: email, WhatsApp y SMS*', info: '* WhatsApp y SMS se abren con el mensaje listo en tu teléfono; solo presionas enviar. El cliente la abre, aprueba y descarga el PDF si quiere.' }, { label: 'Estado de cada propuesta: enviada, aprobada o perdida', info: 'Mira de un vistazo qué espera, qué cerró y qué se escapó.' }, { label: 'Factura desde la propuesta aprobada', info: 'Anticipo, pagos por etapa de la obra y saldo final, con recordatorio de vencimiento.' }, { label: 'Cobra por tarjeta o ACH directo a tu banco', info: 'Opcional: conecta tu cuenta Stripe una vez y el dinero llega directo a tu banco, sin pasar por CrushTheQuote. Tu cliente paga sin crear cuenta. Sin conectar, marca pagos en efectivo, cheque o Zelle como pagados.' }, { label: 'Resumen del mes: abiertos, aprobados y valor pendiente', info: 'Empieza el día sabiendo cuánto trabajo hay en la calle y cuánto ya cerró.' }, { label: 'Chat del equipo con fotos y archivos', info: 'Incluido en todos los planes. Starter tiene 1 usuario, así que el chat cobra vida cuando un segundo usuario entra en Pro (2 usuarios) o Business (hasta 5) — y en la prueba, Business está desbloqueado.' }] },
    { name: 'Pro', blurb: 'Para quien presupuesta cada semana.', monthly: '14.99', annual: '149', features: [{ label: 'Todo lo de Starter', info: 'Todas las herramientas de Starter, más todo lo siguiente.' }, { label: '2 usuarios', info: 'Tú y una persona más, como un socio o ayudante de oficina, presupuestando en la misma cuenta.' }, { label: 'Presupuestos ilimitados', info: 'Presupuesta cuanto quieras, sin límite mensual.' }, { label: 'Lista de precios y plantillas listas', info: 'Guarda servicios y materiales una vez y reutilízalos sin escribir todo de nuevo.' }, { label: 'Fotos, opciones y mejoras en la propuesta', info: 'El cliente elige extras y paquetes Esencial / Recomendado / Premium y gasta más por elección propia.' }, { label: 'Licencia, seguro y garantía en la propuesta', info: 'Prueba de confianza visible para que el cliente decida sin miedo.' }, { label: 'Sabe cuándo el cliente abrió tu propuesta', info: 'Conoce el momento en que la mira, para que el seguimiento llegue a tiempo.' }, { label: 'Recordatorio de pedir respuesta en los días correctos', info: 'Mensaje listo de seguimiento a los 1, 3, 7 y 14 días para que la propuesta no muera en el olvido.' }, { label: 'Lista de rescate y coach de cierre', info: 'Propuestas paradas con el siguiente paso sugerido: ajustar alcance, plazo o anticipo, o responder la objeción.' }, { label: 'Aditivos cuando el trabajo cambia', info: 'Orden de cambio desde el presupuesto aprobado, con aprobación del cliente.' }, { label: 'Solicitud de reseña y recomendación', info: 'Mensaje listo para pedir reseña y recomendaciones justo después del trabajo.' }, { label: 'Métricas completas y metas', info: 'Tasa de cierre, ticket medio, meta del mes y cuánto falta para alcanzarla.' }, { label: 'Chat del equipo con fotos y archivos', info: 'Habla con tu equipo dentro de la aplicación, directo o para todos, con confirmación de lectura, fotos y documentos adjuntos.' }] },
    { name: 'Business', blurb: 'Para equipos pequeños que presupuestan juntos.', monthly: '29.99', annual: '299', features: [{ label: 'Todo lo de Pro', info: 'Todas las herramientas de Pro, más todo lo siguiente.' }, { label: 'Hasta 5 usuarios con permisos', info: 'Cada uno con su acceso; tú controlas quién ve y hace qué.' }, { label: 'El equipo no ve tus costos ni tu margen', info: 'El personal presupuesta con el precio de venta; la ganancia solo la ves tú.' }, { label: 'Misma lista de precios y cláusulas para todos', info: 'Nadie presupuesta con precios viejos ni textos incorrectos.' }, { label: 'Pipeline por responsable', info: 'Mira quién tiene propuestas paradas y quién cierra más.' }, { label: 'Informes por tipo de servicio y margen', info: 'Descubre qué trabajos dan ganancia y cuáles solo dan trabajo.' }, { label: 'Importa y exporta tus datos', info: 'Trae clientes y lista desde una planilla; saca tus datos cuando quieras.' }, { label: 'Integraciones con API y Zapier', info: 'Conecta CrushTheQuote con Zapier y tus otras herramientas: cuando un presupuesto se aprueba, se disparan tareas, mensajes y registros automáticamente.' }, { label: 'Chat del equipo con fotos y archivos', info: 'Habla con tu equipo dentro de la aplicación, directo o para todos, con confirmación de lectura, fotos y documentos adjuntos.' }] },
  ],
  faqKicker: 'Preguntas frecuentes', faqTitle: 'Respuestas directas',
  faqs: [
    { q: '¿CrushTheQuote me trae leads?', a: 'No, y ese es el punto. Te ayuda a cerrar más de las oportunidades que ya tienes, en vez de venderte más leads para perder.' },
    { q: '¿Necesito cambiar mi CRM o contabilidad?', a: 'No. CrushTheQuote actúa antes de que empiece la obra: presupuestar, proponer, hacer seguimiento y lograr la aprobación. Mantén lo que ya usas después.' },
    { q: '¿Cómo recibe el cliente la propuesta?', a: 'Por email desde nuestro servidor con PDF adjunto y enlace seguro, o por WhatsApp/SMS desde tu teléfono con el mensaje listo. El cliente aprueba en el enlace.' },
    { q: '¿El seguimiento es automático?', a: 'La app te dice a quién contactar, cuándo, y te da el mensaje listo. Tú presionas enviar: sin costo de SMS o WhatsApp automático.' },
    { q: '¿Qué idiomas y monedas?', a: 'English, Português (BR), Español y Français, con USD, BRL, EUR y CAD, impuestos configurables y textos de pago locales.' },
    { q: '¿Cómo funciona la prueba gratis de 15 días?', a: 'Todo plan empieza con 15 días gratis en el plan que elijas. La tarjeta se recoge en el checkout y Pro (US$14.99/mes) empieza el día 16 salvo cancelación o cambio de plan antes: te avisamos antes del primer cargo.' },
    { q: '¿Qué significa beta para el precio?', a: 'Aseguras precio fundador mientras terminamos el lanzamiento público con contratistas reales. Precios mostrados en dólares estadounidenses.' },
  ],
  finalTitle: 'Tu próximo trabajo ya está en tu carpeta de enviados.',
  finalSub: 'Crea tu cuenta, responde tres preguntas y envía tu primer presupuesto hoy.',
  footerTagline: 'Pon el precio. Envíalo. Ciérralo.',
  footerNote: 'Hecho para pequeños contratistas. Beta: precios fundador en USD.',
}

const fr: MarketingCopy = {
  navFeatures: 'Outils', navHow: 'Comment ça marche', navPricing: 'Tarifs', navFaq: 'Questions',
  navLabel: 'Navigation principale', footerLabel: 'Pied de page',
  login: 'Connexion', cta: 'Créer mon premier devis', language: 'Langue', menuOpen: 'Ouvrir le menu', menuClose: 'Fermer le menu',
  badge: 'Conçu pour les petits entrepreneurs · Tarif fondateur en bêta',
  heroTitle: 'Chiffrez. Envoyez.', heroAccent: 'Signez plus de devis.',
  heroSub: 'CrushTheQuote est un logiciel de devis pour artisans et entrepreneurs qui transforme les devis que vous avez déjà faits en chantiers signés — avec une vraie marge, une proposition que le client ouvre et des relances qui ne tombent jamais. Pas de CRM lourd. Pas de vente de leads. Juste signer.',
  heroNote: '15 jours gratuits avec Business complet · Installation en minutes · Annulez à tout moment',
  heroSecondary: 'Voir comment ça marche',
  mockPipeline: 'Pipeline ouvert', mockOpen: 'À traiter', mockViewed: 'Vu, pas décidé',
  mockCloseRate: 'Taux de signature', mockProposal: 'Proposition de rénovation de cuisine', mockApproved: 'Approuvée',
  mockMargin: 'Marge brute protégée', mockFollow: 'Relance prévue aujourd’hui',
  painKicker: 'La fuite', painTitle: 'Vous faites la partie difficile. Puis le devis reste sans réponse.',
  pains: [
    { title: 'Envoyé et oublié', text: 'Le devis part, le quotidien reprend, et personne ne relance. Le client embauche celui qui a rappelé.' },
    { title: 'Prix au feeling', text: 'Matériaux, main-d’œuvre, imprévus et marge estimés de tête : le profit fuit avant même le début du chantier.' },
    { title: 'Un PDF que personne ne lit', text: 'Un document simple avec un seul chiffre ne donne aucune raison de dire oui : pas de photos, pas d’options, pas d’approbation facile.' },
  ],
  howKicker: 'Comment ça marche', howTitle: 'Du premier devis au chantier signé en trois étapes',
  steps: [
    { title: 'Chiffrez en voyant votre marge', text: 'Ajoutez matériaux, main-d’œuvre et autres coûts. Imprévus, marge ou markup, taxes et acompte calculés en direct : vous voyez le profit avant d’envoyer.' },
    { title: 'Envoyez une proposition qui donne envie d’ouvrir', text: 'Photos, périmètre clair, options Essentiel / Recommandé / Premium et conditions de paiement, par courriel avec lien sécurisé et PDF. WhatsApp et SMS s’ouvrent prêts sur votre téléphone.' },
    { title: 'Relancez jusqu’à la signature', text: 'Voyez qui a consulté, qui a disparu et qui a besoin d’un coup de pouce. Messages prêts et liste de sauvetage transforment le « peut-être » en chantier signé.' },
  ],
  featuresKicker: 'Des outils qui se remboursent', featuresTitle: 'Tout ce qu’une petite équipe doit avoir pour signer. Rien de plus.',
  featuresSub: 'Chaque outil existe pour une raison : plus de chantiers signés, moins de temps à chiffrer, marge protégée.',
  features: [
    { title: 'Prix et marge en direct', text: 'Coûts, imprévus, marge/markup, taxes, acompte et simulateur de rabais : sachez exactement ce qu’un rabais fait à votre profit.' },
    { title: 'Propositions avec photos et options', text: 'Photos avant/après, améliorations optionnelles et forfaits Essentiel / Recommandé / Premium, pour que le client choisisse un niveau plutôt qu’un concurrent.' },
    { title: 'Lien d’approbation sécurisé', text: 'Le client ouvre un lien, révise, choisit ses options et approuve avec son nom. Vous voyez les consultations et approbations en temps réel.' },
    { title: 'Relances et sauvetage', text: 'Cadence de 1-3-7-14 jours, score d’intérêt par devis, scripts d’objections et liste de sauvetage des propositions vues mais en attente.' },
    { title: 'Liste de prix et modèles', text: 'Enregistrez vos vrais coûts une fois, réutilisez-les pour toujours. Modèles complets par type de chantier, avec import/export CSV.' },
    { title: 'Tableau de bord et objectifs', text: 'Pipeline ouvert, taux de signature, fuites d’argent et objectifs mensuels sur un écran : commencez la journée en sachant exactement qui appeler.' },
  ],
  compareKicker: 'Comparaison honnête', compareTitle: 'Pas un autre CRM lourd',
  compareSub: 'Les grandes plateformes sont faites pour dispatcher des flottes. CrushTheQuote est fait pour une chose : signer les devis que vous avez déjà.',
  compareCols: ['', 'CrushTheQuote', 'CRM tout-en-un typique'],
  compareRows: [
    ['Objectif', 'Signer des propositions et protéger la marge', 'Horaire, dispatch, GPS, facturation…'],
    ['Installation', 'Minutes, 3 questions', 'Long onboarding, formation, migration'],
    ['Prix', 'Tarif bêta abordable dès 9,99 $ US/mois', 'Souvent beaucoup plus, plus les extras'],
    ['Relances et sauvetage', 'Au cœur du produit', 'Réservés aux forfaits élevés ou en extra'],
    ['Apprentissage', 'Conçu pour le patron sur son téléphone', 'Conçu pour les équipes de bureau'],
  ],
  pricingKicker: 'Tarifs', pricingTitle: 'Un prix abordable pendant qu’on construit avec vous',
  pricingSub: 'Tarifs fondateurs en bêta, en dollars américains. Aucun frais par message, aucun extra surprise sur les outils qui signent des chantiers.',
  monthly: 'Mensuel', annual: 'Annuel', perMonth: '/mois', perYear: '/an',
  mostPopular: 'Le plus populaire', featureInfo: 'En savoir plus sur',
  betaNote: 'Chaque forfait commence par 15 jours gratuits sur le forfait choisi : carte collectée au paiement, puis Pro le jour 16 sauf annulation ou changement de forfait ; nous vous prévenons avant le débit. Tarifs fondateurs en bêta : les fondateurs gardent leur prix tant qu’ils sont abonnés.',
  plans: [
    { name: 'Starter', blurb: 'Pour les travailleurs autonomes qui s’organisent.', monthly: '9.99', annual: '99', features: [{ label: '1 utilisateur', info: 'Votre compte est personnel. Pro ajoute un deuxième utilisateur (2 au total) ; Business va jusqu’à 5.' }, { label: 'Jusqu’à 10 devis par mois', info: 'Les nouveaux devis créés dans le mois comptent. Les anciens restent enregistrés et modifiables.' }, { label: 'Clients avec historique des chantiers', info: 'Nom, téléphone, adresse et tous les devis de chaque client au même endroit.' }, { label: 'Votre logo et votre marque sur la proposition', info: 'Votre proposition part avec votre image, pas la nôtre.' }, { label: 'Le bon prix, jamais à perte', info: 'Entrez matériaux et main-d’œuvre, choisissez votre marge et l’app calcule le prix final.' }, { label: 'Proposition en ligne + PDF : courriel, WhatsApp et SMS*', info: '* WhatsApp et SMS s’ouvrent avec le message prêt sur votre téléphone; vous appuyez sur envoyer. Le client l’ouvre, approuve et télécharge le PDF s’il veut.' }, { label: 'Statut de chaque proposition : envoyée, approuvée ou perdue', info: 'Voyez d’un coup d’œil ce qui attend, ce qui est signé et ce qui a échappé.' }, { label: 'Facture à partir de la proposition approuvée', info: 'Acompte, paiements par étape du chantier et solde final, avec rappel d’échéance.' }, { label: 'Encaissez par carte ou ACH directement à votre banque', info: 'Optionnel : connectez votre compte Stripe une fois et l’argent arrive directement à votre banque, sans passer par CrushTheQuote. Votre client paie sans créer de compte. Sans connexion, marquez les paiements en espèces, chèque ou Zelle comme payés.' }, { label: 'Résumé du mois : ouverts, approuvés et montant en attente', info: 'Commencez la journée en sachant combien de travail est en cours et combien est déjà signé.' }, { label: "Chat d'équipe avec photos et fichiers", info: "Inclus dans tous les forfaits. Starter a 1 utilisateur, donc le chat prend vie quand un deuxième utilisateur rejoint Pro (2 utilisateurs) ou Business (jusqu'à 5) — et pendant l'essai, Business est débloqué." }] },
    { name: 'Pro', blurb: 'Pour ceux qui chiffrent chaque semaine.', monthly: '14.99', annual: '149', features: [{ label: 'Tout Starter', info: 'Tous les outils Starter, plus tout ce qui suit.' }, { label: '2 utilisateurs', info: 'Vous et une personne de plus, comme un associé ou un aide au bureau, sur le même compte.' }, { label: 'Devis illimités', info: 'Chiffrez autant que vous voulez, sans limite mensuelle.' }, { label: 'Liste de prix et modèles prêts', info: 'Enregistrez services et matériaux une fois et réutilisez-les sans tout retaper.' }, { label: 'Photos, options et améliorations dans la proposition', info: 'Le client choisit des extras et des forfaits Essentiel / Recommandé / Premium et dépense plus de lui-même.' }, { label: 'Licence, assurance et garantie sur la proposition', info: 'Preuve de confiance visible pour que le client décide sans crainte.' }, { label: 'Sachez quand le client a ouvert votre proposition', info: 'Connaissez le moment où il la regarde, pour relancer au bon moment.' }, { label: 'Rappel de relance les bons jours', info: 'Message prêt à envoyer à 1, 3, 7 et 14 jours pour que la proposition ne meure pas dans l’oubli.' }, { label: 'Liste de sauvetage et coach de signature', info: 'Propositions en attente avec la prochaine étape suggérée : ajuster périmètre, délai ou acompte, ou répondre à l’objection.' }, { label: 'Avenant quand le chantier change', info: 'Ordre de changement à partir du devis approuvé, avec approbation du client.' }, { label: 'Demande d’avis et de recommandation', info: 'Message prêt pour demander un avis et des recommandations juste après le chantier.' }, { label: 'Métriques complètes et objectifs', info: 'Taux de signature, ticket moyen, objectif du mois et ce qu’il reste pour l’atteindre.' }, { label: "Chat d'équipe avec photos et fichiers", info: "Parlez à votre équipe dans l'application, en direct ou à tout le monde, avec accusés de lecture, photos et documents joints." }] },
    { name: 'Business', blurb: 'Pour les petites équipes qui chiffrent ensemble.', monthly: '29.99', annual: '299', features: [{ label: 'Tout Pro', info: 'Tous les outils Pro, plus tout ce qui suit.' }, { label: 'Jusqu’à 5 utilisateurs avec permissions', info: 'Chacun son accès ; vous contrôlez qui voit et fait quoi.' }, { label: 'L’équipe ne voit ni vos coûts ni votre marge', info: 'Le personnel chiffre au prix de vente ; le profit reste visible pour vous seul.' }, { label: 'Même liste de prix et clauses pour tous', info: 'Personne ne chiffre avec de vieux prix ou de mauvais textes.' }, { label: 'Pipeline par responsable', info: 'Voyez qui a des propositions en attente et qui signe le plus.' }, { label: 'Rapports par type de service et marge', info: 'Découvrez quels chantiers rapportent et lesquels ne donnent que du travail.' }, { label: 'Importez et exportez vos données', info: 'Apportez clients et liste depuis un tableur ; sortez vos données quand vous voulez.' }, { label: 'Intégrations API et Zapier', info: 'Connectez CrushTheQuote à Zapier et à vos autres outils : un devis approuvé déclenche tâches, messages et enregistrements automatiquement.' }, { label: "Chat d'équipe avec photos et fichiers", info: "Parlez à votre équipe dans l'application, en direct ou à tout le monde, avec accusés de lecture, photos et documents joints." }] },
  ],
  faqKicker: 'Questions fréquentes', faqTitle: 'Des réponses directes',
  faqs: [
    { q: 'CrushTheQuote m’apporte-t-il des leads ?', a: 'Non, et c’est le but. Il vous aide à signer plus des occasions que vous avez déjà, au lieu de vous vendre plus de leads à perdre.' },
    { q: 'Dois-je changer mon CRM ou ma comptabilité ?', a: 'Non. CrushTheQuote agit avant le chantier : chiffrer, proposer, relancer et obtenir l’approbation. Gardez ce que vous utilisez ensuite.' },
    { q: 'Comment le client reçoit-il la proposition ?', a: 'Par courriel depuis notre serveur avec PDF joint et lien sécurisé, ou par WhatsApp/SMS depuis votre téléphone avec le message prêt. Le client approuve sur le lien.' },
    { q: 'Les relances sont-elles automatiques ?', a: 'L’app vous dit qui contacter, quand, et vous donne le message prêt. Vous appuyez sur envoyer : aucun frais de SMS ou WhatsApp automatique.' },
    { q: 'Quelles langues et devises ?', a: 'English, Português (BR), Español et Français, avec USD, BRL, EUR et CAD, taxes configurables et textes de paiement locaux.' },
    { q: 'Comment fonctionne l’essai gratuit de 15 jours ?', a: 'Chaque forfait commence par 15 jours gratuits sur le forfait choisi. La carte est collectée au paiement et Pro (14,99 $ US/mois) commence le jour 16 sauf annulation ou changement de forfait avant : nous vous prévenons avant le premier débit.' },
    { q: 'Que signifie bêta pour le prix ?', a: 'Vous bloquez le tarif fondateur pendant qu’on termine le lancement public avec de vrais entrepreneurs. Prix affichés en dollars américains.' },
  ],
  finalTitle: 'Votre prochain chantier est déjà dans vos courriels envoyés.',
  finalSub: 'Créez votre compte, répondez à trois questions et envoyez votre premier devis aujourd’hui.',
  footerTagline: 'Chiffrez. Envoyez. Signez.',
  footerNote: 'Conçu pour les petits entrepreneurs. Bêta : tarifs fondateurs en USD.',
}

export const marketingCopy: Record<SiteLocale, MarketingCopy> = {
  'en-US': en, 'pt-BR': pt, 'es-ES': es, 'fr-FR': fr,
}

export type PricingCell = boolean | string
export interface PricingPageCopy {
  kicker: string; title: string; sub: string; annualSave: string
  compareTitle: string; compareSub: string; feature: string
  included: string; notIncluded: string
  groups: { title: string; rows: { label: string; values: [PricingCell, PricingCell, PricingCell] }[] }[]
  noteTitle: string; notes: string[]
  faqTitle: string; faqs: { q: string; a: string }[]
  proofTitle: string; proofCards: { title: string; text: string }[]; proofTrust: string
}

const pricingEn: PricingPageCopy = {
  kicker: '15 DAYS FREE — NO CHARGE TODAY', title: 'Turn quotes into signed work.',
  sub: 'Margin protected on every quote. Follow-up that never lets a client slip. Team organized. 15 free days on the plan you choose.',
  annualSave: 'Annual = about 2 months free',
  proofTitle: 'Built for people who live off the job', proofTrust: '15 days free · No charge today · Cancel anytime · In 4 languages',
  proofCards: [{title:'Margin protected',text:'You see cost and profit. The client only sees the final price.'},{title:'No client slips away',text:'Follow-up reminds you who still has not answered.'},{title:'Team under control',text:'Internal approval before anything reaches the client.'}],
  compareTitle: 'Compare every plan', compareSub: 'No per-message fees. No automatic SMS or WhatsApp charges. You stay in control of every send.',
  feature: 'Feature', included: 'Included', notIncluded: 'Not included',
  groups: [
    { title: 'Proposals', rows: [
      { label: 'Client list with job history', values: [true, true, true] },
      { label: 'Quotes', values: ['10 / month', 'Unlimited', 'Unlimited'] },
      { label: 'Cost, contingency, margin/markup & tax calculator', values: [true, true, true] },
      { label: 'Proposal secure link & PDF', values: [true, true, true] },
      { label: 'Invoice from approved proposal (deposit & stages)', values: [true, true, true] },
      { label: 'Card / ACH payment straight to your bank (optional)', values: [true, true, true] },
      { label: 'Email proposal from server with PDF + link', values: [true, true, true] },
      { label: 'WhatsApp / SMS ready from your phone', values: [true, true, true] },
      { label: 'Photos, optional upgrades & Good / Better / Best', values: [false, true, true] },
      { label: 'Sections & client-view controls', values: [false, true, true] },
      { label: 'Price book & full proposal templates', values: [false, true, 'Shared with team'] },
      { label: 'Payment schedule & reusable clauses', values: [false, true, 'Shared clauses'] },
      { label: 'Logo & trust proof on proposal', values: [true, true, true] },
    ]},
    { title: 'Closing', rows: [
      { label: 'Approval tracking & typed signature', values: [true, true, true] },
      { label: 'Proposal view tracking', values: [false, true, true] },
      { label: '1-3-7-14 day follow-up cadence', values: [false, true, true] },
      { label: 'Ready-to-send follow-up messages', values: [false, true, true] },
      { label: 'Rescue list & heat score', values: [false, true, true] },
      { label: 'Closing coach & objection scripts', values: [false, true, true] },
      { label: 'Review & referral request', values: [false, true, true] },
      { label: 'Change orders / add-ons', values: [false, true, true] },
    ]},
    { title: 'Productivity', rows: [
      { label: 'Dashboard', values: ['Basic', 'Full', 'Full'] },
      { label: 'Goals, money leaks & close-rate metrics', values: [false, true, true] },
      { label: 'Archive, search & duplicate quotes', values: [true, true, true] },
      { label: 'Price-book CSV import / export', values: [false, true, true] },
      { label: 'Data export', values: [true, true, true] },
      { label: 'Languages EN / PT-BR / ES / FR', values: [true, true, true] },
      { label: 'Currencies USD / BRL / EUR / CAD', values: [true, true, true] },
      { label: 'Configurable taxes (including no tax)', values: [true, true, true] },
    ]},
    { title: 'Team & support', rows: [
      { label: 'Users included', values: ['1', '2', 'Up to 5'] },
      { label: 'Permissions by role', values: [false, true, true] },
      { label: 'Hide costs & margin from staff', values: [false, false, true] },
      { label: 'Shared price book, templates & clauses', values: [false, false, true] },
      { label: 'Pipeline by owner', values: [false, false, true] },
      { label: 'Reports by service, owner & margin', values: [false, false, true] },
      { label: 'Team chat with photos & files', values: [true, true, true] },
      { label: 'Beta product updates', values: [true, true, true] },
    ]},
  ],
  noteTitle: 'Honest beta notes',
  notes: [
    'Prices are shown in US dollars (USD). Taxes may vary by country or region and are not included unless stated at checkout.',
    'These are beta founding prices. Plans, limits and features may evolve before public launch; founding members keep their price while subscribed.',
    'Cancel anytime. No refund or money-back guarantee is promised on this page.',
    'CrushTheQuote does not sell leads, does not send automatic SMS/WhatsApp, and the closing coach is rule-based guidance — not generative AI.',
  ],
  faqTitle: 'Pricing questions',
  faqs: [
    { q: 'Why are prices in US dollars?', a: 'CrushTheQuote launches first for the US market, so beta founding pricing is in USD for every country. Inside the app you can still quote in USD, BRL, EUR or CAD.' },
    { q: 'What does annual billing save?', a: 'Annual is roughly two months free: Starter US$99/year, Pro US$149/year and Business US$299/year, compared with paying monthly for twelve months.' },
    { q: 'Can I cancel anytime?', a: 'Yes. Cancel anytime to stop future renewals. This page does not promise a refund or money-back guarantee.' },
    { q: 'Are there per-message fees?', a: 'No. Email is sent from our server, and WhatsApp/SMS open ready from your own phone. There is no automatic SMS or WhatsApp sending and no per-message charge from us.' },
    { q: 'Which plan should I start with?', a: 'Starter if you quote occasionally and work solo. Pro if you quote every week and want follow-up, rescue, photos, options and templates. Business when a small team quotes together and needs permissions and shared tools.' },
    { q: 'Will founding prices change?', a: 'Plans and limits may evolve before public launch, but founding members keep their beta price while subscribed.' },
  ],
}

const pricingPt: PricingPageCopy = {
  kicker: '15 DIAS GRÁTIS — SEM COBRANÇA HOJE', title: 'Transforme orçamentos em trabalho assinado.',
  sub: 'Margem protegida em cada orçamento. Follow-up que não deixa cliente escapar. Equipe organizada. 15 dias grátis no plano que você escolher.',
  annualSave: 'Anual = cerca de 2 meses grátis',
  proofTitle: 'Feito para quem vive de obra', proofTrust: '15 dias grátis · Sem cobrança hoje · Cancele quando quiser · Em 4 idiomas',
  proofCards: [{title:'Margem protegida',text:'Você vê custo e lucro. O cliente só vê o preço final.'},{title:'Cliente não escapa',text:'O follow-up lembra de quem ainda não respondeu.'},{title:'Equipe sob controle',text:'Aprovação interna antes de enviar ao cliente.'}],
  compareTitle: 'Compare todos os planos', compareSub: 'Sem taxa por mensagem. Sem custo de SMS ou WhatsApp automático. Você controla cada envio.',
  feature: 'Recurso', included: 'Incluído', notIncluded: 'Não incluído',
  groups: [
    { title: 'Propostas', rows: [
      { label: 'Cadastro de clientes com histórico de trabalhos', values: [true, true, true] },
      { label: 'Orçamentos', values: ['10 / mês', 'Ilimitados', 'Ilimitados'] },
      { label: 'Calculadora de custo, contingência, margem/markup e imposto', values: [true, true, true] },
      { label: 'Link seguro da proposta e PDF', values: [true, true, true] },
      { label: 'Fatura da proposta aprovada (entrada e etapas)', values: [true, true, true] },
      { label: 'Recebimento por cartão / ACH direto na sua conta (opcional)', values: [true, true, true] },
      { label: 'E-mail pelo servidor com PDF + link', values: [true, true, true] },
      { label: 'WhatsApp / SMS prontos no seu celular', values: [true, true, true] },
      { label: 'Fotos, upgrades opcionais e Essencial / Recomendado / Premium', values: [false, true, true] },
      { label: 'Seções e controle do que o cliente vê', values: [false, true, true] },
      { label: 'Tabela de preços e modelos completos', values: [false, true, 'Compartilhados'] },
      { label: 'Cronograma de pagamento e cláusulas reutilizáveis', values: [false, true, 'Cláusulas compartilhadas'] },
      { label: 'Logotipo e prova de confiança na proposta', values: [true, true, true] },
    ]},
    { title: 'Fechamento', rows: [
      { label: 'Acompanhamento de aprovação e assinatura digitada', values: [true, true, true] },
      { label: 'Registro de visualização da proposta', values: [false, true, true] },
      { label: 'Cadência de follow-up 1-3-7-14 dias', values: [false, true, true] },
      { label: 'Mensagens de follow-up prontas', values: [false, true, true] },
      { label: 'Lista de resgate e pontuação de calor', values: [false, true, true] },
      { label: 'Coach de fechamento e roteiros de objeção', values: [false, true, true] },
      { label: 'Pedido de avaliação e indicação', values: [false, true, true] },
      { label: 'Aditivos / change orders', values: [false, true, true] },
    ]},
    { title: 'Produtividade', rows: [
      { label: 'Dashboard', values: ['Básico', 'Completo', 'Completo'] },
      { label: 'Metas, vazamentos e taxa de fechamento', values: [false, true, true] },
      { label: 'Arquivar, buscar e duplicar orçamentos', values: [true, true, true] },
      { label: 'Importar / exportar tabela em CSV', values: [false, true, true] },
      { label: 'Exportação de dados', values: [true, true, true] },
      { label: 'Idiomas EN / PT-BR / ES / FR', values: [true, true, true] },
      { label: 'Moedas USD / BRL / EUR / CAD', values: [true, true, true] },
      { label: 'Impostos configuráveis (inclusive sem imposto)', values: [true, true, true] },
    ]},
    { title: 'Equipe e suporte', rows: [
      { label: 'Usuários incluídos', values: ['1', '2', 'Até 5'] },
      { label: 'Permissões por função', values: [false, true, true] },
      { label: 'Ocultar custos e margem da equipe', values: [false, false, true] },
      { label: 'Tabela, modelos e cláusulas compartilhados', values: [false, false, true] },
      { label: 'Pipeline por responsável', values: [false, false, true] },
      { label: 'Relatórios por serviço, responsável e margem', values: [false, false, true] },
      { label: 'Chat da equipe com fotos e arquivos', values: [true, true, true] },
      { label: 'Atualizações do produto no beta', values: [true, true, true] },
    ]},
  ],
  noteTitle: 'Notas honestas do beta',
  notes: [
    'Preços exibidos em dólares americanos (USD). Impostos podem variar por país ou região e não estão incluídos, salvo indicação no checkout.',
    'São preços de fundador no beta. Planos, limites e recursos podem evoluir antes do lançamento público; fundadores mantêm o preço enquanto assinarem.',
    'Cancele quando quiser. Nenhuma garantia de reembolso é prometida nesta página.',
    'O CrushTheQuote não vende leads, não envia SMS/WhatsApp automático e o coach de fechamento é orientação por regras — não IA generativa.',
  ],
  faqTitle: 'Perguntas sobre preços',
  faqs: [
    { q: 'Por que os preços estão em dólares?', a: 'O CrushTheQuote lança primeiro para o mercado dos EUA, então o preço de fundador no beta é em USD para todos os países. Dentro do app você ainda pode orçar em USD, BRL, EUR ou CAD.' },
    { q: 'Quanto economiza no anual?', a: 'O anual equivale a cerca de dois meses grátis: Starter US$ 99/ano, Pro US$ 149/ano e Business US$ 299/ano, comparado a pagar mensal por doze meses.' },
    { q: 'Posso cancelar quando quiser?', a: 'Sim. Cancele quando quiser para parar renovações futuras. Esta página não promete reembolso nem garantia de devolução.' },
    { q: 'Tem taxa por mensagem?', a: 'Não. O e-mail sai do nosso servidor e WhatsApp/SMS abrem prontos no seu celular. Não há envio automático de SMS ou WhatsApp nem cobrança nossa por mensagem.' },
    { q: 'Com qual plano devo começar?', a: 'Starter se você orça de vez em quando e trabalha sozinho. Pro se orça toda semana e quer follow-up, resgate, fotos, opções e modelos. Business quando uma equipe pequena orça junta e precisa de permissões e ferramentas compartilhadas.' },
    { q: 'O preço de fundador vai mudar?', a: 'Planos e limites podem evoluir antes do lançamento público, mas fundadores mantêm o preço do beta enquanto assinarem.' },
  ],
}

const pricingEs: PricingPageCopy = {
  kicker: '15 DÍAS GRATIS — SIN CARGO HOY', title: 'Convierte presupuestos en trabajo firmado.',
  sub: 'Margen protegido en cada presupuesto. Seguimiento que no deja escapar clientes. Equipo organizado. 15 días gratis en el plan que elijas.',
  annualSave: 'Anual = unos 2 meses gratis',
  proofTitle: 'Hecho para quien vive de la obra', proofTrust: '15 días gratis · Sin cargo hoy · Cancela cuando quieras · En 4 idiomas',
  proofCards: [{title:'Margen protegido',text:'Tú ves costo y ganancia. El cliente solo ve el precio final.'},{title:'Ningún cliente se escapa',text:'El seguimiento te recuerda quién aún no respondió.'},{title:'Equipo bajo control',text:'Aprobación interna antes de enviar al cliente.'}],
  compareTitle: 'Compara todos los planes', compareSub: 'Sin costo por mensaje. Sin SMS ni WhatsApp automático. Tú controlas cada envío.',
  feature: 'Función', included: 'Incluido', notIncluded: 'No incluido',
  groups: [
    { title: 'Propuestas', rows: [
      { label: 'Clientes con historial de trabajos', values: [true, true, true] },
      { label: 'Presupuestos', values: ['10 / mes', 'Ilimitados', 'Ilimitados'] },
      { label: 'Calculadora de costo, contingencia, margen/markup e impuestos', values: [true, true, true] },
      { label: 'Enlace seguro de propuesta y PDF', values: [true, true, true] },
      { label: 'Factura de la propuesta aprobada (anticipo y etapas)', values: [true, true, true] },
      { label: 'Cobro por tarjeta / ACH directo a tu banco (opcional)', values: [true, true, true] },
      { label: 'Email desde el servidor con PDF + enlace', values: [true, true, true] },
      { label: 'WhatsApp / SMS listos en tu teléfono', values: [true, true, true] },
      { label: 'Fotos, mejoras opcionales y Esencial / Recomendado / Premium', values: [false, true, true] },
      { label: 'Secciones y control de lo que ve el cliente', values: [false, true, true] },
      { label: 'Lista de precios y plantillas completas', values: [false, true, 'Compartidas'] },
      { label: 'Cronograma de pago y cláusulas reutilizables', values: [false, true, 'Cláusulas compartidas'] },
      { label: 'Logo y prueba de confianza en la propuesta', values: [true, true, true] },
    ]},
    { title: 'Cierre', rows: [
      { label: 'Seguimiento de aprobación y firma escrita', values: [true, true, true] },
      { label: 'Registro de vistas de la propuesta', values: [false, true, true] },
      { label: 'Cadencia de seguimiento 1-3-7-14 días', values: [false, true, true] },
      { label: 'Mensajes de seguimiento listos', values: [false, true, true] },
      { label: 'Lista de rescate y puntuación de interés', values: [false, true, true] },
      { label: 'Coach de cierre y guiones de objeciones', values: [false, true, true] },
      { label: 'Solicitud de reseña y recomendación', values: [false, true, true] },
      { label: 'Aditivos / órdenes de cambio', values: [false, true, true] },
    ]},
    { title: 'Productividad', rows: [
      { label: 'Panel', values: ['Básico', 'Completo', 'Completo'] },
      { label: 'Metas, fugas de dinero y tasa de cierre', values: [false, true, true] },
      { label: 'Archivar, buscar y duplicar presupuestos', values: [true, true, true] },
      { label: 'Importar / exportar lista en CSV', values: [false, true, true] },
      { label: 'Exportación de datos', values: [true, true, true] },
      { label: 'Idiomas EN / PT-BR / ES / FR', values: [true, true, true] },
      { label: 'Monedas USD / BRL / EUR / CAD', values: [true, true, true] },
      { label: 'Impuestos configurables (incluido sin impuestos)', values: [true, true, true] },
    ]},
    { title: 'Equipo y soporte', rows: [
      { label: 'Usuarios incluidos', values: ['1', '2', 'Hasta 5'] },
      { label: 'Permisos por rol', values: [false, true, true] },
      { label: 'Ocultar costos y margen al equipo', values: [false, false, true] },
      { label: 'Lista, plantillas y cláusulas compartidas', values: [false, false, true] },
      { label: 'Pipeline por responsable', values: [false, false, true] },
      { label: 'Informes por servicio, responsable y margen', values: [false, false, true] },
      { label: 'Chat del equipo con fotos y archivos', values: [true, true, true] },
      { label: 'Actualizaciones del producto en beta', values: [true, true, true] },
    ]},
  ],
  noteTitle: 'Notas honestas de la beta',
  notes: [
    'Precios mostrados en dólares estadounidenses (USD). Los impuestos pueden variar por país o región y no están incluidos salvo indicación en el checkout.',
    'Son precios fundador en beta. Planes, límites y funciones pueden evolucionar antes del lanzamiento público; los fundadores mantienen su precio mientras estén suscritos.',
    'Cancela cuando quieras. En esta página no se promete reembolso ni garantía de devolución.',
    'CrushTheQuote no vende leads, no envía SMS/WhatsApp automático y el coach de cierre es guía por reglas, no IA generativa.',
  ],
  faqTitle: 'Preguntas sobre precios',
  faqs: [
    { q: '¿Por qué los precios están en dólares?', a: 'CrushTheQuote se lanza primero para el mercado de EE. UU., así que el precio fundador en beta es en USD para todos los países. Dentro de la app puedes presupuestar en USD, BRL, EUR o CAD.' },
    { q: '¿Cuánto ahorra el plan anual?', a: 'El anual equivale a unos dos meses gratis: Starter US$99/año, Pro US$149/año y Business US$299/año, frente a pagar mensual durante doce meses.' },
    { q: '¿Puedo cancelar cuando quiera?', a: 'Sí. Cancela cuando quieras para detener renovaciones futuras. Esta página no promete reembolso ni garantía de devolución.' },
    { q: '¿Hay costo por mensaje?', a: 'No. El email sale de nuestro servidor y WhatsApp/SMS se abren listos en tu teléfono. No hay envío automático de SMS o WhatsApp ni cobro nuestro por mensaje.' },
    { q: '¿Con qué plan debería empezar?', a: 'Starter si presupuestas de vez en cuando y trabajas solo. Pro si presupuestas cada semana y quieres seguimiento, rescate, fotos, opciones y plantillas. Business cuando un equipo pequeño presupuesta junto y necesita permisos y herramientas compartidas.' },
    { q: '¿Cambiará el precio fundador?', a: 'Planes y límites pueden evolucionar antes del lanzamiento público, pero los fundadores mantienen su precio beta mientras estén suscritos.' },
  ],
}

const pricingFr: PricingPageCopy = {
  kicker: '15 JOURS GRATUITS — RIEN À PAYER AUJOURD’HUI', title: 'Transformez vos devis en chantiers signés.',
  sub: 'Marge protégée sur chaque devis. Relances qui ne laissent aucun client s’échapper. Équipe organisée. 15 jours gratuits sur le forfait choisi.',
  annualSave: 'Annuel = environ 2 mois gratuits',
  proofTitle: 'Conçu pour ceux qui vivent du chantier', proofTrust: '15 jours gratuits · Rien à payer aujourd’hui · Annulez quand vous voulez · En 4 langues',
  proofCards: [{title:'Marge protégée',text:'Vous voyez coûts et profit. Le client ne voit que le prix final.'},{title:'Aucun client ne s’échappe',text:'Les relances vous rappellent qui n’a pas encore répondu.'},{title:'Équipe sous contrôle',text:'Approbation interne avant tout envoi au client.'}],
  compareTitle: 'Comparez tous les forfaits', compareSub: 'Aucun frais par message. Aucun SMS ni WhatsApp automatique. Vous contrôlez chaque envoi.',
  feature: 'Fonction', included: 'Inclus', notIncluded: 'Non inclus',
  groups: [
    { title: 'Propositions', rows: [
      { label: 'Clients avec historique des chantiers', values: [true, true, true] },
      { label: 'Devis', values: ['10 / mois', 'Illimités', 'Illimités'] },
      { label: 'Calculateur coût, imprévus, marge/markup et taxes', values: [true, true, true] },
      { label: 'Lien sécurisé de proposition et PDF', values: [true, true, true] },
      { label: 'Facture de la proposition approuvée (acompte et étapes)', values: [true, true, true] },
      { label: 'Encaissement par carte / ACH directement à votre banque (optionnel)', values: [true, true, true] },
      { label: 'Courriel depuis le serveur avec PDF + lien', values: [true, true, true] },
      { label: 'WhatsApp / SMS prêts sur votre téléphone', values: [true, true, true] },
      { label: 'Photos, améliorations optionnelles et Essentiel / Recommandé / Premium', values: [false, true, true] },
      { label: 'Sections et contrôle de ce que voit le client', values: [false, true, true] },
      { label: 'Liste de prix et modèles complets', values: [false, true, 'Partagés'] },
      { label: 'Échéancier de paiement et clauses réutilisables', values: [false, true, 'Clauses partagées'] },
      { label: 'Logo et preuve de confiance sur la proposition', values: [true, true, true] },
    ]},
    { title: 'Signature', rows: [
      { label: 'Suivi d’approbation et signature tapée', values: [true, true, true] },
      { label: 'Suivi des consultations de la proposition', values: [false, true, true] },
      { label: 'Cadence de relance 1-3-7-14 jours', values: [false, true, true] },
      { label: 'Messages de relance prêts à envoyer', values: [false, true, true] },
      { label: 'Liste de sauvetage et score d’intérêt', values: [false, true, true] },
      { label: 'Coach de signature et scripts d’objections', values: [false, true, true] },
      { label: 'Demande d’avis et de recommandation', values: [false, true, true] },
      { label: 'Avenants / ordres de changement', values: [false, true, true] },
    ]},
    { title: 'Productivité', rows: [
      { label: 'Tableau de bord', values: ['De base', 'Complet', 'Complet'] },
      { label: 'Objectifs, fuites d’argent et taux de signature', values: [false, true, true] },
      { label: 'Archiver, chercher et dupliquer des devis', values: [true, true, true] },
      { label: 'Import / export CSV de la liste de prix', values: [false, true, true] },
      { label: 'Export des données', values: [true, true, true] },
      { label: 'Langues EN / PT-BR / ES / FR', values: [true, true, true] },
      { label: 'Devises USD / BRL / EUR / CAD', values: [true, true, true] },
      { label: 'Taxes configurables (y compris sans taxe)', values: [true, true, true] },
    ]},
    { title: 'Équipe et support', rows: [
      { label: 'Utilisateurs inclus', values: ['1', '2', 'Jusqu’à 5'] },
      { label: 'Permissions par rôle', values: [false, true, true] },
      { label: 'Masquer coûts et marge à l’équipe', values: [false, false, true] },
      { label: 'Liste, modèles et clauses partagés', values: [false, false, true] },
      { label: 'Pipeline par responsable', values: [false, false, true] },
      { label: 'Rapports par service, responsable et marge', values: [false, false, true] },
      { label: "Chat d'équipe avec photos et fichiers", values: [true, true, true] },
      { label: 'Mises à jour du produit en bêta', values: [true, true, true] },
    ]},
  ],
  noteTitle: 'Notes honnêtes sur la bêta',
  notes: [
    'Prix affichés en dollars américains (USD). Les taxes peuvent varier selon le pays ou la région et ne sont pas incluses sauf indication au paiement.',
    'Ce sont des tarifs fondateurs en bêta. Forfaits, limites et fonctions peuvent évoluer avant le lancement public ; les fondateurs gardent leur prix tant qu’ils sont abonnés.',
    'Annulez à tout moment. Aucun remboursement ni garantie de remboursement n’est promis sur cette page.',
    'CrushTheQuote ne vend pas de leads, n’envoie pas de SMS/WhatsApp automatique et le coach de signature est une guidance par règles — pas de l’IA générative.',
  ],
  faqTitle: 'Questions sur les tarifs',
  faqs: [
    { q: 'Pourquoi les prix sont-ils en dollars américains ?', a: 'CrushTheQuote se lance d’abord sur le marché américain, donc le tarif fondateur en bêta est en USD pour tous les pays. Dans l’app, vous pouvez chiffrer en USD, BRL, EUR ou CAD.' },
    { q: 'Combien économise l’annuel ?', a: 'L’annuel équivaut à environ deux mois gratuits : Starter 99 $ US/an, Pro 149 $ US/an et Business 299 $ US/an, comparé au mensuel pendant douze mois.' },
    { q: 'Puis-je annuler à tout moment ?', a: 'Oui. Annulez à tout moment pour arrêter les renouvellements futurs. Cette page ne promet ni remboursement ni garantie de remboursement.' },
    { q: 'Y a-t-il des frais par message ?', a: 'Non. Le courriel part de notre serveur et WhatsApp/SMS s’ouvrent prêts sur votre téléphone. Aucun envoi automatique SMS ou WhatsApp, aucun frais par message de notre part.' },
    { q: 'Par quel forfait commencer ?', a: 'Starter si vous chiffrez à l’occasion et travaillez seul. Pro si vous chiffrez chaque semaine et voulez relances, sauvetage, photos, options et modèles. Business quand une petite équipe chiffre ensemble et a besoin de permissions et d’outils partagés.' },
    { q: 'Le tarif fondateur va-t-il changer ?', a: 'Forfaits et limites peuvent évoluer avant le lancement public, mais les fondateurs gardent leur prix bêta tant qu’ils sont abonnés.' },
  ],
}

export const pricingCopy: Record<SiteLocale, PricingPageCopy> = {
  'en-US': pricingEn, 'pt-BR': pricingPt, 'es-ES': pricingEs, 'fr-FR': pricingFr,
}
