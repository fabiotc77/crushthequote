import type { SiteLocale } from './marketingContent.ts'
import type { GuideTopic, LegalKind } from '../lib/siteRouting.ts'

/**
 * SEO copy for the public website: page meta, footer/guide chrome and the
 * legal pages, in the 4 site languages. Imported by MarketingSite (runtime
 * head updates) and by scripts/prerender-seo.mjs (static HTML per route),
 * so the initial HTML and the hydrated page always say the same thing.
 * Relative imports carry the .ts extension so Node can load this file.
 */

export interface SeoMeta { title: string; description: string; ogLocale: string }

export const OG_IMAGE = 'https://crushthequote.com/og-image.svg'

export const homeSeo: Record<SiteLocale, SeoMeta> = {
  'en-US': { title: 'Contractor Quote & Estimate Software | CrushTheQuote', description: 'CrushTheQuote is proposal software for small contractors: price with real margins, send proposals clients open, and follow up until they sign. 15-day free trial, then from US$9.99/month.', ogLocale: 'en_US' },
  'pt-BR': { title: 'Software de orçamentos para prestadores | CrushTheQuote', description: 'Orce com margem real, envie propostas que o cliente abre e faça follow-up até assinar. 15 dias grátis, depois a partir de US$ 9,99/mês.', ogLocale: 'pt_BR' },
  'es-ES': { title: 'Software de presupuestos para contratistas | CrushTheQuote', description: 'Presupuesta con margen real, envía propuestas que el cliente abre y haz seguimiento hasta firmar. 15 días gratis, luego desde US$9.99/mes.', ogLocale: 'es_ES' },
  'fr-FR': { title: 'Logiciel de devis pour artisans et entrepreneurs | CrushTheQuote', description: 'Chiffrez avec une vraie marge, envoyez des propositions que le client ouvre et relancez jusqu’à la signature. 15 jours gratuits, puis dès 9,99 $ US/mois.', ogLocale: 'fr_FR' },
}

export const pricingSeo: Record<SiteLocale, SeoMeta> = {
  'en-US': { title: 'Contractor Quote Software Pricing | CrushTheQuote', description: 'Compare CrushTheQuote Starter, Pro and Business beta founding plans from US$9.99/month. Every plan starts with 15 free days on the plan you choose.', ogLocale: 'en_US' },
  'pt-BR': { title: 'Preços do software de orçamentos | CrushTheQuote', description: 'Compare Starter, Pro e Business do CrushTheQuote a partir de US$ 9,99/mês. Todo plano começa com 15 dias grátis no plano que você escolher.', ogLocale: 'pt_BR' },
  'es-ES': { title: 'Precios del software de presupuestos | CrushTheQuote', description: 'Compara Starter, Pro y Business de CrushTheQuote desde US$9.99/mes. Todo plan empieza con 15 días gratis en el plan que elijas.', ogLocale: 'es_ES' },
  'fr-FR': { title: 'Tarifs du logiciel de devis | CrushTheQuote', description: 'Comparez Starter, Pro et Business de CrushTheQuote dès 9,99 $ US/mois. Chaque forfait commence par 15 jours gratuits sur le forfait choisi.', ogLocale: 'fr_FR' },
}

export interface SiteChrome {
  privacy: string; terms: string; guides: string
  guidesTitle: string; guidesSub: string; readGuide: string
  guideShort: Record<GuideTopic, string>
  updatedLabel: string; breadcrumbHome: string; relatedGuides: string
  notFoundTitle: string; notFoundText: string; notFoundHome: string; notFoundPricing: string
}

