import type { SiteLocale } from './marketingContent.ts'
import type { GuideTopic } from '../lib/siteRouting.ts'

/**
 * Content guides for the searches small contractors actually make, in the
 * 4 site languages. Used by MarketingSite and by scripts/prerender-seo.mjs.
 * Original, practical copy — no invented statistics or prices.
 */

export interface GuideCopy {
  title: string; description: string; kicker: string; h1: string; intro: string
  sections: { h: string; p?: string; items?: string[] }[]
  faqTitle: string; faqs: { q: string; a: string }[]
  ctaTitle: string; ctaText: string
}

const en: Record<GuideTopic, GuideCopy> = {
  'estimate-template': {
    title: 'Free Estimate Template for Contractors: What to Include | CrushTheQuote',
    description: 'What a contractor estimate template must contain to win jobs: scope, line items, options, terms, validity and approval — plus the mistakes that lose quotes.',
    kicker: 'Estimating guide',
    h1: 'Estimate template: what to include so clients say yes',
    intro: 'A good estimate template does two jobs at once: it protects your margin and makes the decision easy for the client. Most lost quotes are not lost on price — they are lost because the document was vague, arrived late, or nobody followed up. Here is the structure that works for small contractors, section by section.',
    sections: [
      { h: 'The sections every estimate needs', items: [
        'Your business name, logo, license/insurance and contact — trust proof before the number.',
        'Client name, job address and date, plus an estimate number so both sides can reference it.',
        'Scope of work in plain language: what is included, and just as important, what is not.',
        'Line items grouped by stage (demo, rough-in, finish) instead of one scary total.',
        'Materials specified by brand/model or allowance, so “cheap vs quality” is a choice, not an argument later.',
        'Total price, tax treatment, deposit and payment schedule tied to milestones.',
        'Validity date, start window and how change orders are priced.',
        'A clear approval step: signature or typed-name approval on the same document.',
      ] },
      { h: 'Price it from costs, not from gut feel', p: 'A template is only as good as the numbers inside it. Build each line from materials + labor hours × your real labor rate, then add contingency for unknowns and your margin on top — margin and markup are not the same thing, and confusing them quietly eats profit. If you discount to win the job, know exactly what the discount does to your margin before you offer it.' },
      { h: 'Give options instead of one number', items: [
        'Good / Better / Best packages turn “yes or no” into “which one” — clients upgrade themselves.',
        'Optional add-ons (extra outlets, upgraded fixtures, extended warranty) raise the ticket without raising the base price.',
        'Photos of similar finished work make the options concrete instead of abstract.',
      ] },
      { h: 'The follow-up is part of the template', p: 'Sending is half the job. Plan touches at 1, 3, 7 and 14 days with a short, helpful message each time — a question answered, a start date held, a smaller-scope alternative. Track who opened the estimate: a client who viewed it twice is warm, and that is exactly when a call wins the job.' },
    ],
    faqTitle: 'Estimate template questions',
    faqs: [
      { q: 'What is the difference between an estimate and a quote?', a: 'An estimate is an informed approximation that can move with conditions; a quote is a firm price for a defined scope. Say which one you are sending, and define the scope tightly either way — most disputes come from undefined scope, not from the number.' },
      { q: 'Should I show my costs and margin?', a: 'No. Show line items, scope and value — what the client gets for each part of the price. Your material costs, labor rates and margin are your business, and a good template keeps them on your side of the document.' },
      { q: 'How long should an estimate stay valid?', a: 'Long enough to decide, short enough to protect you from material price changes — 14 to 30 days is common for small jobs. Put the date in writing and use it as a natural follow-up reason.' },
    ],
    ctaTitle: 'Turn this template into a proposal clients open',
    ctaText: 'CrushTheQuote builds the estimate with your margin showing, sends it as a link with photos and options, and reminds you who to follow up. Start with 15 free days on the plan you choose.',
  },
  'painting-estimate': {
    title: 'Painting Estimate Guide: How to Price Interior & Exterior Jobs | CrushTheQuote',
    description: 'How to write a painting estimate that wins: measure surfaces, price prep separately, specify paint and coats, offer options, and follow up on time.',
    kicker: 'Estimating guide',
    h1: 'Painting estimate: how to price the job and win it',
    intro: 'Painting looks simple to clients, which is exactly why painting estimates get compared line by line. The painter who wins is rarely the cheapest — it is the one whose estimate explains prep, paint quality and coats so clearly that the cheaper quote looks risky. Here is how to build that estimate.',
    sections: [
      { h: 'Measure and describe every surface', items: [
        'Room by room: walls, ceilings, trim, doors and cabinets as separate lines — clients understand what they are paying for.',
        'Note the condition: cracks, stains, peeling, drywall repair. Prep is where painting jobs are won and lost.',
        'State the number of coats and whether primer is included, especially over dark colors or new drywall.',
        'Name the paint line (or give an allowance) — “premium paint” means nothing without a product name.',
      ] },
      { h: 'Price prep as its own line', p: 'Masking, patching, sanding, caulking and priming can be half the labor on an older home. When prep is buried in one total, a competitor who skips it looks cheaper. When prep is a visible line with a short explanation, skipping it looks like cutting corners — because it is.' },
      { h: 'Build the price from production rates', items: [
        'Estimate hours per room/surface from your own past jobs, multiply by your real labor rate (wages + burden + overhead).',
        'Add materials from measured area and coverage, plus sundries: tape, plastic, rollers, caulk.',
        'Add contingency for surprises behind furniture and inside closets, then margin on top.',
        'Exterior: add access (ladders, scaffold, lift), weather window and surface repair before paint.',
      ] },
      { h: 'Options that raise the ticket', items: [
        'Ceilings and trim as add-ons when the base quote is walls only.',
        'A higher paint tier with better washability for kitchens, baths and hallways.',
        'Cabinet refinishing, accent walls or color consultation as priced options, not free favors.',
      ] },
    ],
    faqTitle: 'Painting estimate questions',
    faqs: [
      { q: 'Should a painting estimate be per square foot or per room?', a: 'Price internally however you like, but present it per room or per surface. Clients think in rooms, and room-by-room lines let them add or remove scope without renegotiating the whole job.' },
      { q: 'Do I include paint in the estimate or let the client buy it?', a: 'Including paint is usually better: you control quality and coverage, and material margin is part of your profit. If the client supplies paint, say in writing that extra coats caused by low-quality paint are billed as a change.' },
      { q: 'How do I compete with a much cheaper painting quote?', a: 'Make the invisible visible: prep steps, coats, paint product, warranty and cleanup, each as a line. Then follow up while the other painter goes quiet — many painting jobs are won by the second call, not the first price.' },
    ],
    ctaTitle: 'Send painting estimates clients actually open',
    ctaText: 'Price prep, paint and labor with your margin showing, add photos and options, and get reminded who to call back. Start with 15 free days on the plan you choose.',
  },
  'bathroom-remodel-quote': {
    title: 'Bathroom Remodel Quote Guide: Scope, Allowances & Pricing | CrushTheQuote',
    description: 'How to quote a bathroom remodel without losing margin: define scope, use allowances for fixtures, price unknowns, stage payments and offer upgrades.',
    kicker: 'Estimating guide',
    h1: 'Bathroom remodel quote: scope it tight, price it safe',
    intro: 'Bathrooms are small rooms with big unknowns: rot behind tile, old plumbing, electrical that is not to code. A bathroom remodel quote has to protect you from what is inside the walls while still looking simple to the homeowner. The structure below does both.',
    sections: [
      { h: 'Define the scope stage by stage', items: [
        'Demo and disposal: what comes out, dumpster included or not, protection of floors and hallway.',
        'Rough work: plumbing moves vs same-location, electrical (GFCI, fan, lighting), framing and subfloor repair.',
        'Waterproofing system by name — this is the line that separates a remodel from a future leak.',
        'Tile scope: floor, shower walls, niches, pattern complexity; who supplies tile and grout.',
        'Fixtures and finish: vanity, top, toilet, tub/shower trim, mirror, accessories, paint.',
      ] },
      { h: 'Use allowances where the client chooses', p: 'Fixtures, tile and vanities vary wildly in price. Instead of guessing, quote an allowance (“$X included for vanity and top”) and state that differences are settled by change order before ordering. Allowances keep your quote honest, comparable and protected when the client falls in love with the expensive option.' },
      { h: 'Price the unknowns before they price you', items: [
        'State what happens if rot, mold or bad plumbing is found: photo, price, written approval before proceeding.',
        'Carry contingency in your internal numbers, not as a visible “just in case” line the client negotiates away.',
        'Permits and inspections: who pulls them, who pays, and how schedule depends on them.',
      ] },
      { h: 'Payments and options', items: [
        'Deposit to schedule, progress payment at rough-in/inspection, balance at completion — tied to stages, not dates.',
        'Upgrades as options: heated floor, frameless glass, better fan, tile pattern. Clients pick; your ticket grows.',
        'A start window and realistic duration, with what can delay it (inspections, special-order items).',
      ] },
    ],
    faqTitle: 'Bathroom remodel quote questions',
    faqs: [
      { q: 'How detailed should a bathroom quote be?', a: 'Detailed enough that the client can compare scope, not just totals: stages, waterproofing, allowances and exclusions in writing. Vague one-line quotes win on price and lose money on every surprise.' },
      { q: 'What deposit is reasonable for a bathroom remodel?', a: 'Enough to schedule the job and order long-lead items, with the rest staged by progress. Check local rules — some states cap residential deposits. Whatever you choose, tie each payment to a visible milestone.' },
      { q: 'How do I handle hidden damage found during demo?', a: 'Agree the process in the quote before demo starts: stop, photograph, price the repair, get written approval, then continue. Clients accept this when it is explained upfront; they fight it when it appears as a surprise bill.' },
    ],
    ctaTitle: 'Quote bathrooms with margin and allowances under control',
    ctaText: 'Build the quote stage by stage, add upgrade options and photos, and track approval and follow-up in one place. Start with 15 free days on the plan you choose.',
  },
  'kitchen-remodel-estimate': {
    title: 'Kitchen Remodel Estimate Guide: Cabinets, Counters & Scope | CrushTheQuote',
    description: 'How to estimate a kitchen remodel: cabinet tiers, countertop allowances, electrical and plumbing scope, options and a payment schedule that protects you.',
    kicker: 'Estimating guide',
    h1: 'Kitchen remodel estimate: the biggest ticket, quoted right',
    intro: 'The kitchen is usually the largest check a homeowner writes you, and the estimate with the most moving parts: cabinets, counters, appliances, electrical, plumbing, flooring and paint. A clear, staged estimate is what makes a five-figure number feel safe to approve.',
    sections: [
      { h: 'Break the kitchen into decisions', items: [
        'Layout: same footprint or walls moved? Every moved wall adds structural, electrical and flooring scope.',
        'Cabinets: stock, semi-custom or custom — quote the tier by name with door style and finish.',
        'Countertops: material and an allowance per square foot, including sink cutout and edge profile.',
        'Appliances: who supplies, who installs, gas vs electric, venting route for the range hood.',
        'Electrical and lighting: circuits, GFCI, under-cabinet lights, recessed cans, panel capacity.',
        'Flooring, backsplash, paint and trim as their own lines with materials named.',
      ] },
      { h: 'Allowances keep big numbers honest', p: 'Cabinets, counters, tile and fixtures are where kitchen budgets explode. Quote realistic allowances, show what they cover, and settle differences by change order before ordering. An estimate that pretends a custom kitchen costs stock-cabinet money wins the signature and loses the profit.' },
      { h: 'Sequence and schedule in the estimate', items: [
        'Demo, rough plumbing/electrical, inspections, cabinets, countertop template, counters, backsplash, finish.',
        'Lead times stated plainly: cabinets and counters decide the calendar, not labor.',
        'Temporary kitchen expectations and dust protection — small lines that prevent big complaints.',
      ] },
      { h: 'Options and payment stages', items: [
        'Upgrades as options: soft-close everything, pull-outs, better stone, pot filler, appliance package.',
        'Deposit to order cabinets, progress at rough-in and cabinet install, balance at completion.',
        'Validity date tied to cabinet/counter pricing — material quotes expire, and your estimate should say so.',
      ] },
    ],
    faqTitle: 'Kitchen remodel estimate questions',
    faqs: [
      { q: 'Should cabinets and counters be in my estimate or bought by the client?', a: 'Either works if it is explicit. Supplying them gives you margin and schedule control; client-supplied saves them markup but risks wrong sizes and delays that land on your calendar. Put who-supplies-what in writing, item by item.' },
      { q: 'How do I estimate when the client has not chosen finishes?', a: 'Quote allowances based on the tier they described, with examples of what the allowance buys. It keeps the estimate moving and turns finish selections into a priced decision instead of a budget surprise.' },
      { q: 'Why do kitchen estimates take so long to close?', a: 'It is a big, emotional purchase with many decisions. Stay in touch with useful touches — a layout idea, a cabinet lead-time update, a smaller-scope phase-one option — instead of one “just checking in” message. Structured follow-up closes kitchens.' },
    ],
    ctaTitle: 'Present kitchen estimates worth approving',
    ctaText: 'Stage the scope, price allowances and upgrades as options, and follow up on schedule until it signs. Start with 15 free days on the plan you choose.',
  },
}

