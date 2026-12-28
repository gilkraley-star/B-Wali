// Vocabulaire d'anglais du quiz, du plus simple au plus avancé. Même fichier côté serveur.
// Une ligne = thème : anglais=français=emoji ; …
const RAW = `
Animaux:cat=chat=🐱;dog=chien=🐶;cow=vache=🐄;goat=chèvre=🐐;chicken=poule=🐔;fish=poisson=🐟;bird=oiseau=🐦;lion=lion=🦁;elephant=éléphant=🐘;monkey=singe=🐒;snake=serpent=🐍;pig=cochon=🐷;sheep=mouton=🐑;bee=abeille=🐝;frog=grenouille=🐸;butterfly=papillon=🦋
Nourriture:water=eau=💧;bread=pain=🍞;rice=riz=🍚;egg=œuf=🥚;milk=lait=🥛;banana=banane=🍌;mango=mangue=🥭;orange=orange=🍊;tomato=tomate=🍅;onion=oignon=🧅;salt=sel=🧂;meat=viande=🥩;corn=maïs=🌽;honey=miel=🍯;pineapple=ananas=🍍;peanut=arachide=🥜
Famille:mother=mère=👩;father=père=👨;sister=sœur=👧;brother=frère=👦;baby=bébé=👶;grandmother=grand-mère=👵;grandfather=grand-père=👴;friend=amie=👭;family=famille=👪;girl=fille=👧🏾;boy=garçon=👦🏾;woman=femme=👩🏾;child=enfant=🧒;aunt=tante=🧕;husband=mari=🤵;neighbour=voisin=🏘️
Couleurs et nombres:red=rouge=🔴;blue=bleu=🔵;green=vert=🟢;yellow=jaune=🟡;black=noir=⚫;white=blanc=⚪;one=un=1️⃣;two=deux=2️⃣;three=trois=3️⃣;four=quatre=4️⃣;five=cinq=5️⃣;six=six=6️⃣;seven=sept=7️⃣;eight=huit=8️⃣;nine=neuf=9️⃣;ten=dix=🔟
Corps:head=tête=👤;eye=œil=👁️;ear=oreille=👂;nose=nez=👃;mouth=bouche=👄;hand=main=✋;foot=pied=🦶;leg=jambe=🦵;arm=bras=💪;tooth=dent=🦷;heart=cœur=❤️;blood=sang=🩸;hair=cheveux=💇;bone=os=🦴;back=dos=🧍;belly=ventre=🤰
Maison:house=maison=🏠;door=porte=🚪;bed=lit=🛏️;chair=chaise=🪑;window=fenêtre=🪟;key=clé=🔑;lamp=lampe=💡;spoon=cuillère=🥄;knife=couteau=🔪;plate=assiette=🍽️;soap=savon=🧼;bucket=seau=🪣;mirror=miroir=🪞;fire=feu=🔥;broom=balai=🧹;toilet=toilettes=🚽
École:book=livre=📕;pen=stylo=🖊️;pencil=crayon=✏️;school=école=🏫;teacher=professeure=👩‍🏫;student=élève=🧑‍🎓;bag=sac=🎒;exam=examen=📝;lesson=leçon=📖;ruler=règle=📏;question=question=❓;answer=réponse=💬;word=mot=🔤;desk=bureau=🗄️;library=bibliothèque=📚;homework=devoirs=📓
Nature:sun=soleil=☀️;moon=lune=🌙;star=étoile=⭐;rain=pluie=🌧️;tree=arbre=🌳;flower=fleur=🌸;river=rivière=🏞️;mountain=montagne=⛰️;wind=vent=💨;cloud=nuage=☁️;sky=ciel=🌌;leaf=feuille=🍃;stone=pierre=🪨;sea=mer=🌊;forest=forêt=🌲;sand=sable=🏖️
Verbes simples:eat=manger=🍽️;drink=boire=🥤;sleep=dormir=😴;run=courir=🏃‍♀️;walk=marcher=🚶‍♀️;read=lire=📖;write=écrire=✍️;sing=chanter=🎤;dance=danser=💃;play=jouer=🎮;listen=écouter=🎧;speak=parler=🗣️;buy=acheter=🛒;give=donner=🎁;cook=cuisiner=👩‍🍳;wash=laver=🧽
Vêtements:dress=robe=👗;shirt=chemise=👔;shoes=chaussures=👟;hat=chapeau=👒;skirt=jupe=👚;trousers=pantalon=👖;glasses=lunettes=👓;ring=bague=💍;necklace=collier=📿;earrings=boucles d'oreilles=✨;scarf=foulard=🧣;button=bouton=🔘;needle=aiguille=🪡;thread=fil=🧵;umbrella=parapluie=☂️;watch=montre=⌚
Ville et transport:car=voiture=🚗;bus=autobus=🚌;bicycle=vélo=🚲;boat=bateau=⛵;plane=avion=✈️;road=route=🛣️;market=marché=🏪;hospital=hôpital=🏥;shop=boutique=🏬;bank=banque=🏦;bridge=pont=🌉;street=rue=🏙️;ticket=billet=🎫;village=village=🛖;left=gauche=⬅️;right=droite=➡️
Temps:day=jour=🌞;night=nuit=🌃;today=aujourd'hui=📍;tomorrow=demain=🌅;yesterday=hier=⏪;week=semaine=🗓️;month=mois=📆;year=année=🎆;morning=matin=🌄;evening=soir=🌇;hour=heure=🕐;always=toujours=♾️;never=jamais=🚫;now=maintenant=⏱️;early=tôt=🐓;late=tard=🌒
Sentiments:happy=heureuse=😊;sad=triste=😢;angry=en colère=😠;tired=fatiguée=🥱;afraid=effrayée=😨;proud=fière=😌;shy=timide=😳;brave=courageuse=🦸‍♀️;bored=ennuyée=😑;surprised=surprise=😲;love=amour=💗;hope=espoir=🌈;jealous=jalouse=😒;calm=calme=🧘‍♀️;lonely=seule=🥀;worried=inquiète=😟
Santé:doctor=médecin=👨‍⚕️;nurse=infirmière=👩‍⚕️;midwife=sage-femme=🤱;medicine=médicament=💊;fever=fièvre=🤒;pain=douleur=😣;cough=toux=😷;vaccine=vaccin=💉;pregnant=enceinte=🤰;healthy=en bonne santé=🥗;sick=malade=🤢;wound=blessure=🩹;period=règles=🩸;birth=naissance=👶;disease=maladie=🦠;care=soin=🫶
Travail et argent:money=argent=💵;job=emploi=💼;price=prix=🏷️;customer=cliente=🛍️;boss=patronne=👩‍💼;farmer=agricultrice=👩‍🌾;tailor=couturière=🧵;driver=conductrice=🚕;cheap=pas cher=🪙;expensive=cher=💎;profit=bénéfice=📈;debt=dette=📉;savings=économies=🐖;meeting=réunion=🤝;office=bureau=🏢;salary=salaire=💰
Adjectifs:big=grand=🐳;small=petit=🐜;hot=chaud=🥵;cold=froid=🥶;new=nouveau=🆕;old=vieux=🏚️;fast=rapide=🐆;slow=lent=🐢;clean=propre=🧼;dirty=sale=🟤;heavy=lourd=🏋️‍♀️;light=léger=🪶;strong=fort=💪;easy=facile=👌;difficult=difficile=🧗‍♀️;beautiful=beau=🌺
Actions avancées:build=construire=🏗️;grow=grandir=🌱;choose=choisir=☝️;forget=oublier=🤷‍♀️;remember=se souvenir=🧠;believe=croire=🙏;share=partager=🍰;protect=protéger=🛡️;improve=améliorer=📈;succeed=réussir=🏆;explain=expliquer=👩‍🏫;borrow=emprunter=🤲;earn=gagner sa vie=💼;refuse=refuser=🙅‍♀️;achieve=accomplir=🎯;support=soutenir=🫂
Droits et société:law=loi=⚖️;right to vote=droit de vote=🗳️;freedom=liberté=🕊️;equality=égalité=🟰;peace=paix=☮️;leader=dirigeante=👑;community=communauté=🏘️;respect=respect=🤝;safety=sécurité=🔒;education=éducation=🎓;violence=violence=⛔;help=aide=🆘;future=avenir=🔮;dream=rêve=💭;knowledge=savoir=💡;strength=force=🦁
`;
export interface Word { en: string; fr: string; e: string; theme: string }
export const THEMES: { name: string; words: Word[] }[] = RAW.trim().split("\n").map((l) => {
  const i = l.indexOf(":"); const name = l.slice(0, i);
  return { name, words: l.slice(i + 1).split(";").map((w) => { const x = w.split("="); return { en: x[0], fr: x[1], e: x.slice(2).join("="), theme: name }; }) };
});