export const siteChrome: Record<SiteLocale, SiteChrome> = {
  'en-US': {
    privacy: 'Privacy Policy', terms: 'Terms of Service', guides: 'Guides',
    guidesTitle: 'Free estimating guides', guidesSub: 'Practical checklists for the quotes small contractors send every week — what to include, what to price, and what clients actually compare.',
    readGuide: 'Read the guide',
    guideShort: { 'estimate-template': 'Estimate template', 'painting-estimate': 'Painting estimate', 'bathroom-remodel-quote': 'Bathroom remodel quote', 'kitchen-remodel-estimate': 'Kitchen remodel estimate' },
    updatedLabel: 'Last updated', breadcrumbHome: 'Home', relatedGuides: 'More guides',
    notFoundTitle: 'Page not found', notFoundText: 'This page does not exist or has moved. Head back to the homepage, check pricing, or read one of our estimating guides.',
    notFoundHome: 'Back to homepage', notFoundPricing: 'See pricing',
  },
  'pt-BR': {
    privacy: 'Política de Privacidade', terms: 'Termos de Uso', guides: 'Guias',
    guidesTitle: 'Guias gratuitos de orçamento', guidesSub: 'Checklists práticos para os orçamentos que pequenos prestadores enviam toda semana: o que incluir, como precificar e o que o cliente realmente compara.',
    readGuide: 'Ler o guia',
    guideShort: { 'estimate-template': 'Modelo de orçamento', 'painting-estimate': 'Orçamento de pintura', 'bathroom-remodel-quote': 'Orçamento de reforma de banheiro', 'kitchen-remodel-estimate': 'Orçamento de reforma de cozinha' },
    updatedLabel: 'Última atualização', breadcrumbHome: 'Início', relatedGuides: 'Outros guias',
    notFoundTitle: 'Página não encontrada', notFoundText: 'Esta página não existe ou mudou de endereço. Volte para a página inicial, veja os preços ou leia um dos nossos guias de orçamento.',
    notFoundHome: 'Voltar ao início', notFoundPricing: 'Ver preços',
  },
  'es-ES': {
    privacy: 'Política de privacidad', terms: 'Términos del servicio', guides: 'Guías',
    guidesTitle: 'Guías gratuitas de presupuestos', guidesSub: 'Listas prácticas para los presupuestos que los pequeños contratistas envían cada semana: qué incluir, cómo poner precio y qué compara realmente el cliente.',
    readGuide: 'Leer la guía',
    guideShort: { 'estimate-template': 'Plantilla de presupuesto', 'painting-estimate': 'Presupuesto de pintura', 'bathroom-remodel-quote': 'Presupuesto de reforma de baño', 'kitchen-remodel-estimate': 'Presupuesto de reforma de cocina' },
    updatedLabel: 'Última actualización', breadcrumbHome: 'Inicio', relatedGuides: 'Más guías',
    notFoundTitle: 'Página no encontrada', notFoundText: 'Esta página no existe o cambió de dirección. Vuelve a la página principal, mira los precios o lee una de nuestras guías de presupuestos.',
    notFoundHome: 'Volver al inicio', notFoundPricing: 'Ver precios',
  },
  'fr-FR': {
    privacy: 'Politique de confidentialité', terms: 'Conditions d’utilisation', guides: 'Guides',
    guidesTitle: 'Guides gratuits pour vos devis', guidesSub: 'Des listes pratiques pour les devis que les petits entrepreneurs envoient chaque semaine : quoi inclure, comment chiffrer et ce que le client compare vraiment.',
    readGuide: 'Lire le guide',
    guideShort: { 'estimate-template': 'Modèle de devis', 'painting-estimate': 'Devis peinture', 'bathroom-remodel-quote': 'Devis rénovation salle de bain', 'kitchen-remodel-estimate': 'Devis rénovation cuisine' },
    updatedLabel: 'Dernière mise à jour', breadcrumbHome: 'Accueil', relatedGuides: 'Autres guides',
    notFoundTitle: 'Page introuvable', notFoundText: 'Cette page n’existe pas ou a déménagé. Retournez à l’accueil, consultez les tarifs ou lisez un de nos guides de devis.',
    notFoundHome: 'Retour à l’accueil', notFoundPricing: 'Voir les tarifs',
  },
}

export interface LegalCopy {
  title: string; description: string; h1: string; intro: string
  sections: { h: string; items: string[] }[]
}

export const LEGAL_UPDATED = '2026-12-19'
const CONTACT = 'register@crushthequote.com'

const privacyEn: LegalCopy = {
  title: 'Privacy Policy | CrushTheQuote',
  description: 'How CrushTheQuote collects, uses and protects account, quote and client data, which processors we use, and the rights you have over your data.',
  h1: 'Privacy Policy',
  intro: `CrushTheQuote is quote and proposal software for small contractors, available at crushthequote.com and app.crushthequote.com. This policy explains what data we process and why. Questions or requests: ${CONTACT}.`,
  sections: [
    { h: 'Data we collect', items: [
      'Account data: name, email, company name, phone, language, currency and tax settings you enter.',
      'Business data you create: clients, quotes, costs, margins, proposals, photos, invoices, team members and chat messages.',
      'Proposal activity: when a client opens a proposal link and approves it (name typed, options chosen, time).',
      'Technical data: IP address, browser and device information in server logs, used for security and debugging.',
    ] },
    { h: 'How we use it', items: [
      'To run the service: save and sync your quotes, send proposal emails, show approval status and team features.',
      'To secure accounts, prevent abuse and fix errors.',
      'To contact you about your account, billing and important product changes. We do not sell your data and we do not send marketing email without your consent.',
    ] },
    { h: 'Who processes data for us', items: [
      'Supabase (database, authentication and file storage), Cloudflare (hosting and network) and Resend (transactional email). Each processes data only to provide its service to us.',
      'If you connect your own Stripe account to receive card/ACH payments, payment data is processed by Stripe under its own policy; card numbers never touch CrushTheQuote.',
      'WhatsApp and SMS messages are sent from your own phone; we only prepare the text.',
    ] },
    { h: 'Your clients’ data', items: [
      'You decide which client data to enter and are responsible for having a lawful basis to use it. We process it only on your instructions to provide the service.',
      'Proposal links contain a secret token; anyone with the link can view that proposal, so share links only with the intended client.',
    ] },
    { h: 'Cookies and local storage', items: [
      'We use local storage to keep you signed in, remember language and save work on your device. We do not use advertising trackers on the website or in the app.',
    ] },
    { h: 'Retention and deletion', items: [
      'Data is kept while your account is active. When a team member is removed, their login is deleted and their quotes stay with the company.',
      `You can export your data in the app and ask us at ${CONTACT} to delete your account and associated data. Backups are purged on their normal rotation.`,
    ] },
    { h: 'Your rights', items: [
      'Depending on where you live (for example GDPR in Europe or LGPD in Brazil), you may access, correct, export or delete your personal data and object to certain processing.',
      `To exercise a right, email ${CONTACT} from your account email. We answer within the deadline required by applicable law.`,
    ] },
    { h: 'Security, children and changes', items: [
      'Data travels over HTTPS, passwords are hashed by our auth provider, and access to production data is restricted. No system is perfectly secure; report suspected issues to the contact above.',
      'CrushTheQuote is a business tool and is not directed at children under 16.',
      'If this policy changes materially, we will update this page and the date below, and notify account owners by email when required.',
    ] },
  ],
}

