// Banque du quiz de culture : questions à 4 choix. Le même fichier existe côté serveur (il corrige).
// Une ligne = emoji | thème | question | bonne réponse | 3 mauvaises réponses | explication
const EASY = `
🇨🇫|Notre pays|Quelle est la capitale de la Centrafrique ?|Bangui|Bambari|Bouar|Berbérati|Bangui est au bord de la rivière Oubangui.
🗣️|Notre pays|Quelle langue nationale parle-t-on presque partout en Centrafrique ?|Le sängö|Le lingala|Le swahili|Le haoussa|Le sängö et le français sont les deux langues officielles.
💶|Notre pays|Avec quelle monnaie paie-t-on en Centrafrique ?|Le franc CFA|L'euro|Le naira|Le dollar|C'est le franc CFA d'Afrique centrale.
🌿|Notre pays|Avec quelle plante fait-on le gozo ?|Le manioc|Le blé|Le riz|Le mil|Le manioc est l'aliment de base du pays.
🎉|Notre pays|Que fête-t-on le 13 août en Centrafrique ?|L'indépendance|La fête du travail|La nouvelle année|La fête des mères|Le pays est indépendant depuis le 13 août 1960.
🧼|Santé|Que faut-il ajouter à l'eau pour bien enlever les microbes des mains ?|Du savon|Du sel|Du sucre|De l'huile|Le savon décolle les microbes de la peau.
🦟|Santé|Quel animal transmet le paludisme ?|Le moustique|La mouche|Le chien|La souris|Il pique surtout du soir au matin.
🛏️|Santé|Qu'est-ce qui protège le mieux des moustiques la nuit ?|Une moustiquaire imprégnée|Une couverture épaisse|Une lampe allumée|Un coussin|Dors dessous toutes les nuits, même en saison sèche.
🦷|Santé|Combien de fois par jour faut-il se brosser les dents ?|2 fois|1 fois par semaine|10 fois|Jamais|Le matin et le soir avant de dormir.
💧|Santé|Quelle eau peut-on boire sans danger ?|L'eau bouillie ou traitée|L'eau du marigot|L'eau de pluie restée dehors|L'eau trouble|Bouillir l'eau tue les microbes.
🌡️|Santé|Tu as une forte fièvre. Où vas-tu ?|Au centre de santé|Au marché|À l'école|Au stade|La fièvre peut être le paludisme : il faut un test vite.
🩸|Santé|Les règles, c'est…|Un phénomène normal du corps|Une maladie|Une punition|Une blessure|Il n'y a aucune honte à avoir.
👃|Corps|Avec quoi sent-on les odeurs ?|Le nez|Les oreilles|Les mains|Les pieds|Le nez est l'organe de l'odorat.
👂|Corps|Combien de sens avons-nous ?|5|2|8|12|La vue, l'ouïe, l'odorat, le goût et le toucher.
❤️|Corps|Quel organe fait circuler le sang ?|Le cœur|L'estomac|Le nez|Le genou|Il bat environ 100 000 fois par jour.
🫁|Corps|Avec quoi respire-t-on ?|Les poumons|Le foie|Les os|Les dents|Ils prennent l'oxygène de l'air.
🌍|Afrique|Sur quel continent est la Centrafrique ?|L'Afrique|L'Asie|L'Europe|L'Amérique|Elle est au centre du continent, d'où son nom !
🐘|Nature|Quel est le plus gros animal terrestre ?|L'éléphant|Le lion|La girafe|Le buffle|Un éléphant d'Afrique peut peser 6 tonnes.
🦒|Nature|Quel animal a le plus long cou ?|La girafe|Le zèbre|L'éléphant|Le crocodile|Son cou mesure près de 2 mètres.
🐝|Nature|Quel insecte fabrique le miel ?|L'abeille|La fourmi|Le papillon|Le moustique|Elle le fait avec le nectar des fleurs.
🐣|Nature|Quel animal pond des œufs ?|La poule|La chèvre|Le chat|La vache|Le poussin sort après environ 21 jours.
🌱|Nature|De quoi une plante a-t-elle besoin pour pousser ?|D'eau et de lumière|De viande|De savon|De musique|Et aussi d'air et d'un bon sol.
🐟|Nature|Avec quoi un poisson respire-t-il dans l'eau ?|Ses branchies|Ses écailles|Ses yeux|Sa queue|Elles prennent l'oxygène dissous dans l'eau.
☀️|Sciences|Dans quelle direction le soleil se lève-t-il ?|L'est|L'ouest|Le nord|Le sud|Et il se couche à l'ouest.
🧊|Sciences|Que devient l'eau quand elle gèle ?|De la glace|De la vapeur|Du sel|Du sable|L'eau gèle à 0 degré.
♨️|Sciences|À quelle température l'eau bout-elle ?|100 degrés|10 degrés|37 degrés|500 degrés|Au niveau de la mer. Elle devient alors de la vapeur.
🌈|Sciences|Quelles couleurs faut-il mélanger pour avoir du vert ?|Bleu et jaune|Rouge et blanc|Noir et rose|Rouge et bleu|Essaie avec de la peinture !
🌙|Sciences|Qu'est-ce qui tourne autour de la Terre ?|La Lune|Le Soleil|Mars|Les nuages|Elle en fait le tour en 27 jours environ.
⏰|Maths|Combien y a-t-il de minutes dans une heure ?|60|100|24|30|Et 60 secondes dans une minute.
📅|Maths|Combien y a-t-il de mois dans une année ?|12|10|7|30|De janvier à décembre.
🔢|Maths|Combien font 7 + 8 ?|15|14|16|78|7 + 7 = 14, plus 1 = 15.
🟦|Maths|Combien de côtés a un carré ?|4|3|5|6|Et ses 4 côtés sont égaux.
✖️|Maths|Combien font 5 × 6 ?|30|11|25|56|5 groupes de 6.
➗|Maths|On partage 12 mangues entre 3 sœurs. Combien chacune ?|4|3|6|9|12 ÷ 3 = 4.
💰|Argent|Mettre un peu d'argent de côté, ça s'appelle…|Épargner|Dépenser|Emprunter|Vendre|Même 100 F par jour, ça compte.
🤝|Argent|Un groupe où chacune cotise et reçoit à son tour, c'est…|Une tontine|Une banque|Un impôt|Une facture|On s'entraide pour faire de plus gros achats.
🏷️|Argent|Que veut dire « marchander » ?|Discuter le prix|Voler|Donner|Compter|On cherche un prix juste pour les deux.
📱|Téléphone|À qui donnes-tu ton code secret Mobile Money ?|À personne|À ta voisine|À un agent qui appelle|À tes amis|Un vrai agent ne demande jamais ton code.
🔐|Téléphone|Quel est le meilleur code secret ?|Un code que toi seule connais|1234|0000|Ton prénom|Évite aussi ta date de naissance.
🎒|École|Où emprunte-t-on des livres ?|À la bibliothèque|À la pharmacie|À la boulangerie|Au garage|Souvent, c'est gratuit pour les élèves.
📚|École|Comment s'appelle l'ensemble des lettres de A à Z ?|L'alphabet|Le calendrier|La grammaire|L'addition|Il y a 26 lettres en français.
✍️|École|Quel est le pluriel de « cheval » ?|Chevaux|Chevals|Chevales|Chevaus|Les mots en -al font souvent -aux.
📖|École|Quel est le contraire de « grand » ?|Petit|Haut|Long|Fort|Un contraire a le sens opposé.
👗|Mode|Avec quoi coud-on un tissu ?|Une aiguille et du fil|Un marteau|Une cuillère|Un stylo|Ou avec une machine à coudre.
📏|Mode|Avec quoi prend-on les mesures d'une cliente ?|Un mètre ruban|Une balance|Une montre|Un thermomètre|Poitrine, taille, hanches, longueur.
🍌|Cuisine|Quel fruit est jaune et long ?|La banane|La mangue verte|La pastèque|L'avocat|Elle donne vite de l'énergie.
🥜|Cuisine|Avec quoi fait-on la pâte d'arachide ?|Des cacahuètes|Du maïs|Des œufs|Du poisson|On grille les arachides puis on les écrase.
🍲|Cuisine|Comment s'appellent les feuilles de manioc cuisinées en Centrafrique ?|Le ngunza|Le couscous|Le pain|Le yaourt|Souvent préparé avec de la pâte d'arachide.
🥚|Cuisine|Quel aliment est riche en protéines ?|L'œuf|Le sucre|Le soda|Le bonbon|Les protéines aident à grandir.
⚽|Sport|Combien de joueuses y a-t-il dans une équipe de football ?|11|5|7|15|10 joueuses de champ et 1 gardienne.
🏀|Sport|Dans quel sport marque-t-on un panier ?|Le basket|Le football|La natation|La boxe|La Centrafrique a été championne d'Afrique de basket !
💃|Culture|Avec quoi fait-on souvent la musique traditionnelle ?|Des tambours|Des téléphones|Des voitures|Des casseroles neuves|Et aussi le balafon, la sanza, les voix…
🙅‍♀️|Droits|Quelqu'un veut te toucher et tu ne veux pas. Que peux-tu dire ?|Non|Merci|Rien du tout|Pardon|Ton corps t'appartient. Parles-en à une adulte de confiance.
👧|Droits|Qui a le droit d'aller à l'école ?|Toutes les filles et tous les garçons|Seulement les garçons|Seulement les riches|Seulement les aînés|C'est un droit de tous les enfants.
🚦|Vie|De quelle couleur est le feu quand on doit s'arrêter ?|Rouge|Vert|Bleu|Blanc|Vert veut dire : on peut passer.
♻️|Nature|Où jette-t-on une serviette hygiénique jetable ?|À la poubelle, bien emballée|Dans la rivière|Dans les toilettes|Dans la cour|Dans les toilettes, elle bouche tout.
`;
const MEDIUM = `
🏛️|Notre pays|Qui est considéré comme le père fondateur de la Centrafrique ?|Barthélemy Boganda|Nelson Mandela|Kwame Nkrumah|Patrice Lumumba|Il a donné son nom au pays et créé son drapeau.
🎖️|Notre pays|Quelle est la devise de la Centrafrique ?|Unité, Dignité, Travail|Paix, Travail, Patrie|Liberté, Égalité, Fraternité|Union, Force, Progrès|Elle est écrite sur les armoiries du pays.
🎵|Notre pays|Comment s'appelle l'hymne national centrafricain ?|La Renaissance|La Marseillaise|L'Abidjanaise|La Congolaise|Les paroles sont de Barthélemy Boganda.
🌊|Notre pays|Près de quelle ville sont de célèbres chutes d'eau ?|Boali|Birao|Obo|Bouar|Les chutes de Boali sont à environ 100 km de Bangui.
🗿|Notre pays|Quelle ville est connue pour ses mégalithes, de grandes pierres dressées ?|Bouar|Bangui|Mbaïki|Bria|Certaines ont plus de 2 000 ans.
🦍|Notre pays|Dans quel parc peut-on voir des gorilles et des éléphants de forêt ?|Dzanga-Sangha|Serengeti|Kruger|Virunga|Il est tout au sud-ouest du pays.
📅|Notre pays|Que fête-t-on le 1er décembre en Centrafrique ?|La proclamation de la République|L'indépendance|Noël|La fête du travail|La République a été proclamée le 1er décembre 1958.
👩🏾‍⚖️|Notre pays|Qui a été la première femme chef de l'État en Centrafrique ?|Catherine Samba-Panza|Ellen Johnson Sirleaf|Joyce Banda|Wangari Maathai|Elle a dirigé la transition de 2014 à 2016.
🗺️|Notre pays|Quel pays est au nord de la Centrafrique ?|Le Tchad|Le Cameroun|Le Congo|Le Gabon|Le Cameroun est à l'ouest.
🗺️|Notre pays|Quel pays est de l'autre côté de l'Oubangui, face à Bangui ?|La RD Congo|Le Tchad|Le Cameroun|Le Soudan|La ville en face s'appelle Zongo.
🌍|Afrique|Quel est le plus grand pays d'Afrique par sa surface ?|L'Algérie|Le Nigeria|L'Égypte|Le Kenya|Elle fait près de 2,4 millions de km².
👥|Afrique|Quel pays d'Afrique a le plus d'habitants ?|Le Nigeria|Le Gabon|Le Tchad|Le Botswana|Plus de 200 millions de personnes.
🏙️|Afrique|Quelle est la capitale du Cameroun ?|Yaoundé|Douala|Garoua|Libreville|Douala est plus peuplée, mais ce n'est pas la capitale.
🏙️|Afrique|Quelle est la capitale du Sénégal ?|Dakar|Bamako|Abidjan|Lomé|Elle est tout à l'ouest de l'Afrique.
🏙️|Afrique|Quelle est la capitale du Tchad ?|N'Djamena|Niamey|Khartoum|Bangui|Elle est au bord du fleuve Chari.
🔺|Afrique|Dans quel pays sont les grandes pyramides de Gizeh ?|L'Égypte|Le Maroc|Le Mali|L'Éthiopie|Elles ont environ 4 500 ans.
✊|Afrique|Qui a passé 27 ans en prison puis est devenu président de l'Afrique du Sud ?|Nelson Mandela|Thomas Sankara|Desmond Tutu|Julius Nyerere|Il a lutté contre l'apartheid.
🌳|Afrique|Quelle Kényane a reçu le prix Nobel de la paix pour avoir planté des arbres ?|Wangari Maathai|Miriam Makeba|Leymah Gbowee|Angélique Kidjo|Lis son histoire dans la rubrique Histoires.
🩸|Santé|En général, combien de jours durent les règles ?|2 à 7 jours|1 heure|15 à 20 jours|Un mois|Si elles durent plus de 7 jours, parle à une sage-femme.
🌸|Santé|Vers quel moment du cycle l'ovulation arrive-t-elle ?|Environ 14 jours avant les règles suivantes|Le premier jour des règles|Le dernier jour des règles|Toujours le 20 du mois|C'est une estimation : elle change d'une fille à l'autre.
🧷|Santé|Tous les combien de temps change-t-on une serviette ?|Toutes les 4 à 6 heures environ|Une fois par jour|Tous les 3 jours|Une fois par semaine|Et plus souvent si le flux est abondant.
🛡️|Santé|Qu'est-ce qui protège à la fois d'une grossesse et du VIH ?|Le préservatif|La pilule|Se laver après|Le calendrier|C'est le seul qui protège des deux.
🧪|Santé|Comment savoir si on a le VIH ?|En faisant un test|En regardant la personne|Avec un thermomètre|En goûtant|Une personne peut avoir le VIH sans aucun signe.
🤗|Santé|Comment le VIH ne se transmet-il PAS ?|En se serrant la main|Par des rapports non protégés|Par du sang contaminé|De la mère à l'enfant sans traitement|On peut manger, jouer et s'embrasser sans danger.
🥬|Santé|Quel manque provoque souvent l'anémie ?|Le fer|Le sucre|Le sel|L'huile|Feuilles vertes, haricots et viande en contiennent.
🧂|Santé|Contre la diarrhée, que donne-t-on pour éviter la déshydratation ?|Une solution de réhydratation orale (SRO)|Du café|De l'alcool|Rien à boire|On en trouve en sachets au centre de santé.
🤱|Santé|Jusqu'à quel âge le lait maternel suffit-il seul au bébé ?|6 mois|1 semaine|2 mois|3 ans|C'est la recommandation de l'OMS.
🤰|Santé|Quel est le signe le plus fréquent d'une grossesse ?|Un retard de règles|Un mal de dents|Une peau sèche|Un rhume|Un test permet d'en être sûre.
🧠|Santé|Une amie est triste depuis des semaines. Que fais-tu ?|Je l'écoute et je l'aide à parler à quelqu'un|Je me moque|Je l'évite|Je raconte à tout le monde|La tristesse qui dure se soigne.
😴|Santé|Combien d'heures une adolescente doit-elle dormir ?|8 à 10 heures|3 à 4 heures|5 heures|15 heures|Le sommeil aide à grandir et à apprendre.
🦴|Corps|Combien d'os a une adulte ?|206|50|1 000|12|Les bébés en ont plus : certains se soudent.
🧠|Corps|Quel organe commande tout le corps ?|Le cerveau|Le foie|Le rein|La peau|Il envoie des messages par les nerfs.
🧴|Corps|Quel est le plus grand organe du corps ?|La peau|Le cœur|Le foie|L'œil|Elle nous protège des microbes et du soleil.
🌬️|Sciences|Quel gaz respirons-nous pour vivre ?|L'oxygène|Le gaz carbonique|L'hélium|Le butane|Les plantes en fabriquent.
🪐|Sciences|Combien de planètes tournent autour du Soleil ?|8|5|12|100|La Terre est la troisième.
🧲|Sciences|Quel objet attire le fer ?|Un aimant|Un miroir|Une bougie|Une éponge|Il a un pôle nord et un pôle sud.
⚡|Sciences|Quel matériau laisse passer l'électricité ?|Le cuivre|Le bois sec|Le plastique|Le verre|C'est pour cela que les fils sont en cuivre.
🌧️|Sciences|D'où vient la pluie ?|Des nuages, formés de vapeur d'eau|De la Lune|Des étoiles|Du vent seul|L'eau s'évapore, forme des nuages, puis retombe.
☔|Nature|Qu'est-ce qui empêche la terre de partir avec la pluie ?|Les racines des arbres|Le sable|Le plastique|Le feu de brousse|Planter des arbres protège les champs.
🐛|Nature|En quoi se transforme la chenille ?|En papillon|En abeille|En fourmi|En ver de terre|Certaines chenilles se mangent, et sont très nourrissantes !
🦇|Nature|Quel mammifère sait vraiment voler ?|La chauve-souris|L'autruche|L'écureuil|Le singe|L'autruche est un oiseau, mais elle ne vole pas.
🧾|Argent|Comment calcule-t-on un bénéfice ?|Ventes moins dépenses|Ventes plus dépenses|Dépenses fois deux|Prix fois quantité|C'est ce qui te reste vraiment.
📒|Argent|À quoi sert un cahier de comptes ?|À noter ce qui entre et ce qui sort|À dessiner|À écrire des lettres|À payer les impôts|Sans cahier, on ne sait pas si on gagne.
🏦|Argent|Emprunter 10 000 F et rendre 11 000 F : les 1 000 F s'appellent…|Les intérêts|Le bénéfice|Le salaire|Le cadeau|Demande toujours combien tu devras rendre en tout.
🎣|Téléphone|« Tu as gagné ! Envoie 2 000 F pour recevoir ton lot. » C'est…|Une arnaque|Un vrai cadeau|Une loterie sérieuse|Un message de l'école|On ne paie jamais pour recevoir un gain.
📸|Téléphone|Un garçon te demande une photo intime. Que risques-tu si tu l'envoies ?|Qu'elle soit partagée sans ton accord|Rien du tout|De gagner de l'argent|De casser ton téléphone|Tu as le droit de dire non. Et si c'est déjà fait, ce n'est pas ta faute : demande de l'aide.
⚖️|Droits|Que veut dire « consentement » ?|Un oui libre, qu'on peut retirer|Se taire|Obéir|Avoir peur de dire non|Se taire n'est pas dire oui.
💍|Droits|Selon la Convention des droits de l'enfant, jusqu'à quel âge est-on un enfant ?|18 ans|10 ans|12 ans|15 ans|Tous les moins de 18 ans doivent être protégés.
📜|Droits|Quel document prouve ton nom, ton âge et ta nationalité ?|L'acte de naissance|Le cahier d'école|La carte SIM|Une photo|Il est demandé pour l'école et les examens.
🗳️|Droits|Choisir ses dirigeants avec un bulletin, c'est…|Voter|Juger|Chanter|Acheter|Les femmes et les hommes ont le même droit de vote.
✖️|Maths|Combien font 9 × 7 ?|63|56|72|16|10 × 7 = 70, moins 7 = 63.
📐|Maths|Combien font 10 % de 5 000 F ?|500 F|50 F|1 000 F|5 010 F|10 %, c'est diviser par 10.
⏳|Maths|Un trajet part à 8 h 45 et dure 30 minutes. Il arrive à…|9 h 15|9 h 00|8 h 75|9 h 30|15 minutes jusqu'à 9 h, puis encore 15.
✍️|École|Quel mot est un verbe ?|Courir|Maison|Rapide|Bleu|Un verbe dit ce qu'on fait.
📖|École|Quelle phrase est bien écrite ?|Elles sont parties|Elles sont partis|Elles est parties|Elles son parties|Avec « être », le participe s'accorde.
🧵|Mode|Comment s'appelle la petite partie de tissu laissée après la couture ?|La marge de couture|Le bouton|Le col|La poche|On laisse souvent 1 à 2 cm.
🏀|Sport|Combien de fois la Centrafrique a-t-elle gagné le championnat d'Afrique masculin de basket ?|2 fois|Jamais|5 fois|10 fois|En 1974 à Bangui, puis en 1987.
🥁|Culture|Quelle Sud-Africaine était surnommée « Mama Africa » ?|Miriam Makeba|Cesária Évora|Oumou Sangaré|Brenda Fassie|Elle chantait contre l'apartheid.
`;
const HARD = `
🇨🇫|Notre pays|Avant l'indépendance, comment s'appelait la Centrafrique ?|L'Oubangui-Chari|La Haute-Volta|Le Dahomey|La Gold Coast|La Haute-Volta est l'ancien nom du Burkina Faso.
🌊|Notre pays|Dans quel grand fleuve se jette l'Oubangui ?|Le Congo|Le Nil|Le Niger|Le Zambèze|L'Oubangui est son principal affluent au nord.
🗺️|Notre pays|Quelle est environ la surface de la Centrafrique ?|623 000 km²|23 000 km²|100 000 km²|2 000 000 km²|C'est un peu plus grand que la France métropolitaine.
🏳️|Notre pays|Quelle bande verticale traverse le drapeau centrafricain ?|Une bande rouge|Une bande noire|Une bande orange|Une bande verte|Elle relie les quatre bandes horizontales : bleue, blanche, verte et jaune.
🎶|Notre pays|Quel chant centrafricain est reconnu par l'UNESCO ?|Les chants polyphoniques des Aka|Le reggae|La rumba|L'opéra|Le peuple Aka vit dans la forêt du sud-ouest.
🏛️|Afrique|Dans quelle ville est le siège de l'Union africaine ?|Addis-Abeba|Nairobi|Dakar|Le Caire|C'est la capitale de l'Éthiopie.
🎓|Afrique|Quelle ville du Mali était un grand centre de savoir au Moyen Âge ?|Tombouctou|Mopti|Kayes|Gao-la-Neuve|On y garde encore des milliers de manuscrits.
👸|Afrique|Dans quel pays actuel Nzinga a-t-elle été reine ?|L'Angola|Le Ghana|Le Kenya|Le Bénin|Elle a tenu tête aux Portugais au 17e siècle.
🛡️|Afrique|Quelle reine a mené les Ashanti contre les Britanniques en 1900 ?|Yaa Asantewaa|Cléopâtre|Nzinga|Amina de Zaria|C'était dans l'actuel Ghana.
🕊️|Afrique|Qui a été la première femme élue présidente en Afrique ?|Ellen Johnson Sirleaf|Joyce Banda|Catherine Samba-Panza|Samia Suluhu|Au Liberia, en 2005.
🏝️|Afrique|Quelle est la plus grande île d'Afrique ?|Madagascar|Zanzibar|Maurice|Gorée|C'est la 4e plus grande île du monde.
💧|Afrique|Quel est le plus grand lac d'Afrique ?|Le lac Victoria|Le lac Tchad|Le lac Malawi|Le lac Kivu|Partagé entre l'Ouganda, le Kenya et la Tanzanie.
🗣️|Afrique|Combien de langues environ parle-t-on en Afrique ?|Environ 2 000|Environ 50|Environ 200|Environ 20 000|C'est à peu près un tiers des langues du monde.
🌐|Le monde|Quelle est la plus petite des sept grandes régions appelées continents ?|L'Océanie|L'Europe|L'Afrique|L'Asie|L'Asie est la plus grande.
🏔️|Le monde|Quel est le plus haut sommet du monde ?|L'Everest|Le Kilimandjaro|Le mont Blanc|Le mont Cameroun|8 849 mètres, en Asie.
🗽|Le monde|Dans quel pays est la ville de New York ?|Les États-Unis|Le Canada|Le Royaume-Uni|L'Australie|La capitale du pays est Washington.
🏙️|Le monde|Quelle est la capitale du Canada ?|Ottawa|Toronto|Montréal|Vancouver|Toronto est la plus grande ville, mais pas la capitale.
🏙️|Le monde|Quelle est la capitale de l'Australie ?|Canberra|Sydney|Melbourne|Perth|Beaucoup pensent que c'est Sydney !
🔬|Sciences|Quelle scientifique a reçu deux prix Nobel ?|Marie Curie|Rosalind Franklin|Ada Lovelace|Jane Goodall|En physique (1903) et en chimie (1911).
🚀|Sciences|Quelle mathématicienne a calculé des trajets de fusées pour la NASA ?|Katherine Johnson|Marie Curie|Rosa Parks|Mae Jemison|Ses calculs ont servi au premier vol américain autour de la Terre.
💻|Sciences|Qui a écrit ce qu'on considère comme le premier programme informatique ?|Ada Lovelace|Bill Gates|Marie Curie|Steve Jobs|Au 19e siècle, bien avant les ordinateurs !
⚛️|Sciences|Quelle est la formule de l'eau ?|H₂O|CO₂|O₂|NaCl|2 atomes d'hydrogène et 1 d'oxygène.
🧬|Sciences|Où se trouve l'ADN dans une cellule ?|Surtout dans le noyau|Dans la membrane|Dans l'eau autour|Dans les os seulement|Il contient les instructions du corps.
🔊|Sciences|Qu'est-ce qui va le plus vite ?|La lumière|Le son|Un avion|Le vent|C'est pour cela qu'on voit l'éclair avant d'entendre le tonnerre.
🌡️|Sciences|Quelle est la température normale du corps ?|Environ 37 degrés|Environ 30 degrés|Environ 42 degrés|Environ 25 degrés|À partir de 38 degrés, on parle de fièvre.
🌍|Sciences|Qu'est-ce qui cause les saisons ?|L'inclinaison de la Terre|La distance de la Lune|Le vent|Les nuages|L'hémisphère penché vers le Soleil a l'été.
🫀|Corps|Quels vaisseaux ramènent le sang vers le cœur ?|Les veines|Les artères|Les nerfs|Les tendons|Les artères, elles, partent du cœur.
🩸|Corps|Quel organe filtre le sang et fabrique l'urine ?|Les reins|Le cœur|L'estomac|Les poumons|Boire de l'eau les aide à travailler.
🍽️|Corps|Dans quel organe la plus grande partie des aliments est-elle absorbée ?|L'intestin grêle|La bouche|L'estomac|Le foie|Déplié, il mesure environ 6 mètres !
👁️|Corps|Quelle partie de l'œil laisse entrer la lumière ?|La pupille|Le cil|La paupière|Le sourcil|Elle s'agrandit dans le noir.
🌸|Corps|Où l'ovule est-il libéré ?|Par un ovaire|Par l'estomac|Par la vessie|Par le nombril|Il rejoint ensuite une trompe.
🌸|Corps|Où le bébé grandit-il pendant la grossesse ?|Dans l'utérus|Dans l'estomac|Dans l'ovaire|Dans l'intestin|L'utérus grandit avec lui.
💊|Santé|Contre quoi les antibiotiques sont-ils efficaces ?|Les bactéries|Les virus comme la grippe|La fatigue|Les moustiques|Pris sans raison, ils deviennent moins efficaces.
💊|Santé|Que faire d'un traitement antibiotique quand on se sent mieux ?|Le finir comme on te l'a prescrit|L'arrêter|Le donner à une amie|Doubler la dose|Sinon, la maladie peut revenir plus forte.
⏱️|Santé|Après un rapport sans protection, jusqu'à quand la contraception d'urgence peut-elle agir ?|5 jours|1 mois|3 semaines|1 an|Plus c'est tôt, mieux ça marche (OMS).
⏱️|Santé|Après un risque de VIH, le traitement d'urgence doit commencer avant…|72 heures|1 mois|2 semaines|6 mois|Va vite au centre de santé.
💉|Santé|Contre quel cancer le vaccin HPV protège-t-il surtout ?|Le cancer du col de l'utérus|Le cancer de la peau|Le cancer du poumon|Le cancer des os|Il est surtout proposé aux filles de 9 à 14 ans.
🩺|Santé|Combien de visites de grossesse au minimum recommande l'OMS ?|8|1|2|20|La première, si possible avant 3 mois.
🧪|Santé|Une personne vivant avec le VIH qui prend bien son traitement peut…|Vivre longtemps et en bonne santé|Ne plus jamais travailler|Le donner en parlant|Guérir en une semaine|Avec une charge virale indétectable, elle ne le transmet pas par voie sexuelle.
😰|Santé|Règles très douloureuses qui t'empêchent d'aller à l'école : c'est…|Une raison d'aller consulter|Toujours normal|Une punition|Imaginaire|Une maladie comme l'endométriose peut en être la cause.
📊|Argent|Tu vends 20 beignets à 50 F. Ils t'ont coûté 600 F. Ton bénéfice ?|400 F|1 000 F|600 F|1 600 F|20 × 50 = 1 000. 1 000 − 600 = 400.
📈|Argent|Que veut dire « investir » ?|Mettre de l'argent dans un projet pour en gagner plus tard|Tout dépenser|Cacher son argent|Donner son argent|Exemple : acheter une machine pour coudre plus vite.
📦|Argent|Tu achètes 12 savons à 3 000 F. Combien coûte un savon ?|250 F|300 F|36 F|400 F|3 000 ÷ 12 = 250.
🏷️|Argent|Une robe à 8 000 F est à −25 %. Tu paies…|6 000 F|7 750 F|2 000 F|5 500 F|25 % de 8 000 = 2 000 de moins.
🧮|Maths|Combien font 15 × 12 ?|180|170|150|200|15 × 10 = 150, plus 15 × 2 = 30.
🧮|Maths|Quel nombre vient après : 2, 4, 8, 16… ?|32|18|24|20|On double à chaque fois.
📐|Maths|Un rectangle mesure 5 m sur 4 m. Quelle est sa surface ?|20 m²|9 m²|18 m²|25 m²|Longueur × largeur.
🍕|Maths|Laquelle de ces fractions est la plus grande ?|3/4|1/2|1/4|1/3|3/4, c'est trois parts sur quatre.
📖|École|Que veut dire « persévérer » ?|Continuer malgré les difficultés|Abandonner|Dormir|Se fâcher|C'est ce que tu fais en arrivant à ce niveau !
📖|École|Quel mot est un synonyme de « joyeux » ?|Heureux|Triste|Lent|Fâché|Un synonyme a presque le même sens.
✍️|École|Qui a écrit « Une si longue lettre » ?|Mariama Bâ|Aminata Sow Fall|Chimamanda Ngozi Adichie|Léopold Sédar Senghor|Un grand roman sénégalais sur la vie des femmes.
📜|Droits|En quelle année la Déclaration universelle des droits de l'homme a-t-elle été adoptée ?|1948|1789|1960|2000|Elle dit que tous naissent libres et égaux.
🧕|Droits|Quelle jeune Pakistanaise a reçu le Nobel de la paix pour l'école des filles ?|Malala Yousafzai|Greta Thunberg|Nadia Murad|Benazir Bhutto|Elle avait 17 ans : la plus jeune lauréate !
🎗️|Droits|Que marque le 8 mars ?|La Journée internationale des droits des femmes|La fête du travail|La journée de l'enfant|Le jour de la Terre|Partout dans le monde.
🔒|Téléphone|Que veut dire le petit cadenas à côté d'une adresse internet ?|La connexion est chiffrée|Le site est forcément honnête|Le site est payant|Le téléphone est verrouillé|Un site malhonnête peut aussi avoir un cadenas : reste prudente.
📰|Téléphone|Une info choquante circule sur WhatsApp. Que fais-tu d'abord ?|Je vérifie la source|Je la partage à tous|Je la crois|Je l'imprime|Beaucoup de fausses infos jouent sur la peur.
🌳|Nature|Quelle forêt couvre le sud de la Centrafrique ?|La forêt du bassin du Congo|L'Amazonie|La taïga|La mangrove du Nil|C'est la 2e plus grande forêt tropicale du monde.
🌡️|Nature|Quel gaz réchauffe le climat quand on brûle du pétrole ou du bois ?|Le gaz carbonique (CO₂)|L'oxygène|L'azote|L'hélium|Les arbres en absorbent une partie.
`;
export interface McItem { e: string; theme: string; q: string; good: string; bad: string[]; why: string }
const parse = (t: string): McItem[] => t.trim().split("\n").map((l) => { const x = l.split("|"); return { e: x[0], theme: x[1], q: x[2], good: x[3], bad: x.slice(4, 7), why: x[7] }; });
export const CULTURE: McItem[][] = [parse(EASY), parse(MEDIUM), parse(HARD)];