const pt: Record<GuideTopic, GuideCopy> = {
  'estimate-template': {
    title: 'Modelo de Orçamento para Prestadores: o que incluir | CrushTheQuote',
    description: 'O que um modelo de orçamento precisa ter para fechar trabalhos: escopo, itens, opções, condições, validade e aprovação — e os erros que perdem propostas.',
    kicker: 'Guia de orçamento',
    h1: 'Modelo de orçamento: o que incluir para o cliente dizer sim',
    intro: 'Um bom modelo de orçamento faz dois trabalhos ao mesmo tempo: protege sua margem e facilita a decisão do cliente. A maioria dos orçamentos perdidos não perde no preço — perde porque o documento era vago, chegou tarde ou ninguém fez follow-up. Veja a estrutura que funciona para pequenos prestadores, seção por seção.',
    sections: [
      { h: 'As seções que todo orçamento precisa ter', items: [
        'Nome da empresa, logo, licença/seguro e contato — prova de confiança antes do número.',
        'Nome do cliente, endereço da obra e data, com número do orçamento para os dois lados referenciarem.',
        'Escopo em linguagem simples: o que está incluído e, tão importante quanto, o que não está.',
        'Itens agrupados por etapa (demolição, instalações, acabamento) em vez de um total único que assusta.',
        'Materiais com marca/modelo ou verba prevista, para “barato ou qualidade” ser escolha, não discussão depois.',
        'Preço total, impostos, entrada e parcelas ligadas a etapas da obra.',
        'Validade, janela de início e como serviços extras são precificados.',
        'Aprovação clara: assinatura ou aceite com nome no próprio documento.',
      ] },
      { h: 'Precifique pelos custos, não pelo achismo', p: 'O modelo só é tão bom quanto os números dentro dele. Monte cada item com materiais + horas de mão de obra × seu custo real por hora, some contingência para imprevistos e sua margem por cima — margem e markup não são a mesma coisa, e confundir os dois come o lucro em silêncio. Se der desconto para fechar, saiba exatamente o que ele faz com sua margem antes de oferecer.' },
      { h: 'Ofereça opções em vez de um número só', items: [
        'Pacotes Bom / Melhor / Premium transformam “sim ou não” em “qual deles” — o cliente faz o upgrade sozinho.',
        'Opcionais (pontos extras, metais melhores, garantia estendida) aumentam o ticket sem aumentar o preço base.',
        'Fotos de trabalhos parecidos já prontos tornam as opções concretas, não abstratas.',
      ] },
      { h: 'O follow-up faz parte do modelo', p: 'Enviar é metade do trabalho. Planeje contatos em 1, 3, 7 e 14 dias com uma mensagem curta e útil de cada vez — uma dúvida respondida, uma data segurada, uma alternativa de escopo menor. Acompanhe quem abriu o orçamento: cliente que viu duas vezes está quente, e é aí que uma ligação fecha o trabalho.' },
    ],
    faqTitle: 'Perguntas sobre modelo de orçamento',
    faqs: [
      { q: 'Qual a diferença entre orçamento e proposta fechada?', a: 'Orçamento é uma estimativa informada que pode mudar com as condições; proposta fechada é preço firme para um escopo definido. Diga qual dos dois você está enviando e defina bem o escopo — a maioria das disputas nasce de escopo indefinido, não do número.' },
      { q: 'Devo mostrar meus custos e minha margem?', a: 'Não. Mostre itens, escopo e valor — o que o cliente recebe por cada parte do preço. Seus custos de material, mão de obra e margem são do seu negócio, e um bom modelo os mantém do seu lado do documento.' },
      { q: 'Por quanto tempo o orçamento deve valer?', a: 'Tempo suficiente para decidir e curto o bastante para se proteger de reajuste de material — 14 a 30 dias é comum em trabalhos pequenos. Coloque a data por escrito e use como motivo natural de follow-up.' },
    ],
    ctaTitle: 'Transforme este modelo numa proposta que o cliente abre',
    ctaText: 'O CrushTheQuote monta o orçamento com sua margem visível, envia como link com fotos e opções e lembra quem contatar. Comece com 15 dias grátis no plano que você escolher.',
  },
  'painting-estimate': {
    title: 'Orçamento de Pintura: como precificar e fechar | CrushTheQuote',
    description: 'Como fazer um orçamento de pintura que fecha: medir superfícies, precificar a preparação separada, especificar tinta e demãos, oferecer opções e fazer follow-up.',
    kicker: 'Guia de orçamento',
    h1: 'Orçamento de pintura: como precificar e ganhar o trabalho',
    intro: 'Pintura parece simples para o cliente, e é exatamente por isso que orçamentos de pintura são comparados linha a linha. Quem fecha raramente é o mais barato — é quem explica preparação, qualidade da tinta e demãos tão bem que o orçamento barato parece arriscado. Veja como montar esse orçamento.',
    sections: [
      { h: 'Meça e descreva cada superfície', items: [
        'Cômodo por cômodo: paredes, tetos, rodapés, portas e armários em linhas separadas — o cliente entende pelo que paga.',
        'Anote o estado: trincas, manchas, descascado, reparo de drywall. A preparação é onde o trabalho de pintura se ganha ou se perde.',
        'Diga o número de demãos e se o fundo está incluído, principalmente sobre cores escuras ou drywall novo.',
        'Nomeie a linha da tinta (ou dê uma verba) — “tinta premium” não significa nada sem nome do produto.',
      ] },
      { h: 'Precifique a preparação como linha própria', p: 'Isolamento, massa, lixamento, calafetação e fundo podem ser metade da mão de obra numa casa antiga. Quando a preparação está escondida num total único, o concorrente que pula essa etapa parece mais barato. Quando é uma linha visível com explicação curta, pular parece cortar caminho — porque é.' },
      { h: 'Monte o preço pela sua produtividade', items: [
        'Estime horas por cômodo/superfície dos seus trabalhos anteriores e multiplique pelo seu custo real de mão de obra (salário + encargos + despesas).',
        'Some materiais pela área medida e rendimento, mais consumíveis: fita, plástico, rolos, massa.',
        'Adicione contingência para surpresas atrás de móveis e dentro de armários, e a margem por cima.',
        'Exterior: some acesso (escadas, andaime, plataforma), janela de tempo seco e reparo da superfície antes da tinta.',
      ] },
      { h: 'Opções que aumentam o ticket', items: [
        'Tetos e rodapés como opcionais quando a base é só paredes.',
        'Uma tinta superior, mais lavável, para cozinha, banheiros e corredores.',
        'Reforma de armários, parede de destaque ou consultoria de cor como opções precificadas, não favores grátis.',
      ] },
    ],
    faqTitle: 'Perguntas sobre orçamento de pintura',
    faqs: [
      { q: 'Orçamento de pintura deve ser por metro quadrado ou por cômodo?', a: 'Precifique internamente como quiser, mas apresente por cômodo ou superfície. O cliente pensa em cômodos, e linhas por cômodo permitem incluir ou tirar escopo sem renegociar tudo.' },
      { q: 'Incluo a tinta ou o cliente compra?', a: 'Incluir costuma ser melhor: você controla qualidade e rendimento, e a margem do material faz parte do lucro. Se o cliente fornecer a tinta, deixe por escrito que demãos extras por tinta de baixa qualidade são cobradas como extra.' },
      { q: 'Como competir com um orçamento de pintura muito mais barato?', a: 'Torne o invisível visível: preparação, demãos, produto, garantia e limpeza, cada um numa linha. Depois faça follow-up enquanto o outro pintor some — muito trabalho de pintura se fecha na segunda ligação, não no primeiro preço.' },
    ],
    ctaTitle: 'Envie orçamentos de pintura que o cliente abre',
    ctaText: 'Precifique preparação, tinta e mão de obra com a margem visível, adicione fotos e opções e receba lembrete de quem ligar. Comece com 15 dias grátis no plano que você escolher.',
  },
  'bathroom-remodel-quote': {
    title: 'Orçamento de Reforma de Banheiro: escopo e preços | CrushTheQuote',
    description: 'Como orçar reforma de banheiro sem perder margem: definir escopo, usar verbas para metais e louças, precificar imprevistos e parcelar por etapas.',
    kicker: 'Guia de orçamento',
    h1: 'Orçamento de reforma de banheiro: escopo fechado, preço seguro',
    intro: 'Banheiro é cômodo pequeno com imprevistos grandes: podridão atrás do azulejo, encanamento velho, elétrica fora da norma. O orçamento precisa proteger você do que está dentro da parede e ainda parecer simples para o cliente. A estrutura abaixo faz os dois.',
    sections: [
      { h: 'Defina o escopo etapa por etapa', items: [
        'Demolição e descarte: o que sai, caçamba incluída ou não, proteção de pisos e corredor.',
        'Instalações: mudar pontos ou manter, elétrica (DR, exaustor, iluminação), estrutura e reparo do contrapiso.',
        'Sistema de impermeabilização pelo nome — é a linha que separa reforma de vazamento futuro.',
        'Revestimento: piso, paredes do box, nichos, complexidade do desenho; quem fornece azulejo e rejunte.',
        'Louças e acabamento: gabinete, bancada, vaso, metais do box, espelho, acessórios, pintura.',
      ] },
      { h: 'Use verbas onde o cliente escolhe', p: 'Metais, azulejos e gabinetes variam muito de preço. Em vez de chutar, orce uma verba (“US$ X incluídos para gabinete e bancada”) e diga que diferenças são acertadas por aditivo antes do pedido. Verbas mantêm o orçamento honesto, comparável e protegido quando o cliente se apaixona pela opção cara.' },
      { h: 'Precifique os imprevistos antes que eles precifiquem você', items: [
        'Diga o que acontece se aparecer podridão, mofo ou encanamento ruim: foto, preço, aprovação por escrito antes de seguir.',
        'Carregue a contingência nos seus números internos, não como linha visível “por precaução” que o cliente negocia para fora.',
        'Licenças e vistorias: quem tira, quem paga e como o prazo depende delas.',
      ] },
      { h: 'Pagamentos e opções', items: [
        'Entrada para agendar, parcela nas instalações/vistoria e saldo na entrega — ligado a etapas, não a datas.',
        'Upgrades como opções: piso aquecido, box de vidro sem moldura, exaustor melhor, desenho de azulejo. O cliente escolhe; seu ticket cresce.',
        'Janela de início e prazo realista, com o que pode atrasar (vistorias, itens sob encomenda).',
      ] },
    ],
    faqTitle: 'Perguntas sobre reforma de banheiro',
    faqs: [
      { q: 'Quão detalhado deve ser o orçamento do banheiro?', a: 'O bastante para o cliente comparar escopo, não só totais: etapas, impermeabilização, verbas e exclusões por escrito. Orçamento vago de uma linha ganha no preço e perde dinheiro em cada surpresa.' },
      { q: 'Qual entrada é razoável numa reforma de banheiro?', a: 'O suficiente para agendar e pedir itens de prazo longo, com o restante por etapas. Confira as regras locais — alguns lugares limitam a entrada residencial. Ligue cada pagamento a uma etapa visível.' },
      { q: 'Como lidar com dano escondido achado na demolição?', a: 'Combine o processo no orçamento antes de demolir: parar, fotografar, precificar o reparo, aprovar por escrito e seguir. O cliente aceita quando é explicado antes; briga quando aparece como conta surpresa.' },
    ],
    ctaTitle: 'Orce banheiros com margem e verbas sob controle',
    ctaText: 'Monte o orçamento etapa por etapa, adicione opções de upgrade e fotos e acompanhe aprovação e follow-up num lugar só. Comece com 15 dias grátis no plano que você escolher.',
  },
  'kitchen-remodel-estimate': {
    title: 'Orçamento de Reforma de Cozinha: armários e escopo | CrushTheQuote',
    description: 'Como orçar reforma de cozinha: níveis de armários, verba de bancada, escopo de elétrica e hidráulica, opções e parcelas que protegem você.',
    kicker: 'Guia de orçamento',
    h1: 'Orçamento de reforma de cozinha: o maior ticket, orçado certo',
    intro: 'A cozinha costuma ser o maior cheque que o cliente assina para você e o orçamento com mais peças móveis: armários, bancada, eletros, elétrica, hidráulica, piso e pintura. Um orçamento claro, por etapas, é o que faz um número alto parecer seguro de aprovar.',
    sections: [
      { h: 'Divida a cozinha em decisões', items: [
        'Layout: mesmo desenho ou paredes movidas? Cada parede movida soma estrutura, elétrica e piso.',
        'Armários: prontos, sob medida parcial ou totalmente sob medida — orce o nível pelo nome, com modelo e acabamento.',
        'Bancada: material e verba por área, incluindo recorte da cuba e acabamento da borda.',
        'Eletros: quem fornece, quem instala, gás ou elétrico, caminho da exaustão do fogão.',
        'Elétrica e iluminação: circuitos, DR, luz sob armário, spots, capacidade do quadro.',
        'Piso, revestimento da parede, pintura e acabamentos em linhas próprias com materiais nomeados.',
      ] },
      { h: 'Verbas mantêm números grandes honestos', p: 'Armários, bancada, azulejo e metais é onde o orçamento de cozinha explode. Orce verbas realistas, mostre o que elas cobrem e acerte diferenças por aditivo antes do pedido. Orçamento que finge que cozinha sob medida custa preço de armário pronto ganha a assinatura e perde o lucro.' },
      { h: 'Sequência e prazo no orçamento', items: [
        'Demolição, hidráulica/elétrica, vistorias, armários, medição da bancada, bancada, revestimento, acabamento.',
        'Prazos de entrega ditos com clareza: armários e bancada decidem o calendário, não a mão de obra.',
        'Expectativa de cozinha temporária e proteção contra poeira — linhas pequenas que evitam reclamações grandes.',
      ] },
      { h: 'Opções e parcelas', items: [
        'Upgrades como opções: fechamento suave em tudo, gavetões organizadores, pedra melhor, torneira sobre o fogão, pacote de eletros.',
        'Entrada para pedir armários, parcelas nas instalações e na montagem, saldo na entrega.',
        'Validade ligada ao preço de armários/bancada — orçamento de material vence, e o seu deve dizer isso.',
      ] },
    ],
    faqTitle: 'Perguntas sobre reforma de cozinha',
    faqs: [
      { q: 'Armários e bancada entram no meu orçamento ou o cliente compra?', a: 'Os dois funcionam se estiver explícito. Fornecer dá margem e controle de prazo; cliente fornecer economiza a margem dele, mas arrisca medida errada e atraso no seu calendário. Deixe por escrito quem fornece o quê, item a item.' },
      { q: 'Como orçar se o cliente ainda não escolheu os acabamentos?', a: 'Orce verbas pelo nível que ele descreveu, com exemplos do que a verba compra. Isso mantém o orçamento andando e transforma a escolha de acabamento numa decisão precificada, não numa surpresa.' },
      { q: 'Por que orçamento de cozinha demora para fechar?', a: 'É compra grande e emocional, com muitas decisões. Mantenha contato útil — uma ideia de layout, prazo dos armários, uma fase um de escopo menor — em vez de um “só passando para saber”. Follow-up estruturado fecha cozinhas.' },
    ],
    ctaTitle: 'Apresente orçamentos de cozinha que merecem aprovação',
    ctaText: 'Divida o escopo em etapas, precifique verbas e upgrades como opções e faça follow-up no ritmo até assinar. Comece com 15 dias grátis no plano que você escolher.',
  },
}