const termsEn: LegalCopy = {
  title: 'Terms of Service | CrushTheQuote',
  description: 'The terms for using CrushTheQuote: accounts, 15-day trial, plans and billing, acceptable use, your content, and limits of liability.',
  h1: 'Terms of Service',
  intro: `These terms govern your use of CrushTheQuote (crushthequote.com and app.crushthequote.com), quote and proposal software for small contractors. By creating an account you accept them. Questions: ${CONTACT}.`,
  sections: [
    { h: 'The service', items: [
      'CrushTheQuote helps you price jobs, send proposals, track approvals and follow up. It does not provide leads, legal, tax or accounting advice, and it does not send automatic SMS or WhatsApp messages.',
      'The product is in beta: features, limits and prices may evolve. Founding members keep their beta price while subscribed.',
    ] },
    { h: 'Accounts and teams', items: [
      'You are responsible for your login credentials and for everything done under your account, including team members you invite and the permissions you grant them.',
      'Removing a team member deletes their access and login; quotes they created remain with the company.',
    ] },
    { h: 'Trial, plans and billing', items: [
      'Every plan starts with 15 free days on the plan you choose. A card is collected upfront at checkout; on day 16 the Pro plan (US$14.99/month) starts automatically unless you cancel or change plan before then. We remind you before the first charge.',
      'Plans: Starter US$9.99/month (US$99/year), Pro US$14.99/month (US$149/year), Business US$29.99/month (US$299/year), in US dollars, taxes may apply. Upgrades charge the prorated difference; downgrades take effect at the next cycle with no credit or refund for the current period.',
      'Cancel anytime to stop future renewals. Fees already paid are not refunded unless required by law.',
    ] },
    { h: 'Your content and your clients', items: [
      'Your quotes, client lists, photos and templates remain yours. You grant us the licence needed to store, sync and send them as you direct.',
      'You are responsible for the accuracy of prices, scope, taxes and terms in proposals you send, and for your contracts with your clients. A client approval recorded in the app is evidence of acceptance between you and your client; we are not a party to that contract.',
      'If you receive card/ACH payments, they settle through your own connected Stripe account. We never hold your money.',
    ] },
    { h: 'Acceptable use', items: [
      'Do not use CrushTheQuote to send spam or unlawful content, to impersonate others, to probe or overload our infrastructure, or to access other customers’ data.',
      'API keys are personal to your company; keep them secret and revoke any key you suspect is exposed.',
    ] },
    { h: 'Availability and liability', items: [
      'We work to keep the service available and your data synced, but we do not guarantee uninterrupted or error-free operation. Keep exports of critical data.',
      'To the maximum extent permitted by law, our liability is limited to the fees you paid in the 12 months before the claim, and we are not liable for lost profits or lost jobs.',
    ] },
    { h: 'Ending the service and changes', items: [
      'You may stop using CrushTheQuote and request account deletion at any time. We may suspend accounts that break these terms or put the service or other customers at risk.',
      'We may update these terms; material changes are announced on this page and, when required, by email before they take effect. Continuing to use the service after that means you accept the new terms.',
    ] },
  ],
}

