import type { AppState } from '../types'
import type { SupportedLocale } from '../lib/i18n'

const demoPtBR: Record<string, string> = {
  'Remodeling & home services': 'Reformas e serviços residenciais',
  lot: 'lote',
  hr: 'h',
  job: 'serviço',
  ea: 'un.',

  'Kitchen remodel — cabinets, counters & lighting':
    'Reforma de cozinha — armários, bancadas e iluminação',
  'Remove existing cabinets and countertops, install new shaker cabinets, quartz counters, under-cabinet lighting, sink, faucet and backsplash. Protect floors and leave the kitchen clean and ready to use.':
    'Remover os armários e bancadas existentes, instalar novos armários estilo shaker, bancadas de quartzo, iluminação sob os armários, pia, torneira e revestimento da parede. Proteger os pisos e deixar a cozinha limpa e pronta para uso.',
  'Demo and disposal\nCabinets and hardware\nQuartz countertops\nBacksplash and lighting\nFinal cleaning':
    'Demolição e descarte\nArmários e ferragens\nBancadas de quartzo\nRevestimento e iluminação\nLimpeza final',
  'Appliances\nStructural changes\nPermits unless listed above':
    'Eletrodomésticos\nAlterações estruturais\nLicenças, salvo se listadas acima',
  'Shaker cabinets and hardware': 'Armários estilo shaker e ferragens',
  'Installation labor': 'Mão de obra de instalação',
  'Quartz countertops, sink and faucet': 'Bancadas de quartzo, pia e torneira',
  'Backsplash tile and lighting': 'Revestimento da parede e iluminação',
  'Demo, installation and finish work': 'Demolição, instalação e acabamento',
  'Dumpster, protection and disposal': 'Caçamba, proteção e descarte',
  'Premium pull-out organizers': 'Organizadores retráteis premium',
  '40% to reserve the start date, 40% when cabinets are installed, 20% at completion.':
    '40% para reservar a data de início, 40% após a instalação dos armários e 20% na conclusão.',
  'Client is comparing two other remodelers. Decision expected this week.':
    'A cliente está comparando com outras duas empresas de reforma. Decisão esperada nesta semana.',
  'Proposal sent to Sarah': 'Proposta enviada para Sarah',
  'Sarah viewed the proposal': 'Sarah visualizou a proposta',

  '200A electrical panel upgrade': 'Atualização do quadro elétrico para 200A',
  'Replace the existing panel with a new 200-amp service panel, label every circuit, install whole-home surge protection and coordinate the required inspection.':
    'Substituir o quadro existente por um novo quadro de 200 amperes, identificar todos os circuitos, instalar proteção contra surtos para toda a casa e coordenar a inspeção necessária.',
  '200A panel and breakers\nSurge protection\nCircuit labeling\nInspection coordination':
    'Quadro de 200A e disjuntores\nProteção contra surtos\nIdentificação dos circuitos\nCoordenação da inspeção',
  'Utility company fees\nRepairs to existing branch wiring':
    'Taxas da concessionária\nReparos na fiação existente',
  '200A panel, breakers and surge protector':
    'Quadro de 200A, disjuntores e protetor contra surtos',
  'Licensed electrician and helper': 'Eletricista licenciado e ajudante',
  'Permit and inspection allowance': 'Verba para licença e inspeção',
  'Generator interlock kit': 'Kit de intertravamento para gerador',
  '50% deposit to schedule. Balance due after passed inspection.':
    '50% de entrada para agendar. Saldo devido após a aprovação da inspeção.',
  'Needs work completed before closing date.':
    'Precisa concluir o serviço antes da data de fechamento da compra.',
  'Proposal sent to Marcus': 'Proposta enviada para Marcus',
  'Marcus viewed the proposal': 'Marcus visualizou a proposta',

  'Primary bathroom renovation': 'Reforma do banheiro principal',
  'Convert tub to a walk-in shower, install waterproofing, large-format tile, glass enclosure, double vanity, mirrors, lighting and fixtures.':
    'Converter a banheira em um box amplo, instalar impermeabilização, revestimento de grande formato, fechamento de vidro, bancada dupla, espelhos, iluminação e metais.',
  'Demo and disposal\nWaterproofing system\nTile and grout\nVanity and fixtures\nGlass enclosure':
    'Demolição e descarte\nSistema de impermeabilização\nRevestimento e rejunte\nBancada e metais\nFechamento de vidro',
  'Towel bars and accessories\nHidden plumbing or framing repairs':
    'Toalheiros e acessórios\nReparos ocultos de encanamento ou estrutura',
  'Tile, waterproofing and setting materials':
    'Revestimento, impermeabilização e materiais de assentamento',
  'Vanity, fixtures, mirrors and lighting': 'Bancada, metais, espelhos e iluminação',
  'Frameless glass enclosure': 'Fechamento de vidro sem moldura',
  'Demo, plumbing, tile and finish labor':
    'Mão de obra de demolição, encanamento, revestimento e acabamento',
  'Disposal and site protection': 'Descarte e proteção do local',
  '40% deposit, 40% after tile installation, 20% at completion.':
    '40% de entrada, 40% após a instalação do revestimento e 20% na conclusão.',
  'Approved after choosing the larger shower niche.':
    'Aprovado depois de escolher o nicho maior no box.',
  'Proposal sent to Elena': 'Proposta enviada para Elena',
  'Elena approved the proposal': 'Elena aprovou a proposta',

  'Composite deck replacement': 'Substituição do deck por material compósito',
  'Remove the existing deck boards and railing, inspect framing, install composite decking, fascia and aluminum railing.':
    'Remover as tábuas e o guarda-corpo existentes, inspecionar a estrutura e instalar deck compósito, acabamento lateral e guarda-corpo de alumínio.',
  'Demo and disposal\nComposite decking\nAluminum railing\nHidden fasteners':
    'Demolição e descarte\nDeck compósito\nGuarda-corpo de alumínio\nFixadores ocultos',
  'Framing replacement\nConcrete footings\nElectrical work':
    'Substituição da estrutura\nSapatas de concreto\nServiços elétricos',
  'Composite decking and fasteners': 'Deck compósito e fixadores',
  'Aluminum railing system': 'Sistema de guarda-corpo de alumínio',
  'Demo and installation crew': 'Equipe de demolição e instalação',
  'Disposal and delivery': 'Descarte e entrega',
  '40% deposit, balance at completion.': '40% de entrada e saldo na conclusão.',
  'Wants the deck ready before family visit next month.':
    'Quer o deck pronto antes da visita da família no próximo mês.',
  'Proposal sent to James': 'Proposta enviada para James',

  'Reception and treatment-room refresh':
    'Renovação da recepção e das salas de atendimento',
  'Patch and paint reception and four treatment rooms, replace ceiling tiles, update LED lighting and install new baseboards after hours.':
    'Reparar e pintar a recepção e quatro salas de atendimento, substituir as placas do forro, atualizar a iluminação LED e instalar novos rodapés fora do horário comercial.',
  'After-hours labor\nPaint and materials\nLED fixtures\nCeiling tiles and baseboards':
    'Mão de obra fora do horário comercial\nTinta e materiais\nLuminárias LED\nPlacas de forro e rodapés',
  'Dental equipment\nIT and low-voltage work':
    'Equipamentos odontológicos\nTI e serviços de baixa tensão',
  'Paint, ceiling tile and baseboards': 'Tinta, placas de forro e rodapés',
  'LED lighting package': 'Pacote de iluminação LED',
  'After-hours painting and installation':
    'Pintura e instalação fora do horário comercial',
  'Protection, lifts and disposal': 'Proteção, plataformas e descarte',
  '30% deposit, balance net 15 after completion.':
    '30% de entrada e saldo em 15 dias após a conclusão.',
  'Confirm weekend access before sending.':
    'Confirmar o acesso no fim de semana antes de enviar.',

  'Architectural shingle roof replacement':
    'Substituição do telhado por telhas arquitetônicas',
  'Remove existing shingles, inspect decking, install synthetic underlayment, architectural shingles, ridge vent and new flashing.':
    'Remover as telhas existentes, inspecionar a base e instalar manta sintética, telhas arquitetônicas, ventilação de cumeeira e novos rufos.',
  'Tear-off and disposal\nUnderlayment and shingles\nRidge vent and flashing\nMagnetic nail sweep':
    'Remoção e descarte\nManta e telhas\nVentilação de cumeeira e rufos\nVarredura magnética de pregos',
  'Decking replacement beyond allowance\nGutter replacement':
    'Substituição da base além da verba prevista\nSubstituição das calhas',
  'Shingles, underlayment and flashing': 'Telhas, manta e rufos',
  'Roofing crew': 'Equipe de telhado',
  'Dumpster, permits and delivery': 'Caçamba, licenças e entrega',
  '30% deposit, balance at completion.': '30% de entrada e saldo na conclusão.',
  'Client chose a lower bid. Keep door open for gutters and repairs.':
    'A cliente escolheu uma proposta mais barata. Manter a porta aberta para calhas e reparos.',
  'Proposal sent to Priya': 'Proposta enviada para Priya',
  'Marked lost — price': 'Marcado como perdido — preço',
}