const es: Record<GuideTopic, GuideCopy> = {
  'estimate-template': {
    title: 'Plantilla de Presupuesto para Contratistas: qué incluir | CrushTheQuote',
    description: 'Qué debe contener una plantilla de presupuesto para ganar trabajos: alcance, partidas, opciones, condiciones, validez y aprobación, y los errores que pierden propuestas.',
    kicker: 'Guía de presupuestos',
    h1: 'Plantilla de presupuesto: qué incluir para que el cliente diga sí',
    intro: 'Una buena plantilla de presupuesto hace dos trabajos a la vez: protege tu margen y facilita la decisión del cliente. La mayoría de los presupuestos perdidos no pierden por precio: pierden porque el documento era vago, llegó tarde o nadie hizo seguimiento. Esta es la estructura que funciona para pequeños contratistas, sección por sección.',
    sections: [
      { h: 'Las secciones que todo presupuesto necesita', items: [
        'Nombre de tu empresa, logo, licencia/seguro y contacto: prueba de confianza antes del número.',
        'Nombre del cliente, dirección de la obra y fecha, con número de presupuesto para que ambos lo referencien.',
        'Alcance en lenguaje simple: qué está incluido y, igual de importante, qué no está.',
        'Partidas agrupadas por etapa (demolición, instalaciones, acabado) en vez de un total único que asusta.',
        'Materiales con marca/modelo o partida prevista, para que “barato o calidad” sea una elección y no una discusión después.',
        'Precio total, impuestos, anticipo y pagos ligados a etapas de la obra.',
        'Fecha de validez, ventana de inicio y cómo se cobran los trabajos extra.',
        'Aprobación clara: firma o aceptación con nombre en el mismo documento.',
      ] },
      { h: 'Pon precio desde los costos, no desde la intuición', p: 'La plantilla vale lo que valen los números dentro. Arma cada partida con materiales + horas de mano de obra × tu costo real por hora, suma contingencia para imprevistos y tu margen encima: margen y markup no son lo mismo, y confundirlos come la ganancia en silencio. Si descuentas para cerrar, sabe exactamente qué hace el descuento con tu margen antes de ofrecerlo.' },
      { h: 'Da opciones en vez de un solo número', items: [
        'Paquetes Bueno / Mejor / Premium convierten el “sí o no” en “cuál de ellos”: el cliente se sube de nivel solo.',
        'Extras opcionales (puntos adicionales, grifería mejor, garantía extendida) suben el ticket sin subir el precio base.',
        'Fotos de trabajos similares terminados hacen las opciones concretas, no abstractas.',
      ] },
      { h: 'El seguimiento es parte de la plantilla', p: 'Enviar es la mitad del trabajo. Planifica contactos a los 1, 3, 7 y 14 días con un mensaje corto y útil cada vez: una duda resuelta, una fecha reservada, una alternativa de alcance menor. Controla quién abrió el presupuesto: un cliente que lo vio dos veces está caliente, y ahí una llamada gana el trabajo.' },
    ],
    faqTitle: 'Preguntas sobre la plantilla de presupuesto',
    faqs: [
      { q: '¿Cuál es la diferencia entre presupuesto y precio cerrado?', a: 'El presupuesto es una estimación informada que puede moverse con las condiciones; el precio cerrado es firme para un alcance definido. Di cuál de los dos envías y define bien el alcance: la mayoría de las disputas nace del alcance indefinido, no del número.' },
      { q: '¿Debo mostrar mis costos y mi margen?', a: 'No. Muestra partidas, alcance y valor: lo que el cliente recibe por cada parte del precio. Tus costos de material, mano de obra y margen son de tu negocio, y una buena plantilla los mantiene de tu lado del documento.' },
      { q: '¿Cuánto tiempo debe valer un presupuesto?', a: 'Lo suficiente para decidir y lo bastante corto para protegerte de subidas de material: 14 a 30 días es común en trabajos pequeños. Pon la fecha por escrito y úsala como motivo natural de seguimiento.' },
    ],
    ctaTitle: 'Convierte esta plantilla en una propuesta que el cliente abre',
    ctaText: 'CrushTheQuote arma el presupuesto con tu margen visible, lo envía como enlace con fotos y opciones y te recuerda a quién seguir. Empieza con 15 días gratis en el plan que elijas.',
  },
  'painting-estimate': {
    title: 'Presupuesto de Pintura: cómo poner precio y cerrar | CrushTheQuote',
    description: 'Cómo hacer un presupuesto de pintura que cierra: medir superficies, cobrar la preparación aparte, especificar pintura y manos, dar opciones y hacer seguimiento.',
    kicker: 'Guía de presupuestos',
    h1: 'Presupuesto de pintura: cómo poner precio y ganar el trabajo',
    intro: 'La pintura parece simple para el cliente, y por eso los presupuestos de pintura se comparan línea por línea. Quien cierra rara vez es el más barato: es quien explica preparación, calidad de pintura y manos tan bien que el presupuesto barato parece riesgoso. Así se arma ese presupuesto.',
    sections: [
      { h: 'Mide y describe cada superficie', items: [
        'Habitación por habitación: paredes, techos, zócalos, puertas y armarios en líneas separadas: el cliente entiende por qué paga.',
        'Anota el estado: grietas, manchas, descascarado, reparación de yeso. La preparación es donde el trabajo de pintura se gana o se pierde.',
        'Di el número de manos y si la imprimación está incluida, sobre todo sobre colores oscuros o yeso nuevo.',
        'Nombra la línea de pintura (o da una partida prevista): “pintura premium” no significa nada sin nombre de producto.',
      ] },
      { h: 'Cobra la preparación como línea propia', p: 'Encintar, emplastecer, lijar, sellar e imprimar puede ser la mitad de la mano de obra en una casa vieja. Cuando la preparación va escondida en un total único, el competidor que se la salta parece más barato. Cuando es una línea visible con explicación corta, saltársela parece recortar esquinas, porque lo es.' },
      { h: 'Arma el precio con tu productividad', items: [
        'Estima horas por habitación/superficie de tus trabajos anteriores y multiplica por tu costo real de mano de obra (salario + cargas + gastos).',
        'Suma materiales por superficie medida y rendimiento, más consumibles: cinta, plástico, rodillos, masilla.',
        'Añade contingencia para sorpresas tras muebles y dentro de armarios, y el margen encima.',
        'Exterior: suma acceso (escaleras, andamio, plataforma), ventana de buen tiempo y reparación de la superficie antes de pintar.',
      ] },
      { h: 'Opciones que suben el ticket', items: [
        'Techos y zócalos como opcionales cuando la base es solo paredes.',
        'Una pintura superior, más lavable, para cocina, baños y pasillos.',
        'Renovar armarios, pared de acento o consulta de color como opciones con precio, no favores gratis.',
      ] },
    ],
    faqTitle: 'Preguntas sobre presupuesto de pintura',
    faqs: [
      { q: '¿El presupuesto de pintura debe ser por metro cuadrado o por habitación?', a: 'Calcula internamente como quieras, pero presenta por habitación o superficie. El cliente piensa en habitaciones, y las líneas por habitación permiten añadir o quitar alcance sin renegociar todo.' },
      { q: '¿Incluyo la pintura o la compra el cliente?', a: 'Incluirla suele ser mejor: controlas calidad y rendimiento, y el margen del material es parte de tu ganancia. Si el cliente la aporta, deja por escrito que las manos extra por pintura de baja calidad se cobran como extra.' },
      { q: '¿Cómo competir con un presupuesto de pintura mucho más barato?', a: 'Haz visible lo invisible: preparación, manos, producto, garantía y limpieza, cada uno en una línea. Después haz seguimiento mientras el otro pintor desaparece: muchos trabajos de pintura se cierran en la segunda llamada, no en el primer precio.' },
    ],
    ctaTitle: 'Envía presupuestos de pintura que el cliente abre',
    ctaText: 'Pon precio a preparación, pintura y mano de obra con el margen visible, añade fotos y opciones y recibe recordatorio de a quién llamar. Empieza con 15 días gratis en el plan que elijas.',
  },
  'bathroom-remodel-quote': {
    title: 'Presupuesto de Reforma de Baño: alcance y precios | CrushTheQuote',
    description: 'Cómo presupuestar una reforma de baño sin perder margen: definir alcance, usar partidas para grifería y sanitarios, prever imprevistos y cobrar por etapas.',
    kicker: 'Guía de presupuestos',
    h1: 'Presupuesto de reforma de baño: alcance cerrado, precio seguro',
    intro: 'El baño es una habitación pequeña con imprevistos grandes: podredumbre tras el azulejo, fontanería vieja, electricidad fuera de norma. El presupuesto debe protegerte de lo que hay dentro de la pared y aun así parecer simple para el cliente. La estructura siguiente hace ambas cosas.',
    sections: [
      { h: 'Define el alcance etapa por etapa', items: [
        'Demolición y retiro: qué sale, contenedor incluido o no, protección de suelos y pasillo.',
        'Instalaciones: mover puntos o mantenerlos, electricidad (diferencial, extractor, iluminación), estructura y reparación del suelo base.',
        'Sistema de impermeabilización por nombre: es la línea que separa una reforma de una futura fuga.',
        'Alicatado: suelo, paredes de ducha, nichos, complejidad del diseño; quién aporta azulejo y lechada.',
        'Sanitarios y acabado: mueble, encimera, inodoro, grifería de ducha, espejo, accesorios, pintura.',
      ] },
      { h: 'Usa partidas previstas donde elige el cliente', p: 'Grifería, azulejos y muebles varían mucho de precio. En vez de adivinar, presupuesta una partida (“US$ X incluidos para mueble y encimera”) y di que las diferencias se ajustan por orden de cambio antes de pedir. Las partidas mantienen el presupuesto honesto, comparable y protegido cuando el cliente se enamora de la opción cara.' },
      { h: 'Pon precio a los imprevistos antes de que te lo pongan a ti', items: [
        'Di qué pasa si aparece podredumbre, moho o fontanería mala: foto, precio, aprobación por escrito antes de seguir.',
        'Lleva la contingencia en tus números internos, no como línea visible “por si acaso” que el cliente negocia fuera.',
        'Permisos e inspecciones: quién los tramita, quién paga y cómo depende el plazo de ellos.',
      ] },
      { h: 'Pagos y opciones', items: [
        'Anticipo para agendar, pago en instalaciones/inspección y saldo a la entrega: ligado a etapas, no a fechas.',
        'Mejoras como opciones: suelo radiante, mampara sin marco, mejor extractor, diseño de azulejo. El cliente elige; tu ticket crece.',
        'Ventana de inicio y duración realista, con qué puede retrasarla (inspecciones, pedidos especiales).',
      ] },
    ],
    faqTitle: 'Preguntas sobre reforma de baño',
    faqs: [
      { q: '¿Cuán detallado debe ser el presupuesto del baño?', a: 'Lo bastante para que el cliente compare alcance y no solo totales: etapas, impermeabilización, partidas y exclusiones por escrito. El presupuesto vago de una línea gana en precio y pierde dinero en cada sorpresa.' },
      { q: '¿Qué anticipo es razonable en una reforma de baño?', a: 'El suficiente para agendar y pedir artículos de plazo largo, con el resto por etapas. Revisa las reglas locales: algunos lugares limitan el anticipo residencial. Liga cada pago a una etapa visible.' },
      { q: '¿Cómo manejar daño oculto hallado en la demolición?', a: 'Acuerda el proceso en el presupuesto antes de demoler: parar, fotografiar, poner precio a la reparación, aprobar por escrito y seguir. El cliente lo acepta cuando se explica antes; lo pelea cuando aparece como factura sorpresa.' },
    ],
    ctaTitle: 'Presupuesta baños con margen y partidas bajo control',
    ctaText: 'Arma el presupuesto etapa por etapa, añade opciones de mejora y fotos y sigue aprobación y seguimiento en un solo lugar. Empieza con 15 días gratis en el plan que elijas.',
  },
  'kitchen-remodel-estimate': {
    title: 'Presupuesto de Reforma de Cocina: muebles y alcance | CrushTheQuote',
    description: 'Cómo presupuestar una reforma de cocina: niveles de muebles, partida de encimera, alcance de electricidad y fontanería, opciones y pagos que te protegen.',
    kicker: 'Guía de presupuestos',
    h1: 'Presupuesto de reforma de cocina: el ticket mayor, bien presupuestado',
    intro: 'La cocina suele ser el cheque más grande que te firma un cliente y el presupuesto con más piezas móviles: muebles, encimera, electrodomésticos, electricidad, fontanería, suelo y pintura. Un presupuesto claro, por etapas, hace que una cifra alta parezca segura de aprobar.',
    sections: [
      { h: 'Divide la cocina en decisiones', items: [
        'Distribución: ¿misma planta o paredes movidas? Cada pared movida suma estructura, electricidad y suelo.',
        'Muebles: estándar, semimedida o a medida: presupuesta el nivel por nombre, con modelo de puerta y acabado.',
        'Encimera: material y partida por superficie, incluido corte de fregadero y perfil del borde.',
        'Electrodomésticos: quién aporta, quién instala, gas o eléctrico, ruta de extracción de la campana.',
        'Electricidad e iluminación: circuitos, diferencial, luz bajo mueble, focos, capacidad del cuadro.',
        'Suelo, frente de cocina, pintura y remates en líneas propias con materiales nombrados.',
      ] },
      { h: 'Las partidas mantienen honestas las cifras grandes', p: 'Muebles, encimera, azulejo y grifería es donde explota el presupuesto de cocina. Presupuesta partidas realistas, muestra qué cubren y ajusta diferencias por orden de cambio antes de pedir. Un presupuesto que finge que una cocina a medida cuesta como mueble estándar gana la firma y pierde la ganancia.' },
      { h: 'Secuencia y plazo en el presupuesto', items: [
        'Demolición, fontanería/electricidad, inspecciones, muebles, medición de encimera, encimera, frente, acabado.',
        'Plazos de entrega dichos con claridad: muebles y encimera deciden el calendario, no la mano de obra.',
        'Expectativa de cocina temporal y protección contra polvo: líneas pequeñas que evitan quejas grandes.',
      ] },
      { h: 'Opciones y pagos', items: [
        'Mejoras como opciones: cierre suave en todo, cajones organizadores, piedra mejor, grifo sobre la cocina, paquete de electrodomésticos.',
        'Anticipo para pedir muebles, pagos en instalaciones y montaje, saldo a la entrega.',
        'Validez ligada al precio de muebles/encimera: el presupuesto de material caduca, y el tuyo debe decirlo.',
      ] },
    ],
    faqTitle: 'Preguntas sobre reforma de cocina',
    faqs: [
      { q: '¿Muebles y encimera van en mi presupuesto o los compra el cliente?', a: 'Ambas funcionan si es explícito. Aportarlos da margen y control de plazo; que los aporte el cliente le ahorra tu margen pero arriesga medidas erradas y retrasos en tu calendario. Deja por escrito quién aporta qué, partida por partida.' },
      { q: '¿Cómo presupuesto si el cliente no eligió acabados?', a: 'Presupuesta partidas según el nivel que describió, con ejemplos de lo que compra la partida. Mantiene el presupuesto en marcha y convierte la elección de acabados en decisión con precio, no en sorpresa.' },
      { q: '¿Por qué el presupuesto de cocina tarda en cerrarse?', a: 'Es una compra grande y emocional, con muchas decisiones. Mantén contacto útil —una idea de distribución, el plazo de los muebles, una primera fase de alcance menor— en vez de un “solo quería saber”. El seguimiento estructurado cierra cocinas.' },
    ],
    ctaTitle: 'Presenta presupuestos de cocina que merecen aprobación',
    ctaText: 'Divide el alcance en etapas, pon precio a partidas y mejoras como opciones y haz seguimiento a ritmo hasta firmar. Empieza con 15 días gratis en el plan que elijas.',
  },
}