const privacyPt: LegalCopy = {
  title: 'Política de Privacidade | CrushTheQuote',
  description: 'Como o CrushTheQuote coleta, usa e protege dados de conta, orçamentos e clientes, quais processadores usamos e quais são os seus direitos.',
  h1: 'Política de Privacidade',
  intro: `O CrushTheQuote é um software de orçamentos e propostas para pequenos prestadores, em crushthequote.com e app.crushthequote.com. Esta política explica quais dados tratamos e por quê. Dúvidas ou pedidos: ${CONTACT}.`,
  sections: [
    { h: 'Dados que coletamos', items: [
      'Dados da conta: nome, e-mail, empresa, telefone, idioma, moeda e impostos que você configura.',
      'Dados do seu negócio: clientes, orçamentos, custos, margens, propostas, fotos, faturas, equipe e mensagens do chat.',
      'Atividade da proposta: quando o cliente abre o link e aprova (nome digitado, opções escolhidas, horário).',
      'Dados técnicos: IP, navegador e aparelho em registros do servidor, para segurança e correção de erros.',
    ] },
    { h: 'Como usamos', items: [
      'Para operar o serviço: salvar e sincronizar orçamentos, enviar propostas por e-mail, mostrar aprovações e recursos de equipe.',
      'Para proteger contas, evitar abuso e corrigir erros.',
      'Para falar com você sobre conta, cobrança e mudanças importantes. Não vendemos seus dados nem enviamos marketing sem seu consentimento.',
    ] },
    { h: 'Quem trata dados por nós', items: [
      'Supabase (banco de dados, autenticação e arquivos), Cloudflare (hospedagem e rede) e Resend (e-mail transacional). Cada um trata dados só para nos prestar o serviço.',
      'Se você conectar sua própria conta Stripe para receber por cartão/ACH, os dados de pagamento são tratados pela Stripe na política dela; números de cartão nunca passam pelo CrushTheQuote.',
      'WhatsApp e SMS saem do seu celular; nós só preparamos o texto.',
    ] },
    { h: 'Dados dos seus clientes', items: [
      'Você decide quais dados de clientes lançar e é responsável por ter base legal para usá-los. Nós os tratamos só seguindo suas instruções para prestar o serviço.',
      'O link da proposta tem um token secreto; quem tiver o link vê a proposta, então compartilhe só com o cliente certo.',
    ] },
    { h: 'Cookies e armazenamento local', items: [
      'Usamos armazenamento local para manter seu login, lembrar o idioma e salvar o trabalho no aparelho. Não usamos rastreadores de publicidade no site nem no app.',
    ] },
    { h: 'Retenção e exclusão', items: [
      'Os dados ficam enquanto a conta estiver ativa. Ao remover um membro da equipe, o login dele é apagado e os orçamentos ficam com a empresa.',
      `Você pode exportar seus dados no app e pedir em ${CONTACT} a exclusão da conta e dos dados associados. Backups são eliminados na rotação normal.`,
    ] },
    { h: 'Seus direitos', items: [
      'Conforme onde você mora (por exemplo LGPD no Brasil ou GDPR na Europa), você pode acessar, corrigir, exportar ou apagar seus dados pessoais e se opor a certos tratamentos.',
      `Para exercer um direito, escreva para ${CONTACT} a partir do e-mail da conta. Respondemos no prazo exigido pela lei aplicável.`,
    ] },
    { h: 'Segurança, menores e mudanças', items: [
      'Os dados viajam por HTTPS, senhas são protegidas com hash pelo provedor de autenticação e o acesso à produção é restrito. Nenhum sistema é perfeito; reporte suspeitas no contato acima.',
      'O CrushTheQuote é uma ferramenta de trabalho e não é dirigido a menores de 16 anos.',
      'Se esta política mudar de forma relevante, atualizamos esta página e a data abaixo e avisamos os donos de conta por e-mail quando exigido.',
    ] },
  ],
}