const demoEsES: Record<string, string> = {
  'Remodeling & home services': 'Reformas y servicios para el hogar',
  lot: 'lote', hr: 'h', job: 'trabajo', ea: 'ud.',
  'Kitchen remodel — cabinets, counters & lighting': 'Reforma de cocina — armarios, encimeras e iluminación',
  'Remove existing cabinets and countertops, install new shaker cabinets, quartz counters, under-cabinet lighting, sink, faucet and backsplash. Protect floors and leave the kitchen clean and ready to use.': 'Retirar armarios y encimeras existentes, instalar armarios shaker nuevos, encimeras de cuarzo, iluminación bajo armarios, fregadero, grifo y salpicadero. Proteger los suelos y dejar la cocina limpia y lista para usar.',
  'Demo and disposal\nCabinets and hardware\nQuartz countertops\nBacksplash and lighting\nFinal cleaning': 'Demolición y retirada\nArmarios y herrajes\nEncimeras de cuarzo\nSalpicadero e iluminación\nLimpieza final',
  'Appliances\nStructural changes\nPermits unless listed above': 'Electrodomésticos\nCambios estructurales\nPermisos salvo indicación anterior',
  'Shaker cabinets and hardware': 'Armarios shaker y herrajes',
  'Installation labor': 'Mano de obra de instalación',
  'Quartz countertops, sink and faucet': 'Encimeras de cuarzo, fregadero y grifo',
  'Backsplash tile and lighting': 'Azulejos del salpicadero e iluminación',
  'Demo, installation and finish work': 'Demolición, instalación y acabados',
  'Dumpster, protection and disposal': 'Contenedor, protección y retirada',
  'Premium pull-out organizers': 'Organizadores extraíbles premium',
  '40% to reserve the start date, 40% when cabinets are installed, 20% at completion.': '40% para reservar la fecha de inicio, 40% al instalar los armarios y 20% al finalizar.',
  'Client is comparing two other remodelers. Decision expected this week.': 'La clienta compara con otras dos empresas. Decisión prevista esta semana.',
  'Proposal sent to Sarah': 'Propuesta enviada a Sarah',
  'Sarah viewed the proposal': 'Sarah vio la propuesta',
  '200A electrical panel upgrade': 'Actualización del cuadro eléctrico a 200A',
  'Replace the existing panel with a new 200-amp service panel, label every circuit, install whole-home surge protection and coordinate the required inspection.': 'Sustituir el cuadro existente por uno nuevo de 200 amperios, etiquetar cada circuito, instalar protección contra sobretensiones y coordinar la inspección requerida.',
  '200A panel and breakers\nSurge protection\nCircuit labeling\nInspection coordination': 'Cuadro 200A y disyuntores\nProtección contra sobretensiones\nEtiquetado de circuitos\nCoordinación de inspección',
  'Utility company fees\nRepairs to existing branch wiring': 'Tasas de la compañía eléctrica\nReparaciones del cableado existente',
  '200A panel, breakers and surge protector': 'Cuadro 200A, disyuntores y protector contra sobretensiones',
  'Licensed electrician and helper': 'Electricista autorizado y ayudante',
  'Permit and inspection allowance': 'Asignación para permiso e inspección',
  'Generator interlock kit': 'Kit de enclavamiento para generador',
  '50% deposit to schedule. Balance due after passed inspection.': '50% de anticipo para programar. Saldo tras aprobar la inspección.',
  'Needs work completed before closing date.': 'Necesita terminar antes de la fecha de cierre.',
  'Proposal sent to Marcus': 'Propuesta enviada a Marcus',
  'Marcus viewed the proposal': 'Marcus vio la propuesta',
  'Primary bathroom renovation': 'Reforma del baño principal',
  'Convert tub to a walk-in shower, install waterproofing, large-format tile, glass enclosure, double vanity, mirrors, lighting and fixtures.': 'Convertir la bañera en ducha amplia, instalar impermeabilización, azulejos de gran formato, mampara de vidrio, mueble doble, espejos, iluminación y grifería.',
  'Demo and disposal\nWaterproofing system\nTile and grout\nVanity and fixtures\nGlass enclosure': 'Demolición y retirada\nSistema de impermeabilización\nAzulejos y lechada\nMueble y grifería\nMampara de vidrio',
  'Towel bars and accessories\nHidden plumbing or framing repairs': 'Toalleros y accesorios\nReparaciones ocultas de fontanería o estructura',
  'Tile, waterproofing and setting materials': 'Azulejos, impermeabilización y materiales de colocación',
  'Vanity, fixtures, mirrors and lighting': 'Mueble, grifería, espejos e iluminación',
  'Frameless glass enclosure': 'Mampara de vidrio sin marco',
  'Demo, plumbing, tile and finish labor': 'Mano de obra de demolición, fontanería, azulejos y acabados',
  'Disposal and site protection': 'Retirada y protección del lugar',
  '40% deposit, 40% after tile installation, 20% at completion.': '40% de anticipo, 40% tras instalar azulejos y 20% al finalizar.',
  'Approved after choosing the larger shower niche.': 'Aprobado tras elegir el nicho de ducha más grande.',
  'Proposal sent to Elena': 'Propuesta enviada a Elena',
  'Elena approved the proposal': 'Elena aprobó la propuesta',
  'Composite deck replacement': 'Sustitución de terraza por material compuesto',
  'Remove the existing deck boards and railing, inspect framing, install composite decking, fascia and aluminum railing.': 'Retirar tablas y barandilla existentes, inspeccionar la estructura e instalar terraza compuesta, remate lateral y barandilla de aluminio.',
  'Demo and disposal\nComposite decking\nAluminum railing\nHidden fasteners': 'Demolición y retirada\nTerraza compuesta\nBarandilla de aluminio\nFijaciones ocultas',
  'Framing replacement\nConcrete footings\nElectrical work': 'Sustitución de estructura\nZapatas de hormigón\nTrabajo eléctrico',
  'Composite decking and fasteners': 'Terraza compuesta y fijaciones',
  'Aluminum railing system': 'Sistema de barandilla de aluminio',
  'Demo and installation crew': 'Equipo de demolición e instalación',
  'Disposal and delivery': 'Retirada y entrega',
  '40% deposit, balance at completion.': '40% de anticipo y saldo al finalizar.',
  'Wants the deck ready before family visit next month.': 'Quiere la terraza lista antes de la visita familiar del próximo mes.',
  'Proposal sent to James': 'Propuesta enviada a James',
  'Reception and treatment-room refresh': 'Renovación de recepción y salas de tratamiento',
  'Patch and paint reception and four treatment rooms, replace ceiling tiles, update LED lighting and install new baseboards after hours.': 'Reparar y pintar recepción y cuatro salas, sustituir placas del techo, actualizar iluminación LED e instalar rodapiés fuera del horario comercial.',
  'After-hours labor\nPaint and materials\nLED fixtures\nCeiling tiles and baseboards': 'Mano de obra fuera de horario\nPintura y materiales\nLuminarias LED\nPlacas de techo y rodapiés',
  'Dental equipment\nIT and low-voltage work': 'Equipo dental\nInformática y baja tensión',
  'Paint, ceiling tile and baseboards': 'Pintura, placas de techo y rodapiés',
  'LED lighting package': 'Paquete de iluminación LED',
  'After-hours painting and installation': 'Pintura e instalación fuera de horario',
  'Protection, lifts and disposal': 'Protección, plataformas y retirada',
  '30% deposit, balance net 15 after completion.': '30% de anticipo y saldo a 15 días tras finalizar.',
  'Confirm weekend access before sending.': 'Confirmar acceso de fin de semana antes de enviar.',
  'Architectural shingle roof replacement': 'Sustitución de tejado con tejas arquitectónicas',
  'Remove existing shingles, inspect decking, install synthetic underlayment, architectural shingles, ridge vent and new flashing.': 'Retirar tejas existentes, inspeccionar la base e instalar lámina sintética, tejas arquitectónicas, ventilación de cumbrera y nuevos remates.',
  'Tear-off and disposal\nUnderlayment and shingles\nRidge vent and flashing\nMagnetic nail sweep': 'Retirada y eliminación\nLámina y tejas\nVentilación de cumbrera y remates\nBarrido magnético de clavos',
  'Decking replacement beyond allowance\nGutter replacement': 'Sustitución de base fuera de la asignación\nSustitución de canalones',
  'Shingles, underlayment and flashing': 'Tejas, lámina y remates',
  'Roofing crew': 'Equipo de tejado',
  'Dumpster, permits and delivery': 'Contenedor, permisos y entrega',
  '30% deposit, balance at completion.': '30% de anticipo y saldo al finalizar.',
  'Client chose a lower bid. Keep door open for gutters and repairs.': 'La clienta eligió una oferta más baja. Mantener contacto para canalones y reparaciones.',
  'Proposal sent to Priya': 'Propuesta enviada a Priya',
  'Marked lost — price': 'Marcado perdido — precio',
}