const fr: Record<GuideTopic, GuideCopy> = {
  'estimate-template': {
    title: 'Modèle de Devis pour Entrepreneurs : quoi inclure | CrushTheQuote',
    description: 'Ce qu’un modèle de devis doit contenir pour gagner des chantiers : périmètre, lignes, options, conditions, validité et approbation — et les erreurs qui perdent les devis.',
    kicker: 'Guide devis',
    h1: 'Modèle de devis : quoi inclure pour que le client dise oui',
    intro: 'Un bon modèle de devis fait deux choses à la fois : il protège votre marge et facilite la décision du client. La plupart des devis perdus ne perdent pas sur le prix — ils perdent parce que le document était vague, arrivé tard, ou que personne n’a relancé. Voici la structure qui fonctionne pour les petits entrepreneurs, section par section.',
    sections: [
      { h: 'Les sections indispensables', items: [
        'Nom de l’entreprise, logo, licence/assurance et contact : la confiance avant le chiffre.',
        'Nom du client, adresse du chantier et date, avec un numéro de devis que les deux côtés peuvent citer.',
        'Périmètre en langage simple : ce qui est inclus et, tout aussi important, ce qui ne l’est pas.',
        'Lignes regroupées par étape (démolition, installations, finitions) plutôt qu’un total unique qui fait peur.',
        'Matériaux avec marque/modèle ou enveloppe prévue, pour que « pas cher ou qualité » soit un choix, pas une dispute ensuite.',
        'Prix total, taxes, acompte et paiements liés aux étapes du chantier.',
        'Date de validité, fenêtre de démarrage et tarification des travaux supplémentaires.',
        'Approbation claire : signature ou acceptation avec nom sur le même document.',
      ] },
      { h: 'Chiffrez depuis les coûts, pas au feeling', p: 'Le modèle ne vaut que les chiffres qu’il contient. Construisez chaque ligne avec matériaux + heures de main-d’œuvre × votre vrai coût horaire, ajoutez une contingence pour les imprévus et votre marge par-dessus — marge et majoration ne sont pas la même chose, et les confondre mange le profit en silence. Si vous remisez pour signer, sachez exactement ce que la remise fait à votre marge avant de l’offrir.' },
      { h: 'Proposez des options plutôt qu’un seul chiffre', items: [
        'Les formules Bon / Mieux / Premium transforment « oui ou non » en « laquelle » — le client monte en gamme tout seul.',
        'Les options (prises supplémentaires, robinetterie supérieure, garantie prolongée) augmentent le panier sans augmenter le prix de base.',
        'Des photos de chantiers similaires terminés rendent les options concrètes, pas abstraites.',
      ] },
      { h: 'La relance fait partie du modèle', p: 'Envoyer, c’est la moitié du travail. Prévoyez des contacts à 1, 3, 7 et 14 jours avec un message court et utile à chaque fois — une question répondue, une date réservée, une alternative au périmètre réduit. Suivez qui a ouvert le devis : un client qui l’a vu deux fois est chaud, et c’est là qu’un appel gagne le chantier.' },
    ],
    faqTitle: 'Questions sur le modèle de devis',
    faqs: [
      { q: 'Quelle différence entre estimation et devis ferme ?', a: 'L’estimation est une approximation éclairée qui peut bouger selon les conditions ; le devis ferme est un prix fixe pour un périmètre défini. Dites lequel vous envoyez et définissez bien le périmètre — la plupart des disputes naissent du périmètre flou, pas du chiffre.' },
      { q: 'Dois-je montrer mes coûts et ma marge ?', a: 'Non. Montrez les lignes, le périmètre et la valeur — ce que le client reçoit pour chaque part du prix. Vos coûts de matériaux, de main-d’œuvre et votre marge relèvent de votre entreprise, et un bon modèle les garde de votre côté du document.' },
      { q: 'Combien de temps un devis doit-il rester valable ?', a: 'Assez pour décider, assez court pour vous protéger des hausses de matériaux — 14 à 30 jours est courant pour les petits chantiers. Mettez la date par écrit et servez-vous-en comme motif naturel de relance.' },
    ],
    ctaTitle: 'Transformez ce modèle en proposition que le client ouvre',
    ctaText: 'CrushTheQuote construit le devis avec votre marge visible, l’envoie en lien avec photos et options et vous rappelle qui relancer. Commencez avec 15 jours gratuits sur le forfait choisi.',
  },
  'painting-estimate': {
    title: 'Devis Peinture : comment chiffrer et signer | CrushTheQuote',
    description: 'Comment faire un devis peinture qui signe : mesurer les surfaces, chiffrer la préparation à part, préciser peinture et couches, proposer des options et relancer.',
    kicker: 'Guide devis',
    h1: 'Devis peinture : comment chiffrer et gagner le chantier',
    intro: 'La peinture semble simple au client, et c’est exactement pour cela que les devis peinture se comparent ligne par ligne. Celui qui signe est rarement le moins cher — c’est celui qui explique préparation, qualité de peinture et couches si bien que le devis bon marché semble risqué. Voici comment construire ce devis.',
    sections: [
      { h: 'Mesurez et décrivez chaque surface', items: [
        'Pièce par pièce : murs, plafonds, plinthes, portes et armoires en lignes séparées — le client comprend ce qu’il paie.',
        'Notez l’état : fissures, taches, écaillage, réparation de placo. La préparation est là où le chantier peinture se gagne ou se perd.',
        'Indiquez le nombre de couches et si l’apprêt est inclus, surtout sur couleurs foncées ou placo neuf.',
        'Nommez la gamme de peinture (ou donnez une enveloppe) — « peinture premium » ne veut rien dire sans nom de produit.',
      ] },
      { h: 'Chiffrez la préparation en ligne propre', p: 'Masquage, rebouchage, ponçage, calfeutrage et apprêt peuvent représenter la moitié de la main-d’œuvre dans une maison ancienne. Quand la préparation est cachée dans un total unique, le concurrent qui la saute semble moins cher. Quand c’est une ligne visible avec une courte explication, la sauter ressemble à couper les coins — parce que c’est le cas.' },
      { h: 'Construisez le prix sur votre productivité', items: [
        'Estimez les heures par pièce/surface depuis vos chantiers passés et multipliez par votre vrai coût de main-d’œuvre (salaire + charges + frais).',
        'Ajoutez les matériaux selon surface mesurée et rendement, plus les consommables : ruban, plastique, rouleaux, enduit.',
        'Ajoutez une contingence pour les surprises derrière les meubles et dans les placards, puis la marge par-dessus.',
        'Extérieur : ajoutez l’accès (échelles, échafaudage, nacelle), la fenêtre météo et la réparation des surfaces avant peinture.',
      ] },
      { h: 'Des options qui augmentent le panier', items: [
        'Plafonds et plinthes en options quand la base ne couvre que les murs.',
        'Une peinture supérieure, plus lavable, pour cuisine, salles de bain et couloirs.',
        'Rénovation d’armoires, mur d’accent ou conseil couleur en options chiffrées, pas en faveurs gratuites.',
      ] },
    ],
    faqTitle: 'Questions sur le devis peinture',
    faqs: [
      { q: 'Devis peinture au mètre carré ou par pièce ?', a: 'Chiffrez en interne comme vous voulez, mais présentez par pièce ou par surface. Le client pense en pièces, et les lignes par pièce permettent d’ajouter ou retirer du périmètre sans tout renégocier.' },
      { q: 'J’inclus la peinture ou le client l’achète ?', a: 'L’inclure est généralement mieux : vous contrôlez qualité et rendement, et la marge matériau fait partie de votre profit. Si le client fournit la peinture, écrivez que les couches supplémentaires dues à une peinture bas de gamme sont facturées en supplément.' },
      { q: 'Comment rivaliser avec un devis peinture beaucoup moins cher ?', a: 'Rendez l’invisible visible : préparation, couches, produit, garantie et nettoyage, chacun en ligne. Puis relancez pendant que l’autre peintre disparaît — beaucoup de chantiers peinture se signent au deuxième appel, pas au premier prix.' },
    ],
    ctaTitle: 'Envoyez des devis peinture que le client ouvre',
    ctaText: 'Chiffrez préparation, peinture et main-d’œuvre avec la marge visible, ajoutez photos et options et recevez le rappel de qui rappeler. Commencez avec 15 jours gratuits sur le forfait choisi.',
  },
  'bathroom-remodel-quote': {
    title: 'Devis Rénovation Salle de Bain : périmètre et prix | CrushTheQuote',
    description: 'Comment chiffrer une rénovation de salle de bain sans perdre de marge : périmètre, enveloppes pour robinetterie et sanitaires, imprévus et paiements par étapes.',
    kicker: 'Guide devis',
    h1: 'Devis rénovation salle de bain : périmètre serré, prix sûr',
    intro: 'La salle de bain est une petite pièce aux grands imprévus : pourriture derrière le carrelage, plomberie ancienne, électricité hors norme. Le devis doit vous protéger de ce qu’il y a dans les murs tout en restant simple pour le client. La structure ci-dessous fait les deux.',
    sections: [
      { h: 'Définissez le périmètre étape par étape', items: [
        'Démolition et évacuation : ce qui sort, benne incluse ou non, protection des sols et du couloir.',
        'Installations : déplacer les points ou les garder, électricité (différentiel, VMC, éclairage), structure et réparation du support de sol.',
        'Système d’étanchéité nommé — c’est la ligne qui sépare une rénovation d’une future fuite.',
        'Carrelage : sol, murs de douche, niches, complexité du motif ; qui fournit carrelage et joints.',
        'Sanitaires et finitions : meuble, plan, WC, robinetterie de douche, miroir, accessoires, peinture.',
      ] },
      { h: 'Utilisez des enveloppes là où le client choisit', p: 'Robinetterie, carrelage et meubles varient énormément en prix. Au lieu de deviner, chiffrez une enveloppe (« X $ US inclus pour meuble et plan ») et dites que les écarts se règlent par avenant avant commande. Les enveloppes gardent le devis honnête, comparable et protégé quand le client tombe amoureux de l’option chère.' },
      { h: 'Chiffrez les imprévus avant qu’ils vous chiffrent', items: [
        'Dites ce qui se passe si pourriture, moisissure ou mauvaise plomberie apparaissent : photo, prix, approbation écrite avant de continuer.',
        'Portez la contingence dans vos chiffres internes, pas en ligne visible « au cas où » que le client négocie hors du devis.',
        'Permis et inspections : qui les demande, qui paie et comment le calendrier en dépend.',
      ] },
      { h: 'Paiements et options', items: [
        'Acompte pour réserver, paiement aux installations/inspection et solde à la livraison — lié aux étapes, pas aux dates.',
        'Améliorations en options : plancher chauffant, paroi vitrée sans cadre, meilleure VMC, motif de carrelage. Le client choisit ; votre panier grandit.',
        'Fenêtre de démarrage et durée réaliste, avec ce qui peut retarder (inspections, commandes spéciales).',
      ] },
    ],
    faqTitle: 'Questions sur la rénovation de salle de bain',
    faqs: [
      { q: 'À quel point le devis salle de bain doit-il être détaillé ?', a: 'Assez pour que le client compare le périmètre, pas seulement les totaux : étapes, étanchéité, enveloppes et exclusions par écrit. Le devis vague d’une ligne gagne sur le prix et perd de l’argent à chaque surprise.' },
      { q: 'Quel acompte est raisonnable pour une salle de bain ?', a: 'De quoi réserver le chantier et commander les articles à long délai, le reste par étapes. Vérifiez les règles locales — certains endroits plafonnent l’acompte résidentiel. Liez chaque paiement à une étape visible.' },
      { q: 'Comment gérer un dégât caché découvert à la démolition ?', a: 'Convenez du processus dans le devis avant de démolir : arrêter, photographier, chiffrer la réparation, approuver par écrit, continuer. Le client l’accepte quand c’est expliqué d’avance ; il le conteste quand ça arrive en facture surprise.' },
    ],
    ctaTitle: 'Chiffrez les salles de bain avec marge et enveloppes sous contrôle',
    ctaText: 'Construisez le devis étape par étape, ajoutez options et photos et suivez approbation et relances au même endroit. Commencez avec 15 jours gratuits sur le forfait choisi.',
  },
  'kitchen-remodel-estimate': {
    title: 'Devis Rénovation Cuisine : armoires et périmètre | CrushTheQuote',
    description: 'Comment chiffrer une rénovation de cuisine : niveaux d’armoires, enveloppe de comptoir, périmètre électrique et plomberie, options et paiements qui vous protègent.',
    kicker: 'Guide devis',
    h1: 'Devis rénovation cuisine : le plus gros panier, bien chiffré',
    intro: 'La cuisine est souvent le plus gros chèque qu’un client vous signe et le devis aux pièces les plus nombreuses : armoires, comptoir, électroménagers, électricité, plomberie, sol et peinture. Un devis clair, par étapes, rend un gros chiffre sûr à approuver.',
    sections: [
      { h: 'Divisez la cuisine en décisions', items: [
        'Plan : même implantation ou murs déplacés ? Chaque mur déplacé ajoute structure, électricité et sol.',
        'Armoires : standard, semi-sur-mesure ou sur mesure — chiffrez le niveau par son nom, avec style de porte et finition.',
        'Comptoir : matériau et enveloppe par surface, découpe d’évier et profil de bord inclus.',
        'Électroménagers : qui fournit, qui installe, gaz ou électrique, trajet d’évacuation de la hotte.',
        'Électricité et éclairage : circuits, différentiel, éclairage sous armoire, encastrés, capacité du panneau.',
        'Sol, dosseret, peinture et finitions en lignes propres avec matériaux nommés.',
      ] },
      { h: 'Les enveloppes gardent les gros chiffres honnêtes', p: 'Armoires, comptoir, carrelage et robinetterie : c’est là que les budgets cuisine explosent. Chiffrez des enveloppes réalistes, montrez ce qu’elles couvrent et réglez les écarts par avenant avant commande. Un devis qui prétend qu’une cuisine sur mesure coûte le prix du standard gagne la signature et perd le profit.' },
      { h: 'Séquence et calendrier dans le devis', items: [
        'Démolition, plomberie/électricité, inspections, armoires, gabarit du comptoir, comptoir, dosseret, finitions.',
        'Délais de livraison dits clairement : armoires et comptoir décident du calendrier, pas la main-d’œuvre.',
        'Attentes de cuisine temporaire et protection anti-poussière — de petites lignes qui évitent de grosses plaintes.',
      ] },
      { h: 'Options et paiements', items: [
        'Améliorations en options : fermeture douce partout, tiroirs organisateurs, pierre supérieure, robinet sur cuisinière, ensemble d’électroménagers.',
        'Acompte pour commander les armoires, paiements aux installations et à la pose, solde à la livraison.',
        'Validité liée au prix armoires/comptoir — les devis de matériaux expirent, et le vôtre doit le dire.',
      ] },
    ],
    faqTitle: 'Questions sur la rénovation de cuisine',
    faqs: [
      { q: 'Armoires et comptoir dans mon devis ou achetés par le client ?', a: 'Les deux fonctionnent si c’est explicite. Les fournir donne marge et contrôle du calendrier ; les faire fournir par le client lui épargne votre marge mais risque mesures fausses et retards sur votre calendrier. Écrivez qui fournit quoi, ligne par ligne.' },
      { q: 'Comment chiffrer si le client n’a pas choisi les finitions ?', a: 'Chiffrez des enveloppes selon le niveau décrit, avec des exemples de ce que l’enveloppe achète. Le devis avance et le choix des finitions devient une décision chiffrée, pas une surprise budgétaire.' },
      { q: 'Pourquoi les devis cuisine prennent-ils du temps à signer ?', a: 'C’est un achat gros et émotionnel, plein de décisions. Gardez un contact utile — une idée de plan, le délai des armoires, une phase un au périmètre réduit — plutôt qu’un « je prenais des nouvelles ». La relance structurée signe les cuisines.' },
    ],
    ctaTitle: 'Présentez des devis cuisine qui méritent approbation',
    ctaText: 'Divisez le périmètre en étapes, chiffrez enveloppes et améliorations en options et relancez au rythme jusqu’à la signature. Commencez avec 15 jours gratuits sur le forfait choisi.',
  },
}

export const guideCopy: Record<SiteLocale, Record<GuideTopic, GuideCopy>> = {
  'en-US': en, 'pt-BR': pt, 'es-ES': es, 'fr-FR': fr,
}