const termsPt: LegalCopy = {
  title: 'Termos de Uso | CrushTheQuote',
  description: 'Os termos para usar o CrushTheQuote: conta, trial de 15 dias, planos e cobrança, uso aceitável, seu conteúdo e limites de responsabilidade.',
  h1: 'Termos de Uso',
  intro: `Estes termos regem o uso do CrushTheQuote (crushthequote.com e app.crushthequote.com), software de orçamentos e propostas para pequenos prestadores. Ao criar uma conta você os aceita. Dúvidas: ${CONTACT}.`,
  sections: [
    { h: 'O serviço', items: [
      'O CrushTheQuote ajuda a precificar, enviar propostas, acompanhar aprovações e fazer follow-up. Não fornece leads nem aconselhamento jurídico, fiscal ou contábil, e não envia SMS ou WhatsApp automático.',
      'O produto está em beta: recursos, limites e preços podem evoluir. Fundadores mantêm o preço de beta enquanto assinarem.',
    ] },
    { h: 'Conta e equipe', items: [
      'Você é responsável pelas suas credenciais e por tudo feito na sua conta, incluindo membros convidados e as permissões concedidas.',
      'Remover um membro apaga o acesso e o login dele; os orçamentos criados ficam com a empresa.',
    ] },
    { h: 'Trial, planos e cobrança', items: [
      'Todo plano começa com 15 dias grátis no plano que você escolher. O cartão é coletado no checkout; no dia 16 o plano Pro (US$14.99/mês) começa automaticamente, salvo cancelamento ou troca de plano antes disso. Avisamos antes da primeira cobrança.',
      'Planos: Starter US$9.99/mês (US$99/ano), Pro US$14.99/mês (US$149/ano), Business US$29.99/mês (US$299/ano), em dólares americanos, impostos podem incidir. Upgrade cobra a diferença proporcional; downgrade vale no ciclo seguinte, sem crédito ou reembolso do período atual.',
      'Cancele quando quiser para parar renovações futuras. Valores já pagos não são reembolsados, salvo exigência legal.',
    ] },
    { h: 'Seu conteúdo e seus clientes', items: [
      'Orçamentos, clientes, fotos e modelos continuam seus. Você nos concede a licença necessária para guardar, sincronizar e enviar conforme suas instruções.',
      'Você é responsável pela exatidão de preços, escopo, impostos e condições das propostas e pelos contratos com seus clientes. A aprovação registrada no app é prova de aceite entre você e seu cliente; não somos parte desse contrato.',
      'Recebimentos por cartão/ACH caem na sua própria conta Stripe conectada. Nunca seguramos seu dinheiro.',
    ] },
    { h: 'Uso aceitável', items: [
      'Não use o CrushTheQuote para spam ou conteúdo ilícito, se passar por outra pessoa, sondar ou sobrecarregar nossa infraestrutura, ou acessar dados de outros clientes.',
      'Chaves de API são da sua empresa; guarde em segredo e revogue qualquer chave suspeita de exposição.',
    ] },
    { h: 'Disponibilidade e responsabilidade', items: [
      'Trabalhamos para manter o serviço no ar e seus dados sincronizados, mas não garantimos operação sem interrupções ou erros. Mantenha exportações dos dados críticos.',
      'No máximo permitido por lei, nossa responsabilidade é limitada ao valor pago nos 12 meses anteriores ao pedido, sem responsabilidade por lucros cessantes ou trabalhos perdidos.',
    ] },
    { h: 'Encerramento e mudanças', items: [
      'Você pode parar de usar e pedir a exclusão da conta quando quiser. Podemos suspender contas que violem estes termos ou coloquem o serviço ou outros clientes em risco.',
      'Podemos atualizar estes termos; mudanças relevantes são anunciadas nesta página e, quando exigido, por e-mail antes de valerem. Continuar usando significa aceitar os novos termos.',
    ] },
  ],
}

const privacyEs: LegalCopy = {
  title: 'Política de privacidad | CrushTheQuote',
  description: 'Cómo CrushTheQuote recopila, usa y protege datos de cuenta, presupuestos y clientes, qué procesadores usamos y qué derechos tienes.',
  h1: 'Política de privacidad',
  intro: `CrushTheQuote es un software de presupuestos y propuestas para pequeños contratistas, en crushthequote.com y app.crushthequote.com. Esta política explica qué datos tratamos y por qué. Dudas o solicitudes: ${CONTACT}.`,
  sections: [
    { h: 'Datos que recopilamos', items: [
      'Datos de cuenta: nombre, email, empresa, teléfono, idioma, moneda e impuestos que configuras.',
      'Datos de tu negocio: clientes, presupuestos, costos, márgenes, propuestas, fotos, facturas, equipo y mensajes del chat.',
      'Actividad de la propuesta: cuándo el cliente abre el enlace y aprueba (nombre escrito, opciones elegidas, hora).',
      'Datos técnicos: IP, navegador y dispositivo en registros del servidor, para seguridad y corrección de errores.',
    ] },
    { h: 'Cómo los usamos', items: [
      'Para operar el servicio: guardar y sincronizar presupuestos, enviar propuestas por email, mostrar aprobaciones y funciones de equipo.',
      'Para proteger cuentas, evitar abusos y corregir errores.',
      'Para contactarte sobre tu cuenta, facturación y cambios importantes. No vendemos tus datos ni enviamos marketing sin tu consentimiento.',
    ] },
    { h: 'Quién trata datos por nosotros', items: [
      'Supabase (base de datos, autenticación y archivos), Cloudflare (alojamiento y red) y Resend (email transaccional). Cada uno trata datos solo para prestarnos su servicio.',
      'Si conectas tu propia cuenta de Stripe para cobrar con tarjeta/ACH, los datos de pago los trata Stripe según su política; los números de tarjeta nunca pasan por CrushTheQuote.',
      'WhatsApp y SMS salen de tu teléfono; solo preparamos el texto.',
    ] },
    { h: 'Datos de tus clientes', items: [
      'Tú decides qué datos de clientes cargar y eres responsable de tener base legal para usarlos. Los tratamos solo siguiendo tus instrucciones para prestar el servicio.',
      'El enlace de la propuesta lleva un token secreto; quien tenga el enlace ve la propuesta, compártelo solo con el cliente correcto.',
    ] },
    { h: 'Cookies y almacenamiento local', items: [
      'Usamos almacenamiento local para mantener tu sesión, recordar el idioma y guardar el trabajo en tu dispositivo. No usamos rastreadores publicitarios en el sitio ni en la app.',
    ] },
    { h: 'Conservación y eliminación', items: [
      'Los datos se conservan mientras la cuenta esté activa. Al eliminar un miembro del equipo, su acceso se borra y sus presupuestos quedan en la empresa.',
      `Puedes exportar tus datos en la app y pedir en ${CONTACT} la eliminación de tu cuenta y datos asociados. Las copias se purgan en su rotación normal.`,
    ] },
    { h: 'Tus derechos', items: [
      'Según dónde vivas (por ejemplo el RGPD en Europa o la LGPD en Brasil), puedes acceder, corregir, exportar o borrar tus datos personales y oponerte a ciertos tratamientos.',
      `Para ejercer un derecho, escribe a ${CONTACT} desde el email de tu cuenta. Respondemos en el plazo exigido por la ley aplicable.`,
    ] },
    { h: 'Seguridad, menores y cambios', items: [
      'Los datos viajan por HTTPS, las contraseñas se protegen con hash en el proveedor de autenticación y el acceso a producción es restringido. Ningún sistema es perfecto; reporta sospechas al contacto anterior.',
      'CrushTheQuote es una herramienta de trabajo y no está dirigida a menores de 16 años.',
      'Si esta política cambia de forma relevante, actualizamos esta página y la fecha siguiente y avisamos por email a los titulares cuando sea obligatorio.',
    ] },
  ],
}