const demoFr: Record<string, string> = {
  'Remodeling & home services': 'Rénovation et services à domicile',
  lot: 'lot', hr: 'h', job: 'chantier', ea: 'u.',
  'Kitchen remodel — cabinets, counters & lighting': 'Rénovation de cuisine — meubles, plans de travail et éclairage',
  'Remove existing cabinets and countertops, install new shaker cabinets, quartz counters, under-cabinet lighting, sink, faucet and backsplash. Protect floors and leave the kitchen clean and ready to use.': 'Retirer les meubles et plans de travail existants, installer de nouveaux meubles shaker, plans en quartz, éclairage sous meubles, évier, robinet et crédence. Protéger les sols et laisser la cuisine propre et prête.',
  'Demo and disposal\nCabinets and hardware\nQuartz countertops\nBacksplash and lighting\nFinal cleaning': 'Démolition et évacuation\nMeubles et quincaillerie\nPlans de travail en quartz\nCrédence et éclairage\nNettoyage final',
  'Appliances\nStructural changes\nPermits unless listed above': 'Électroménager\nChangements structurels\nPermis sauf mention ci-dessus',
  'Shaker cabinets and hardware': 'Meubles shaker et quincaillerie',
  'Installation labor': 'Main-d’œuvre d’installation',
  'Quartz countertops, sink and faucet': 'Plans en quartz, évier et robinet',
  'Backsplash tile and lighting': 'Carrelage de crédence et éclairage',
  'Demo, installation and finish work': 'Démolition, installation et finitions',
  'Dumpster, protection and disposal': 'Benne, protection et évacuation',
  'Premium pull-out organizers': 'Organisateurs coulissants premium',
  '40% to reserve the start date, 40% when cabinets are installed, 20% at completion.': '40 % pour réserver la date de début, 40 % à l’installation des meubles, 20 % à la fin.',
  'Client is comparing two other remodelers. Decision expected this week.': 'La cliente compare avec deux autres rénovateurs. Décision attendue cette semaine.',
  'Proposal sent to Sarah': 'Proposition envoyée à Sarah',
  'Sarah viewed the proposal': 'Sarah a consulté la proposition',
  '200A electrical panel upgrade': 'Mise à niveau du panneau électrique à 200A',
  'Replace the existing panel with a new 200-amp service panel, label every circuit, install whole-home surge protection and coordinate the required inspection.': 'Remplacer le panneau existant par un nouveau panneau de 200 ampères, étiqueter chaque circuit, installer une protection antisurtension et coordonner l’inspection requise.',
  '200A panel and breakers\nSurge protection\nCircuit labeling\nInspection coordination': 'Panneau 200A et disjoncteurs\nProtection antisurtension\nÉtiquetage des circuits\nCoordination de l’inspection',
  'Utility company fees\nRepairs to existing branch wiring': 'Frais du fournisseur d’électricité\nRéparations du câblage existant',
  '200A panel, breakers and surge protector': 'Panneau 200A, disjoncteurs et parasurtenseur',
  'Licensed electrician and helper': 'Électricien autorisé et aide',
  'Permit and inspection allowance': 'Provision permis et inspection',
  'Generator interlock kit': 'Kit de verrouillage pour génératrice',
  '50% deposit to schedule. Balance due after passed inspection.': 'Acompte de 50 % pour planifier. Solde après inspection réussie.',
  'Needs work completed before closing date.': 'Travaux à terminer avant la date de clôture.',
  'Proposal sent to Marcus': 'Proposition envoyée à Marcus',
  'Marcus viewed the proposal': 'Marcus a consulté la proposition',
  'Primary bathroom renovation': 'Rénovation de la salle de bain principale',
  'Convert tub to a walk-in shower, install waterproofing, large-format tile, glass enclosure, double vanity, mirrors, lighting and fixtures.': 'Convertir la baignoire en douche spacieuse, installer étanchéité, carrelage grand format, paroi vitrée, double vasque, miroirs, éclairage et robinetterie.',
  'Demo and disposal\nWaterproofing system\nTile and grout\nVanity and fixtures\nGlass enclosure': 'Démolition et évacuation\nSystème d’étanchéité\nCarrelage et joints\nMeuble et robinetterie\nParoi vitrée',
  'Towel bars and accessories\nHidden plumbing or framing repairs': 'Porte-serviettes et accessoires\nRéparations cachées de plomberie ou structure',
  'Tile, waterproofing and setting materials': 'Carrelage, étanchéité et matériaux de pose',
  'Vanity, fixtures, mirrors and lighting': 'Meuble, robinetterie, miroirs et éclairage',
  'Frameless glass enclosure': 'Paroi vitrée sans cadre',
  'Demo, plumbing, tile and finish labor': 'Main-d’œuvre démolition, plomberie, carrelage et finitions',
  'Disposal and site protection': 'Évacuation et protection du site',
  '40% deposit, 40% after tile installation, 20% at completion.': 'Acompte 40 %, 40 % après le carrelage, 20 % à la fin.',
  'Approved after choosing the larger shower niche.': 'Approuvé après le choix de la niche de douche plus grande.',
  'Proposal sent to Elena': 'Proposition envoyée à Elena',
  'Elena approved the proposal': 'Elena a approuvé la proposition',
  'Composite deck replacement': 'Remplacement de terrasse en composite',
  'Remove the existing deck boards and railing, inspect framing, install composite decking, fascia and aluminum railing.': 'Retirer les lames et le garde-corps existants, inspecter la structure, installer terrasse composite, bordure et garde-corps en aluminium.',
  'Demo and disposal\nComposite decking\nAluminum railing\nHidden fasteners': 'Démolition et évacuation\nTerrasse composite\nGarde-corps aluminium\nFixations cachées',
  'Framing replacement\nConcrete footings\nElectrical work': 'Remplacement de structure\nSemelles de béton\nTravaux électriques',
  'Composite decking and fasteners': 'Terrasse composite et fixations',
  'Aluminum railing system': 'Système de garde-corps en aluminium',
  'Demo and installation crew': 'Équipe de démolition et installation',
  'Disposal and delivery': 'Évacuation et livraison',
  '40% deposit, balance at completion.': 'Acompte 40 %, solde à la fin.',
  'Wants the deck ready before family visit next month.': 'Veut la terrasse prête avant la visite familiale le mois prochain.',
  'Proposal sent to James': 'Proposition envoyée à James',
  'Reception and treatment-room refresh': 'Rafraîchissement réception et salles de traitement',
  'Patch and paint reception and four treatment rooms, replace ceiling tiles, update LED lighting and install new baseboards after hours.': 'Réparer et peindre la réception et quatre salles, remplacer les dalles de plafond, moderniser l’éclairage DEL et installer de nouvelles plinthes hors heures.',
  'After-hours labor\nPaint and materials\nLED fixtures\nCeiling tiles and baseboards': 'Main-d’œuvre hors heures\nPeinture et matériaux\nLuminaires DEL\nDalles de plafond et plinthes',
  'Dental equipment\nIT and low-voltage work': 'Équipement dentaire\nInformatique et basse tension',
  'Paint, ceiling tile and baseboards': 'Peinture, dalles de plafond et plinthes',
  'LED lighting package': 'Ensemble d’éclairage DEL',
  'After-hours painting and installation': 'Peinture et installation hors heures',
  'Protection, lifts and disposal': 'Protection, plateformes et évacuation',
  '30% deposit, balance net 15 after completion.': 'Acompte 30 %, solde net 15 jours après la fin.',
  'Confirm weekend access before sending.': 'Confirmer l’accès de fin de semaine avant l’envoi.',
  'Architectural shingle roof replacement': 'Remplacement de toiture en bardeaux architecturaux',
  'Remove existing shingles, inspect decking, install synthetic underlayment, architectural shingles, ridge vent and new flashing.': 'Retirer les bardeaux existants, inspecter le support, installer membrane synthétique, bardeaux architecturaux, ventilation de faîte et nouveaux solins.',
  'Tear-off and disposal\nUnderlayment and shingles\nRidge vent and flashing\nMagnetic nail sweep': 'Arrachage et évacuation\nMembrane et bardeaux\nVentilation de faîte et solins\nBalayage magnétique des clous',
  'Decking replacement beyond allowance\nGutter replacement': 'Remplacement du support hors provision\nRemplacement des gouttières',
  'Shingles, underlayment and flashing': 'Bardeaux, membrane et solins',
  'Roofing crew': 'Équipe de toiture',
  'Dumpster, permits and delivery': 'Benne, permis et livraison',
  '30% deposit, balance at completion.': 'Acompte 30 %, solde à la fin.',
  'Client chose a lower bid. Keep door open for gutters and repairs.': 'La cliente a choisi une offre plus basse. Garder le contact pour gouttières et réparations.',
  'Proposal sent to Priya': 'Proposition envoyée à Priya',
  'Marked lost — price': 'Marqué perdu — prix',
}

