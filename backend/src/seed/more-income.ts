import type { IncomeSeed } from "./content";
// Activités avec un VRAI plan d'action (phases + étapes à cocher dans l'appli).
// Montants en F CFA, INDICATIFS : le serveur les affiche dans la monnaie du pays. {local} = produits du pays, {momo} = paiement mobile.
const SIYB = { title: "Start and Improve Your Business (SIYB) — implementation strategy", org: "Organisation internationale du Travail (OIT)", url: "https://webapps.ilo.org/public/libdoc/ilo/2010/482561.pdf" };
const CARE = { title: "Village Savings and Loans Associations (VSLA)", org: "CARE International", url: "https://www.care-international.org/what-we-do/womens-economic-justice/village-savings-and-loans-associations" };
const R = "• Les montants sont des ordres de grandeur : vérifie les prix sur ton marché.\n• Commence petit. Sépare l'argent du projet et l'argent de la maison.\n• Pas de dette que tu n'es pas sûre de pouvoir rendre.\n• Ne va jamais seule livrer ou rencontrer un inconnu. Préfère un lieu public, le jour.\n• Si tu vas à l'école, l'école d'abord : une activité peut commencer le samedi.";
type P = [string, string[]];
const plan = (ps: P[]) => { let n = 0; return ps.map(([t, l]) => `${t} :\n` + l.map((x) => `${++n}. ${x}`).join("\n")).join("\n"); };
const li = (l: string[]) => l.map((x) => "• " + x).join("\n");
const i = (slug: string, title: string, icon: string, capitalMinFcfa: number, summary: string, needs: string[], ps: P[], risks: string[] = [], courseSlug?: string, sources = [SIYB]): IncomeSeed => ({ slug, title, icon, capitalMinFcfa, summary, needsMd: li(needs), stepsMd: plan(ps), risksMd: (risks.length ? li(risks) + "\n" : "") + R, courseSlug, sources });
const A = "creer-sa-petite-entreprise";
export const INCOME2: IncomeSeed[] = [
  i("chercher-du-travail-plan-daction", "Trouver un travail ou un apprentissage", "🔎", 0, "Un plan de 4 semaines pour trouver un travail ou apprendre un métier, sans payer.", ["Un cahier et un stylo", "Une personne de confiance qui t'aide", "Un téléphone, si possible"], [
    ["SEMAINE 1, JE PRÉPARE", ["J'écris 5 choses que je sais bien faire.", "Je choisis 2 métiers qui m'attirent.", "Je prépare ma phrase : « Bonjour, je m'appelle…, je sais…, je cherche… ». Je la répète 5 fois à voix haute.", "J'écris mon CV sur une page : nom, école, expériences (même à la maison ou à l'église), téléphone."]],
    ["SEMAINE 2, JE CHERCHE", ["Je dis à 10 personnes que je cherche.", "Je visite 3 ateliers ou boutiques le matin, quand il y a peu de clients.", "Je note dans mon cahier : le nom, la date, la réponse."]],
    ["SEMAINE 3, JE PROPOSE", ["Je propose un essai court, d'une journée. On se met d'accord avant sur le travail et les heures.", "Je demande : combien, quels jours, et est-ce que j'apprends un métier ?"]],
    ["SEMAINE 4, JE RELANCE", ["Je retourne voir ceux qui ont dit « peut-être ».", "Je compare les propositions avec ma personne de confiance avant de dire oui."]]],
    ["Ne paie JAMAIS pour avoir un travail.", "Méfie-toi d'un travail à l'étranger promis très vite : c'est un piège connu.", "Ne donne pas ta carte d'identité à garder.", "Si on te demande une faveur sexuelle, pars et parles-en : ce n'est jamais normal."]),
  i("vendre-ses-competences-sans-argent", "Vendre ce que je sais faire", "🧠", 0, "Coiffer, aider aux devoirs, faire des courses, repasser : gagner tes premiers sous sans rien acheter.", ["Un savoir-faire", "Ton sérieux et ton heure", "Des clientes du quartier que tu connais"], [
    ["CHOISIR", ["Je demande à 3 personnes : « Qu'est-ce que je fais bien ? »", "Je choisis UN seul service pour commencer.", "Je demande le prix habituel à 3 personnes et je fixe le mien."]],
    ["ESSAYER", ["Je fais le service à 2 personnes proches, avec un petit prix de lancement.", "Je leur demande : qu'est-ce que je peux améliorer ?"]],
    ["TROUVER DES CLIENTES", ["J'écris un message court : mon service, mon prix, mes jours. Je le partage à 20 contacts.", "Après chaque travail bien fait, je demande : « Tu peux parler de moi à une amie ? »"]],
    ["GRANDIR", ["Je mets de côté une partie de chaque paiement.", "Avec cette épargne, j'achète un premier matériel et j'augmente un peu mon prix."]]],
    ["Travaille chez des personnes que tu connais, et dis toujours à quelqu'un où tu es."]),
  i("aide-aux-devoirs", "Aider des enfants à faire leurs devoirs", "📚", 0, "Tu es à l'aise à l'école ? Accompagne 3 ou 4 enfants du quartier, deux fois par semaine.", ["Tes anciens cahiers", "Un endroit calme et visible, avec un adulte à côté", "L'accord des parents"], [
    ["PRÉPARER", ["Je choisis les classes que je maîtrise vraiment.", "Je parle à 5 parents et je leur demande ce qui est difficile pour leur enfant.", "Je fixe un prix au mois, plus simple qu'un prix à l'heure."]],
    ["TESTER", ["Je commence avec 2 enfants pendant 2 semaines.", "Séance type : 10 min de révision, 30 min de devoirs, 10 min de jeu avec les tables."]],
    ["LANCER", ["Je montre les progrès aux parents : une page par enfant dans mon cahier.", "Je passe à 4 enfants maximum par groupe."]],
    ["GRANDIR", ["Je propose des séances avant les examens.", "J'invite une amie forte dans une autre matière et on partage."]]]),
  i("groupe-epargne-solidaire", "Groupe d'épargne entre femmes (tontine)", "🤝", 500, "Épargner ensemble chaque semaine, puis emprunter à la caisse pour lancer son activité.", ["10 à 25 femmes de confiance", "Une caisse avec plusieurs clés, gardées par des personnes différentes", "Un cahier et une secrétaire", "Une petite somme chaque semaine, par exemple 500 F CFA"], [
    ["FORMER LE GROUPE", ["Je réunis des femmes qui se connaissent et se font confiance.", "On choisit ensemble : une présidente, une secrétaire, une gardienne de la caisse, trois gardiennes de clés."]],
    ["ÉCRIRE LES RÈGLES", ["Combien par semaine ? Quel jour ? Que se passe-t-il en cas d'absence ?", "Combien peut-on emprunter, pour combien de temps, avec quel petit supplément ?", "On décide d'une petite caisse d'entraide pour les coups durs."]],
    ["TENIR LE CYCLE", ["On compte toujours l'argent devant tout le monde.", "La secrétaire lit le total à voix haute à la fin de chaque réunion.", "On fait les premiers prêts petits, pour une activité."]],
    ["PARTAGER", ["À la fin du cycle, on partage l'épargne et les suppléments.", "On discute : qu'est-ce qu'on change pour le prochain cycle ?"]]],
    ["Ne garde pas une grosse somme à la maison : demande comment la déposer sur un compte."], "bien-gerer-son-argent", [CARE]),
  i("vendre-en-ligne-petits-stocks", "Vendre en ligne, sans stock au début", "🛍️", 5000, "Tu montres les produits d'une commerçante sur WhatsApp, tu prends les commandes, tu gagnes une part.", ["Un téléphone qui fait des photos", "Environ 5 000 F CFA pour les données et les premiers trajets", "Une commerçante d'accord pour te réserver des articles"], [
    ["PRÉPARER", ["Je choisis un seul type de produit : foulards, sacs, bijoux, vêtements d'enfant…", "Je me mets d'accord avec une vendeuse du marché sur ma part pour chaque vente.", "Je fais 10 belles photos : lumière du jour, fond uni, téléphone propre."]],
    ["TESTER", ["Je mets 3 produits par jour en statut, avec le prix et « réponds MOI pour réserver ».", "Je note les produits qui reçoivent le plus de messages."]],
    ["LANCER", ["Je fais payer avant ou à la remise, par {momo} ou en espèces.", "Je regroupe les livraisons le même jour, dans un lieu public.", "Je demande à chaque cliente contente une photo ou un petit avis."]],
    ["GRANDIR", ["Avec mes gains, j'achète moi-même les 5 articles qui partent le plus.", "Je suis la formation « Vendre en ligne » dans Wali."]]],
    ["Ne donne jamais un code reçu par SMS.", "Certaines applications demandent 18 ans pour vendre : avant, fais-le avec un adulte."], "vendre-en-ligne-facebook-whatsapp-tiktok"),
  i("vente-nourriture-preparee", "Vendre des plats et des beignets", "🍲", 10000, "Un seul plat très bon, vendu au bon endroit à la bonne heure.", ["Environ 10 000 F CFA pour les premiers ingrédients", "Une marmite, un foyer, des récipients propres avec couvercle", "Une place où il y a du passage : école, marché, chantier"], [
    ["PRÉPARER", ["J'observe pendant 2 jours : qui mange quoi, à quelle heure, à quel prix ?", "Je choisis UN plat que je réussis toujours. Idées d'ici : {local}.", "Je calcule le coût d'une part : ingrédients + charbon + emballage. Je m'aide du calculateur dans « Mon projet »."]],
    ["TESTER", ["Je prépare 15 parts et je fais goûter.", "Je note ce qu'on me dit : trop salé, trop cher, trop petit ?", "Je vends 3 jours de suite au même endroit et à la même heure."]],
    ["LANCER", ["Chaque soir, j'écris mes ventes et mes dépenses.", "Je mets d'abord de côté l'argent des ingrédients de demain, puis mon gain.", "Je garde les clientes fidèles : je retiens leur nom et leur commande."]],
    ["GRANDIR", ["J'ajoute une boisson ou un deuxième plat.", "Je propose des commandes pour les fêtes et les bureaux.", "J'achète en plus grande quantité avec une autre vendeuse pour payer moins cher."]]],
    ["Hygiène : mains lavées au savon, eau propre, plats couverts, restes jetés."], A),
  i("jus-et-boissons", "Faire et vendre des jus frais", "🧃", 12000, "Gingembre, bissap, fruits de saison : une boisson propre, fraîche et jolie se vend bien.", ["Environ 12 000 F CFA : fruits, sucre, bouteilles, glace", "Des bouteilles neuves ou bien lavées et passées à l'eau bouillante", "Une glacière"], [
    ["PRÉPARER", ["Je choisis 2 goûts avec les fruits de saison, les moins chers.", "J'écris ma recette exacte, pour avoir toujours le même goût.", "J'utilise de l'eau bouillie puis refroidie, ou de l'eau potable sûre."]],
    ["TESTER", ["Je fabrique 10 petites bouteilles et je les vends le jour même.", "Je calcule le coût d'une bouteille : fruits, sucre, glace, bouteille."]],
    ["LANCER", ["Je colle une étiquette : nom, goût, date de fabrication.", "Je vends aux heures chaudes, près des écoles et des bureaux.", "Je reprends les bouteilles vides contre une petite réduction."]],
    ["GRANDIR", ["Je propose des packs pour les anniversaires et les mariages.", "Je trouve 2 boutiques qui vendent mes jus dans leur frigo."]]],
    ["Un jus frais se garde peu de temps, même au froid : fabrique chaque jour ce que tu peux vendre."], A),
  i("petit-commerce-quartier", "Petite boutique de quartier", "🛒", 15000, "Vendre près de chez toi ce que tout le monde achète chaque jour.", ["Environ 15 000 F CFA de marchandises", "Une table ou un étal, des sachets", "Un cahier de ventes"], [
    ["PRÉPARER", ["Je demande à 10 voisines ce qu'elles achètent loin et voudraient trouver ici.", "Je compare les prix chez 3 grossistes.", "Je choisis 5 produits qui ne périment pas vite."]],
    ["TESTER", ["J'achète peu de chaque produit.", "Pendant 2 semaines, je note combien j'en vends par jour."]],
    ["LANCER", ["J'arrête les produits qui dorment, j'augmente ceux qui partent.", "Je fais mes comptes chaque soir, 10 minutes.", "Crédit aux clientes : une limite par personne, toujours écrite."]],
    ["GRANDIR", ["J'ajoute un produit nouveau chaque mois.", "J'achète en groupe avec d'autres vendeuses.", "Je propose un petit service en plus : glace, recharge de téléphone, livraison à une voisine."]]], [], A),
  i("bijoux-perles", "Créer des bijoux et accessoires", "📿", 15000, "Bracelets, barrettes, sacs en perles ou en pagne : ta création, ton style.", ["Environ 15 000 F CFA : perles, fil, fermoirs, chutes de pagne", "Des ciseaux et une petite pince", "Une boîte pour ranger"], [
    ["APPRENDRE", ["J'apprends 3 modèles simples avec une amie ou une vidéo.", "Je fais chaque modèle 5 fois, jusqu'à ce qu'il soit bien solide."]],
    ["TESTER", ["Je porte mes bijoux : c'est ma meilleure publicité.", "Je calcule le prix : matériel + mon temps + mon gain."]],
    ["LANCER", ["Je crée une petite collection de 3 couleurs assorties.", "Je prends des commandes personnalisées avec un prénom, et je demande une avance."]],
    ["GRANDIR", ["Je propose des lots pour les mariages et les associations.", "Je dépose des bijoux chez une coiffeuse contre une part sur chaque vente."]]], [], A),
  i("coiffure-tresses", "Coiffure et tresses", "💇🏾‍♀️", 20000, "Une compétence demandée partout, toute l'année.", ["Environ 20 000 F CFA : peignes, fil, mèches, produits", "Une chaise, un miroir, un endroit propre"], [
    ["APPRENDRE", ["Je maîtrise 3 coiffures avant d'en proposer 10.", "Je m'entraîne chez une coiffeuse le samedi."]],
    ["TESTER", ["Je coiffe 5 amies et je note le temps de chaque coiffure.", "Je fixe mes prix selon le temps et les mèches."]],
    ["LANCER", ["Je prends des photos avant / après, avec l'accord de la cliente.", "Je donne des rendez-vous, pour éviter l'attente.", "Je lave peignes et outils entre deux clientes."]],
    ["GRANDIR", ["J'ajoute une spécialité : enfants, mariées, cheveux naturels.", "Je vends aussi des produits : huile, bonnets, élastiques."]]],
    ["Ne serre pas trop les tresses : cela abîme les cheveux et la peau du crâne."]),
  i("maquillage-ongles", "Maquillage et ongles", "💅🏾", 25000, "Mariages, baptêmes, remises de diplômes : les occasions ne manquent pas.", ["Environ 25 000 F CFA : fond de teint de plusieurs teintes, pinceaux, vernis, coton", "Un miroir et de la lumière"], [
    ["APPRENDRE", ["Je m'exerce sur 5 couleurs de peau différentes.", "J'apprends un maquillage de jour et un de fête."]],
    ["TESTER", ["Je maquille 3 amies pour une fête et je demande la permission de prendre des photos."]],
    ["LANCER", ["Je propose un tarif « mariée » et un tarif « amies de la mariée ».", "Je demande une avance pour bloquer la date.", "Je demande toujours : as-tu des allergies ?"]],
    ["GRANDIR", ["Je m'associe avec une coiffeuse et une couturière.", "Je propose des petits cours de maquillage à 4 filles."]]],
    ["Hygiène : pinceaux lavés après chaque cliente, jamais de mascara partagé.", "Refuse les produits qui éclaircissent la peau : ils peuvent être dangereux."]),
  i("credit-telephone-mobile-money", "Crédit téléphone et accessoires", "📱", 25000, "Recharges, écouteurs, câbles : un petit service très demandé.", ["Environ 25 000 F CFA pour le crédit à vendre", "Un téléphone chargé", "Un endroit sûr et passant"], [
    ["PRÉPARER", ["Je demande à {momo} ou à un grossiste les conditions pour devenir revendeuse : papiers, âge, dépôt.", "Je choisis une place éclairée, près d'autres commerçantes."]],
    ["TESTER", ["Je commence avec un petit stock de crédit pendant 2 semaines.", "Je note chaque vente et ma commission."]],
    ["LANCER", ["J'ajoute 3 accessoires qui partent bien.", "Je fais répéter le numéro à la cliente avant d'envoyer."]],
    ["GRANDIR", ["Je propose la recharge de batterie.", "Si je remplis les conditions, je demande à devenir point {momo}."]]],
    ["Ne donne jamais ton code secret, même à quelqu'un qui dit travailler pour l'opérateur.", "Ne garde pas beaucoup d'argent sur toi le soir."], "initiation-telephone-informatique"),
  i("maraichage-petit-jardin", "Petit jardin de légumes", "🥬", 20000, "Des feuilles et légumes à récolte rapide, vendus frais dans le quartier.", ["Environ 20 000 F CFA : semences, outils, arrosoir", "Un petit terrain ou des sacs de terre, et de l'eau proche"], [
    ["PRÉPARER", ["Je demande à une maraîchère ce qui pousse le mieux en cette saison.", "Je choisis 2 légumes qui se récoltent vite.", "Je me mets d'accord par écrit pour le terrain."]],
    ["TESTER", ["Je plante 2 petites planches seulement.", "J'arrose tôt le matin ou le soir et je note les dates."]],
    ["LANCER", ["Je sème un peu chaque semaine pour récolter chaque semaine.", "Je vends en bottes fraîches le matin.", "Je prépare du compost avec les épluchures."]],
    ["GRANDIR", ["Je propose des paniers de la semaine à 5 familles ou à un petit restaurant.", "Je garde des graines et j'agrandis d'une planche."]]],
    ["Évite les produits chimiques sans conseil d'un agent agricole : ils peuvent t'empoisonner."], A),
  i("transformation-produits-locaux", "Transformer les produits d'ici", "🥜", 30000, "Acheter en saison, transformer, vendre plus cher hors saison.", ["Environ 30 000 F CFA : produits, sachets, étiquettes", "Un espace propre et sec", "Un tamis, des bassines, un séchoir couvert"], [
    ["PRÉPARER", ["Je choisis un produit d'ici. Idées : {local}.", "J'apprends la technique avec une femme qui la connaît : sécher, griller, moudre, mettre en pot.", "Je regarde le prix du produit brut et du produit transformé."]],
    ["TESTER", ["Je fais un petit lot et je le garde 2 semaines pour voir s'il reste bon.", "Je le fais goûter à 10 personnes."]],
    ["LANCER", ["J'emballe proprement avec le nom, le poids et la date.", "Je vends à 3 boutiques et à mes contacts."]],
    ["GRANDIR", ["J'achète en saison, quand c'est moins cher.", "Je monte un petit groupe pour partager le moulin et le transport.", "Je me renseigne sur l'autorisation de vente des aliments."]]],
    ["Un produit mal séché moisit et rend malade : au moindre doute, ne le vends pas."], A),
  i("fabrication-savon", "Fabriquer du savon", "🧼", 35000, "Un produit utile chaque jour. À apprendre d'abord avec une personne formée.", ["Environ 35 000 F CFA : huiles, soude, moules, protections", "Des gants, des lunettes, un endroit aéré", "Une formatrice"], [
    ["APPRENDRE", ["Je suis une formation pratique : la soude brûle la peau et les yeux.", "Je fabrique 2 lots avec la formatrice à côté de moi."]],
    ["TESTER", ["Je laisse sécher le savon le temps indiqué par la formatrice.", "Je le donne à essayer à 5 familles."]],
    ["LANCER", ["Je calcule le coût d'un savon, emballage compris.", "Je vends par lots de 3, avec une étiquette."]],
    ["GRANDIR", ["Je propose un savon liquide, ou un parfum d'ici.", "Je vends aux écoles, restaurants et salons."]]],
    ["Soude : toujours des gants et des lunettes, jamais près des enfants. En cas de brûlure, rince longtemps à l'eau et va au centre de santé."], A),
  i("serviettes-lavables", "Coudre des serviettes lavables", "🩷", 30000, "Un produit utile aux filles, facile à vendre dans les écoles et les associations.", ["Environ 30 000 F CFA : coton, tissu absorbant, tissu imperméable, boutons-pression", "Une machine, ou une couturière partenaire"], [
    ["PRÉPARER", ["J'apprends le patron avec une couturière ou une association.", "Je choisis des tissus en coton qui se lavent bien et sèchent vite."]],
    ["TESTER", ["Je couds 5 modèles et je les fais essayer.", "Je demande : ça fuit ? ça gratte ? ça tient ?"]],
    ["LANCER", ["Je prépare un kit : 3 serviettes, une pochette, une notice de lavage.", "Je présente le kit à une école, un centre de santé, une association de femmes."]],
    ["GRANDIR", ["Je forme 2 filles et on coud ensemble.", "Je cherche une commande d'ONG : elles en achètent parfois en quantité."]]],
    ["Hygiène : laver au savon, sécher complètement au soleil, ne jamais prêter."], A),
  i("petit-elevage", "Petit élevage de poules", "🐔", 50000, "Des œufs et des poulets à vendre, en commençant avec quelques bêtes.", ["Environ 50 000 F CFA : poussins, abri, nourriture", "Un endroit fermé, de l'eau propre", "Un conseiller d'élevage"], [
    ["PRÉPARER", ["Je visite un petit élevage et je pose mes questions.", "Je construis un abri sec, aéré et bien fermé la nuit.", "Je demande quels vaccins sont nécessaires, et quand."]],
    ["TESTER", ["Je commence avec 5 à 10 poules.", "Je note chaque jour : œufs, nourriture, maladies."]],
    ["LANCER", ["Je vends les œufs à des clientes régulières, chaque semaine.", "Je réserve les poulets pour les périodes de fêtes."]],
    ["GRANDIR", ["J'agrandis seulement quand le premier groupe rapporte.", "Je vends le fumier aux maraîchères."]]],
    ["Lave-toi les mains après chaque contact. Beaucoup de bêtes mortes d'un coup : préviens l'agent d'élevage et ne les mange pas."], A),
  i("couture-retouches", "Couture et retouches", "🧵", 75000, "Des ourlets d'abord, puis des uniformes et des tenues de fête.", ["Environ 75 000 F CFA pour une machine d'occasion, fil, aiguilles, ciseaux", "Un apprentissage"], [
    ["APPRENDRE", ["Je trouve un atelier et j'apprends : prendre les mesures, couper, coudre droit.", "Avant d'acheter une machine, j'en loue une ou je travaille dans l'atelier."]],
    ["TESTER", ["Je fais 10 retouches : ourlets, fermetures, boutons.", "Je note le temps et je fixe mes prix."]],
    ["LANCER", ["Je demande toujours une avance pour le tissu.", "Je donne une date et je la respecte.", "Je note les mesures de chaque cliente dans mon cahier."]],
    ["GRANDIR", ["Je propose des uniformes avant la rentrée.", "J'utilise les chutes pour des trousses et des bandeaux.", "J'achète ma machine avec mon épargne ou ma tontine."]]], [], A),
];