const termsEs: LegalCopy = {
  title: 'Términos del servicio | CrushTheQuote',
  description: 'Los términos para usar CrushTheQuote: cuenta, prueba de 15 días, planes y facturación, uso aceptable, tu contenido y límites de responsabilidad.',
  h1: 'Términos del servicio',
  intro: `Estos términos rigen el uso de CrushTheQuote (crushthequote.com y app.crushthequote.com), software de presupuestos y propuestas para pequeños contratistas. Al crear una cuenta los aceptas. Dudas: ${CONTACT}.`,
  sections: [
    { h: 'El servicio', items: [
      'CrushTheQuote te ayuda a poner precios, enviar propuestas, seguir aprobaciones y hacer seguimiento. No aporta leads ni asesoramiento legal, fiscal o contable, y no envía SMS ni WhatsApp automáticos.',
      'El producto está en beta: funciones, límites y precios pueden evolucionar. Los fundadores mantienen su precio beta mientras estén suscritos.',
    ] },
    { h: 'Cuenta y equipo', items: [
      'Eres responsable de tus credenciales y de todo lo hecho en tu cuenta, incluidos los miembros invitados y los permisos concedidos.',
      'Eliminar un miembro borra su acceso; los presupuestos que creó quedan en la empresa.',
    ] },
    { h: 'Prueba, planes y facturación', items: [
      'Todo plan empieza con 15 días gratis en el plan que elijas. La tarjeta se recoge en el checkout; el día 16 el plan Pro (US$14.99/mes) empieza automáticamente salvo cancelación o cambio de plan antes. Te avisamos antes del primer cargo.',
      'Planes: Starter US$9.99/mes (US$99/año), Pro US$14.99/mes (US$149/año), Business US$29.99/mes (US$299/año), en dólares estadounidenses, pueden aplicar impuestos. Subir de plan cobra la diferencia prorrateada; bajar aplica en el ciclo siguiente, sin crédito ni reembolso del período actual.',
      'Cancela cuando quieras para detener renovaciones futuras. Los importes ya pagados no se reembolsan salvo obligación legal.',
    ] },
    { h: 'Tu contenido y tus clientes', items: [
      'Tus presupuestos, clientes, fotos y plantillas siguen siendo tuyos. Nos concedes la licencia necesaria para guardarlos, sincronizarlos y enviarlos según tus instrucciones.',
      'Eres responsable de la exactitud de precios, alcance, impuestos y condiciones de tus propuestas y de tus contratos con tus clientes. La aprobación registrada en la app es prueba de aceptación entre tú y tu cliente; no somos parte de ese contrato.',
      'Los cobros con tarjeta/ACH llegan a tu propia cuenta de Stripe conectada. Nunca retenemos tu dinero.',
    ] },
    { h: 'Uso aceptable', items: [
      'No uses CrushTheQuote para spam o contenido ilícito, suplantar a otros, sondear o sobrecargar nuestra infraestructura, o acceder a datos de otros clientes.',
      'Las claves de API son de tu empresa; guárdalas en secreto y revoca cualquier clave sospechosa de exposición.',
    ] },
    { h: 'Disponibilidad y responsabilidad', items: [
      'Trabajamos para mantener el servicio disponible y tus datos sincronizados, pero no garantizamos operación sin interrupciones ni errores. Conserva exportaciones de tus datos críticos.',
      'En la máxima medida permitida por la ley, nuestra responsabilidad se limita a lo pagado en los 12 meses anteriores a la reclamación, sin responsabilidad por lucro cesante o trabajos perdidos.',
    ] },
    { h: 'Fin del servicio y cambios', items: [
      'Puedes dejar de usar CrushTheQuote y pedir la eliminación de tu cuenta cuando quieras. Podemos suspender cuentas que incumplan estos términos o pongan en riesgo el servicio u otros clientes.',
      'Podemos actualizar estos términos; los cambios relevantes se anuncian en esta página y, cuando sea obligatorio, por email antes de entrar en vigor. Seguir usando el servicio significa aceptarlos.',
    ] },
  ],
}