const dictionaries: Partial<Record<SupportedLocale, Record<string, string>>> = {
  'pt-BR': demoPtBR,
  'es-ES': demoEsES,
  'fr-FR': demoFr,
  'fr-CA': demoFr,
}

export function localizeDemoState(state: AppState, locale: SupportedLocale): AppState {
  const dictionary = dictionaries[locale]
  if (!dictionary) return state
  const translate = (value: string) => dictionary[value] ?? value
  return {
    ...state,
    settings: {
      ...state.settings,
      trade: translate(state.settings.trade),
    },
    templates: (state.templates ?? []).map((template) => ({
      ...template,
      name: translate(template.name),
      unit: translate(template.unit),
    })),
    quotes: state.quotes.map((quote) => ({
      ...quote,
      projectTitle: translate(quote.projectTitle),
      scope: translate(quote.scope),
      inclusions: translate(quote.inclusions),
      exclusions: translate(quote.exclusions),
      paymentTerms: translate(quote.paymentTerms),
      notes: translate(quote.notes),
      items: quote.items.map((item) => ({
        ...item,
        description: translate(item.description),
        unit: translate(item.unit),
      })),
      activity: quote.activity.map((activity) => ({
        ...activity,
        label: translate(activity.label),
      })),
    })),
  }
}