const privacyFr: LegalCopy = {
  title: 'Politique de confidentialité | CrushTheQuote',
  description: 'Comment CrushTheQuote collecte, utilise et protège les données de compte, de devis et de clients, nos sous-traitants et vos droits.',
  h1: 'Politique de confidentialité',
  intro: `CrushTheQuote est un logiciel de devis et de propositions pour les petits entrepreneurs, sur crushthequote.com et app.crushthequote.com. Cette politique explique quelles données nous traitons et pourquoi. Questions ou demandes : ${CONTACT}.`,
  sections: [
    { h: 'Données collectées', items: [
      'Données de compte : nom, courriel, entreprise, téléphone, langue, devise et taxes que vous configurez.',
      'Données de votre activité : clients, devis, coûts, marges, propositions, photos, factures, équipe et messages du chat.',
      'Activité de la proposition : quand le client ouvre le lien et approuve (nom saisi, options choisies, heure).',
      'Données techniques : adresse IP, navigateur et appareil dans les journaux du serveur, pour la sécurité et la correction d’erreurs.',
    ] },
    { h: 'Utilisation', items: [
      'Faire fonctionner le service : enregistrer et synchroniser vos devis, envoyer les propositions par courriel, afficher les approbations et les fonctions d’équipe.',
      'Protéger les comptes, prévenir les abus et corriger les erreurs.',
      'Vous contacter au sujet de votre compte, de la facturation et des changements importants. Nous ne vendons pas vos données et n’envoyons pas de marketing sans votre consentement.',
    ] },
    { h: 'Nos sous-traitants', items: [
      'Supabase (base de données, authentification et fichiers), Cloudflare (hébergement et réseau) et Resend (courriels transactionnels). Chacun ne traite les données que pour nous fournir son service.',
      'Si vous connectez votre propre compte Stripe pour encaisser par carte/ACH, les données de paiement sont traitées par Stripe selon sa politique ; les numéros de carte ne passent jamais par CrushTheQuote.',
      'WhatsApp et SMS partent de votre téléphone ; nous préparons seulement le texte.',
    ] },
    { h: 'Données de vos clients', items: [
      'Vous décidez quelles données clients saisir et êtes responsable de la base légale de leur utilisation. Nous ne les traitons que sur vos instructions pour fournir le service.',
      'Le lien de proposition contient un jeton secret ; toute personne ayant le lien peut voir la proposition, ne le partagez qu’avec le bon client.',
    ] },
    { h: 'Cookies et stockage local', items: [
      'Nous utilisons le stockage local pour garder votre session, retenir la langue et sauvegarder le travail sur votre appareil. Aucun traceur publicitaire sur le site ni dans l’application.',
    ] },
    { h: 'Conservation et suppression', items: [
      'Les données sont conservées tant que le compte est actif. Retirer un membre de l’équipe supprime son accès ; ses devis restent dans l’entreprise.',
      `Vous pouvez exporter vos données dans l’application et demander à ${CONTACT} la suppression du compte et des données associées. Les sauvegardes sont purgées selon leur rotation normale.`,
    ] },
    { h: 'Vos droits', items: [
      'Selon votre lieu de résidence (par exemple le RGPD en Europe ou la LGPD au Brésil), vous pouvez accéder à vos données personnelles, les corriger, les exporter ou les supprimer et vous opposer à certains traitements.',
      `Pour exercer un droit, écrivez à ${CONTACT} depuis le courriel du compte. Nous répondons dans le délai exigé par la loi applicable.`,
    ] },
    { h: 'Sécurité, mineurs et changements', items: [
      'Les données transitent en HTTPS, les mots de passe sont hachés par le fournisseur d’authentification et l’accès à la production est restreint. Aucun système n’est parfait ; signalez tout soupçon au contact ci-dessus.',
      'CrushTheQuote est un outil professionnel et ne s’adresse pas aux moins de 16 ans.',
      'Si cette politique change de manière importante, nous mettrons à jour cette page et la date ci-dessous et préviendrons les titulaires par courriel lorsque requis.',
    ] },
  ],
}

const termsFr: LegalCopy = {
  title: 'Conditions d’utilisation | CrushTheQuote',
  description: 'Les conditions d’utilisation de CrushTheQuote : compte, essai de 15 jours, forfaits et facturation, usage acceptable, votre contenu et limites de responsabilité.',
  h1: 'Conditions d’utilisation',
  intro: `Ces conditions régissent l’utilisation de CrushTheQuote (crushthequote.com et app.crushthequote.com), logiciel de devis et de propositions pour les petits entrepreneurs. En créant un compte, vous les acceptez. Questions : ${CONTACT}.`,
  sections: [
    { h: 'Le service', items: [
      'CrushTheQuote vous aide à chiffrer, envoyer des propositions, suivre les approbations et relancer. Il ne fournit ni leads ni conseils juridiques, fiscaux ou comptables, et n’envoie ni SMS ni WhatsApp automatiques.',
      'Le produit est en bêta : fonctions, limites et prix peuvent évoluer. Les fondateurs gardent leur prix bêta tant qu’ils sont abonnés.',
    ] },
    { h: 'Compte et équipe', items: [
      'Vous êtes responsable de vos identifiants et de tout ce qui est fait sous votre compte, y compris les membres invités et les permissions accordées.',
      'Retirer un membre supprime son accès ; les devis qu’il a créés restent dans l’entreprise.',
    ] },
    { h: 'Essai, forfaits et facturation', items: [
      'Chaque forfait commence par 15 jours gratuits sur le forfait choisi. La carte est collectée au paiement ; le jour 16, le forfait Pro (14,99 $ US/mois) commence automatiquement sauf annulation ou changement de forfait avant. Nous vous prévenons avant le premier débit.',
      'Forfaits : Starter 9,99 $ US/mois (99 $ US/an), Pro 14,99 $ US/mois (149 $ US/an), Business 29,99 $ US/mois (299 $ US/an), en dollars américains, taxes possibles en sus. Monter de forfait facture la différence au prorata ; descendre prend effet au cycle suivant, sans crédit ni remboursement de la période en cours.',
      'Annulez à tout moment pour arrêter les renouvellements futurs. Les montants déjà payés ne sont pas remboursés sauf obligation légale.',
    ] },
    { h: 'Votre contenu et vos clients', items: [
      'Vos devis, clients, photos et modèles restent à vous. Vous nous accordez la licence nécessaire pour les stocker, synchroniser et envoyer selon vos instructions.',
      'Vous êtes responsable de l’exactitude des prix, du périmètre, des taxes et des conditions de vos propositions, ainsi que de vos contrats avec vos clients. L’approbation enregistrée dans l’application vaut preuve d’acceptation entre vous et votre client ; nous ne sommes pas partie à ce contrat.',
      'Les encaissements par carte/ACH arrivent sur votre propre compte Stripe connecté. Nous ne détenons jamais votre argent.',
    ] },
    { h: 'Usage acceptable', items: [
      'N’utilisez pas CrushTheQuote pour du spam ou du contenu illicite, usurper une identité, sonder ou surcharger notre infrastructure, ou accéder aux données d’autres clients.',
      'Les clés API appartiennent à votre entreprise ; gardez-les secrètes et révoquez toute clé suspectée d’exposition.',
    ] },
    { h: 'Disponibilité et responsabilité', items: [
      'Nous travaillons à garder le service disponible et vos données synchronisées, sans garantir un fonctionnement sans interruption ni erreur. Conservez des exports de vos données critiques.',
      'Dans la mesure maximale permise par la loi, notre responsabilité est limitée aux montants payés au cours des 12 mois précédant la réclamation, sans responsabilité pour perte de profit ou de chantiers.',
    ] },
    { h: 'Fin du service et changements', items: [
      'Vous pouvez cesser d’utiliser CrushTheQuote et demander la suppression du compte à tout moment. Nous pouvons suspendre les comptes qui violent ces conditions ou mettent le service ou d’autres clients en danger.',
      'Nous pouvons mettre à jour ces conditions ; les changements importants sont annoncés sur cette page et, lorsque requis, par courriel avant leur entrée en vigueur. Continuer à utiliser le service vaut acceptation.',
    ] },
  ],
}

export const legalCopy: Record<SiteLocale, Record<LegalKind, LegalCopy>> = {
  'en-US': { privacy: privacyEn, terms: termsEn },
  'pt-BR': { privacy: privacyPt, terms: termsPt },
  'es-ES': { privacy: privacyEs, terms: termsEs },
  'fr-FR': { privacy: privacyFr, terms: termsFr },
}
