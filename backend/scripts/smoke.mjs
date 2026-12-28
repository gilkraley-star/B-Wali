// Test de bout en bout du backend (lancé par la CI après `prisma db push` + `npm run seed`).
// Vérifie le circuit complet : contenus "à valider" -> admin publie -> visibles côté public ;
// création d'un compte pro avec photo -> proposition -> validation ; contrôles d'accès.
const base = process.env.BASE || "http://localhost:4000";
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

let failures = 0;
function check(name, cond, extra = "") {
  if (cond) console.log("✓", name);
  else { failures++; console.error("✗", name, extra); }
}
async function call(method, path, { token, body } = {}) {
  const r = await fetch(base + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await r.json(); } catch {}
  return { status: r.status, data };
}

// PNG 1x1 valide
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

(async () => {
  // 1. Avant validation, le public ne voit aucun contenu
  let r = await call("GET", "/content/articles");
  check("public : aucune fiche visible avant validation", r.status === 200 && r.data.length === 0, JSON.stringify(r.data).slice(0, 100));
  r = await call("GET", "/catalog/courses");
  check("public : aucune formation visible avant validation", r.status === 200 && r.data.length === 0);

  // 2. Admin
  r = await call("POST", "/auth/login", { body: { email: adminEmail, password: adminPassword } });
  check("connexion admin", r.status === 200 && r.data.user.role === "ADMIN");
  const admin = r.data.token;

  r = await call("GET", "/admin/queue?status=A_VALIDER", { token: admin });
  check("file de validation remplie", r.status === 200 && r.data.length >= 20, "n=" + (r.data && r.data.length));
  const withSources = r.data.filter((x) => x.sources.length > 0);
  const noSource = r.data.filter((x) => x.sources.length === 0 && x.type !== "courses");
  check("chaque fiche santé a des sources", r.data.filter((x) => x.type === "articles").every((x) => x.sources.length > 0));

  // Un contenu sans source ne peut pas être publié
  if (noSource.length) {
    const x = noSource[0];
    const rr = await call("POST", `/admin/review/${x.type}/${x.id}`, { token: admin, body: { decision: "approve" } });
    check("publication refusée sans source", rr.status === 400);
  }

  // Refus sans motif interdit
  const rr2 = await call("POST", `/admin/review/${withSources[0].type}/${withSources[0].id}`, { token: admin, body: { decision: "reject" } });
  check("refus sans motif interdit", rr2.status === 400);

  // 3. Un compte utilisatrice ne doit pas accéder à l'admin
  r = await call("POST", "/auth/signup", { body: { email: "fille@test.org", password: "motdepasse1", pseudonyme: "fille_test", birthDate: "2003-04-12", acceptTerms: true, photo: PNG } });
  check("inscription utilisatrice", r.status === 201);
  const fille = r.data.token;
  check("pays par défaut = Centrafrique", r.data.user.country === "CF");
  r = await call("POST", "/auth/signup", { body: { email: "tchad@test.org", password: "motdepasse1", pseudonyme: "fille_tchad", birthDate: "2003-04-12", acceptTerms: true, country: "TD", photo: PNG } });
  check("inscription avec pays Tchad", r.status === 201 && r.data.user.country === "TD");
  const tchad = r.data.token;
  r = await call("POST", "/admin/announcements", { token: admin, body: { title: "Annonce Tchad seulement", country: "TD" } });
  check("admin : annonce réservée au Tchad", r.status === 201);
  r = await call("GET", "/catalog/announcements", { token: tchad });
  check("fille du Tchad voit l'annonce Tchad", r.status === 200 && r.data.some((x) => x.title === "Annonce Tchad seulement"));
  r = await call("GET", "/catalog/announcements", { token: fille });
  check("fille de Centrafrique ne la voit pas", r.status === 200 && !r.data.some((x) => x.title === "Annonce Tchad seulement"));
  r = await call("GET", "/admin/queue?status=A_VALIDER", { token: admin });
  const heroine = Array.isArray(r.data) ? r.data.find((x) => x.type === "stories" && x.title.includes("Nzinga")) : null;
  check("admin : l'histoire de Nzinga attend la validation", !!heroine, JSON.stringify(r.data).slice(0, 120));
  if (heroine) {
    r = await call("POST", "/admin/review/stories/" + heroine.id, { token: admin, body: { decision: "approve" } });
    check("admin : publie l'histoire", r.status === 200);
    r = await call("GET", "/stories?category=HEROINE", { token: fille });
    check("la lectrice voit l'histoire publiée", r.status === 200 && r.data.some((x) => x.slug === "nzinga-reine-du-ndongo"));
  }
  r = await call("GET", "/admin/stats", { token: fille });
  check("utilisatrice : admin interdit (403)", r.status === 403);
  r = await call("GET", "/pro/mine", { token: fille });
  check("utilisatrice : espace pro interdit (403)", r.status === 403);
  r = await call("GET", "/admin/stats");
  check("sans jeton : admin interdit (401)", r.status === 401);

  // 4. Publication en lot
  const items = withSources.map((x) => ({ type: x.type, id: x.id }));
  r = await call("POST", "/admin/review-bulk", { token: admin, body: { items, decision: "approve" } });
  check("publication en lot", r.status === 200 && r.data.results.every((x) => x.ok));
  r = await call("GET", "/content/articles");
  check("public : fiches visibles après validation, avec sources", r.status === 200 && r.data.length >= 8 && r.data[0].sources.length > 0);
  check("public : pas de champs internes exposés", !("reviewNote" in r.data[0]) && !("sourcesJson" in r.data[0]));
  r = await call("GET", "/catalog/income");
  check("public : activités de revenus (dont 3 sans argent)", r.status === 200 && r.data.length === 18 && r.data.filter((a) => a.capitalMinFcfa === 0).length === 3);

  // 5. Création d'un compte professionnel avec photo
  r = await call("POST", "/admin/users", { token: admin, body: { email: "sf@test.org", fullName: "Mireille Test", profession: "Sage-femme", role: "PROFESSIONNELLE", certified: true, photo: "data:image/png;base64,AAAA" } });
  check("photo invalide refusée", r.status === 400);
  r = await call("POST", "/admin/users", { token: admin, body: { email: "sf@test.org", fullName: "Mireille Test", profession: "Sage-femme", role: "PROFESSIONNELLE", certified: true, photo: PNG } });
  check("création du compte professionnel", r.status === 201 && r.data.temporaryPassword.length >= 10, JSON.stringify(r.data));
  const temp = r.data.temporaryPassword;
  r = await call("POST", "/auth/login", { body: { email: "sf@test.org", password: temp } });
  check("connexion pro avec mot de passe provisoire", r.status === 200 && r.data.user.mustChangePassword === true);
  let pro = r.data.token;
  r = await call("POST", "/auth/change-password", { token: pro, body: { currentPassword: temp, newPassword: "NouveauMotDePasse9" } });
  check("changement du mot de passe", r.status === 204);

  // 6. La pro soumet une fiche, l'admin la valide
  r = await call("POST", "/pro/submit/articles", { token: pro, body: { titleFr: "Anémie et règles abondantes", categorySlug: "hygiene-menstruelle", bodyFr: "Des règles très abondantes peuvent provoquer une anémie. Consulte si tu changes de protection toutes les heures.", sources: [] } });
  check("soumission sans source refusée", r.status === 400);
  r = await call("POST", "/pro/submit/articles", { token: pro, body: { titleFr: "Anémie et règles abondantes", categorySlug: "hygiene-menstruelle", bodyFr: "Des règles très abondantes peuvent provoquer une anémie. Consulte si tu changes de protection toutes les heures.", sources: [{ title: "Top questions about your menstrual cycle", org: "Office on Women's Health", url: "https://womenshealth.gov/sites/default/files/documents/fact-sheet-menstrual-cycle.pdf" }] } });
  check("soumission par la professionnelle", r.status === 201 && r.data.status === "A_VALIDER");
  const newId = r.data.id;
  r = await call("GET", "/content/articles");
  check("proposition invisible du public avant validation", !r.data.some((a) => a.titleFr.startsWith("Anémie")));
  r = await call("POST", `/admin/review/articles/${newId}`, { token: admin, body: { decision: "approve" } });
  check("validation par l'admin", r.status === 200);
  r = await call("GET", "/content/articles");
  check("proposition visible après validation", r.data.some((a) => a.titleFr.startsWith("Anémie") && a.author && a.author.fullName === "Mireille Test"));
  r = await call("GET", "/catalog/professionals");
  check("annuaire : pro certifiée avec photo", r.data.some((p) => p.fullName === "Mireille Test" && p.certified && p.photoUrl.startsWith("/uploads/")));

  // 6bis. Messagerie privée fille ↔ professionnelle
  r = await call("GET", "/catalog/professionals", { token: fille });
  const mireilleId = r.data.find((p) => p.fullName === "Mireille Test").id;
  r = await call("POST", "/messages/start", { token: fille, body: { proId: mireilleId, anonymous: true } });
  check("la fille démarre une conversation privée", r.status === 200 && !!r.data.id);
  const convId = r.data.id;
  r = await call("POST", "/messages/start", { token: fille, body: { proId: mireilleId } });
  check("redémarrer renvoie la même conversation", r.status === 200 && r.data.id === convId);
  r = await call("GET", "/messages/pro/conversations", { token: pro });
  check("la pro voit la conversation avec une fille anonyme", r.status === 200 && r.data.some((c) => c.id === convId && c.with.displayName === "Utilisatrice anonyme"));
  r = await call("POST", `/messages/conversations/${convId}`, { token: fille, body: { body: "Bonjour, j'ai une question sur mes règles." } });
  check("envoi du premier message par la fille", r.status === 201 && r.data.mine === true);
  r = await call("GET", `/messages/conversations/${convId}`, { token: pro });
  check("la pro lit le message de la fille", r.status === 200 && r.data.messages.length === 1 && r.data.messages[0].mine === false);
  r = await call("POST", `/messages/conversations/${convId}`, { token: pro, body: { body: "Bonjour, je t'écoute." } });
  check("la pro répond", r.status === 201);
  r = await call("GET", `/messages/conversations/${convId}`, { token: fille });
  check("la fille voit la réponse de la pro", r.status === 200 && r.data.messages.length === 2 && r.data.messages[1].mine === false);
  r = await call("GET", "/messages/conversations", { token: fille });
  check("la fille retrouve la conversation dans sa liste, avec le vrai nom de la pro", r.status === 200 && r.data.some((c) => c.id === convId && c.with.fullName === "Mireille Test"));
  r = await call("POST", `/messages/conversations/${convId}/report`, { token: fille, body: { reason: "Message inapproprié" } });
  check("signalement d'une conversation", r.status === 201);
  r = await call("GET", "/admin/dm-reports", { token: admin });
  const dmRep = r.data.find((x) => x.reason === "Message inapproprié");
  check("l'admin voit le signalement, sans le contenu ni l'identité de la fille anonyme", !!dmRep && dmRep.girl === "Utilisatrice anonyme" && !JSON.stringify(r.data).includes("mes règles"));
  r = await call("POST", `/admin/dm-reports/${dmRep.id}/close`, { token: admin, body: {} });
  check("signalement traité par l'admin", r.status === 200);
  r = await call("GET", "/admin/dm-reports", { token: fille });
  check("signalements privés interdits aux utilisatrices", r.status === 403);
  r = await call("GET", "/messages/unread", { token: pro });
  check("compteur de messages non lus (déjà lu)", r.status === 200 && r.data.count === 0, JSON.stringify(r.data));
  await call("POST", `/messages/conversations/${convId}`, { token: fille, body: { body: "Merci beaucoup." } });
  r = await call("GET", "/messages/unread", { token: pro });
  check("compteur de messages non lus (nouveau message)", r.data.count === 1, JSON.stringify(r.data));
  r = await call("POST", `/messages/conversations/${convId}`, { token: fille, body: { body: "   " } });
  check("message vide refusé proprement (400)", r.status === 400);
  r = await call("POST", `/messages/conversations/${convId}/block`, { token: fille, body: {} });
  check("blocage d'une conversation", r.status === 200);
  r = await call("POST", `/messages/conversations/${convId}`, { token: pro, body: { body: "Tu es là ?" } });
  check("impossible d'écrire dans une conversation bloquée", r.status === 403);
  r = await call("POST", "/auth/signup", { body: { email: "autrefille@test.org", password: "motdepasse1", pseudonyme: "autre_fille", birthDate: "2002-01-01", acceptTerms: true, photo: PNG } });
  const autreFille = r.data.token;
  r = await call("GET", `/messages/conversations/${convId}`, { token: autreFille });
  check("une autre utilisatrice ne peut pas lire une conversation qui n'est pas la sienne", r.status === 404);

  // 6quater. Jeux : quiz à choix, petits jeux, Ludo en ligne
  r = await call("POST", "/games/quiz2", { token: fille, body: { kind: "culture", level: 1, answers: [0, 1, 2, 3, 0, 1, 2, 3] } });
  check("quiz à choix corrigé par le serveur", r.status === 200 && r.data.right >= 0 && r.data.earned === r.data.right * 5, JSON.stringify(r.data));
  r = await call("POST", "/games/quiz2", { token: fille, body: { kind: "culture", level: 50, answers: [0, 0, 0, 0, 0, 0, 0, 0] } });
  check("niveau fermé refusé", r.status === 403);
  r = await call("POST", "/games/play", { token: fille, body: { game: "fruits", stars: 3, clientId: "essai-fruits-1" } });
  const again = await call("POST", "/games/play", { token: fille, body: { game: "fruits", stars: 3, clientId: "essai-fruits-1" } });
  check("étoiles d'un petit jeu, une seule fois", r.data.earned === 24 && again.data.earned === 0);
  r = await call("POST", "/ludo/create", { token: fille, body: { size: 2, fast: true } });
  const code = r.data.code;
  check("Ludo : partie créée avec un code", r.status === 200 && /^[A-Z]{4}$/.test(code) && r.data.g === null);
  r = await call("GET", `/ludo/${code}`, { token: autreFille });
  check("Ludo : une inconnue ne voit pas la partie", r.status === 404);
  r = await call("POST", "/ludo/join", { token: autreFille, body: { code: code.toLowerCase() } });
  check("Ludo : une amie rejoint, la partie commence", r.status === 200 && !!r.data.g && r.data.me === 1);
  r = await call("POST", "/ludo/join", { token: pro, body: { code } });
  check("Ludo : partie complète refusée", r.status === 409);
  let L = (await call("GET", `/ludo/${code}`, { token: fille })).data;
  r = await call("POST", `/ludo/${code}/roll`, { token: L.g.turn === 0 ? autreFille : fille, body: {} });
  check("Ludo : jouer hors de son tour est refusé", r.status === 409);
  let coups = 0;
  while (L.g.phase !== "over" && coups < 1500) {
    const t = L.g.turn === 0 ? fille : autreFille;
    if (L.g.phase === "roll") L = (await call("POST", `/ludo/${code}/roll`, { token: t, body: {} })).data;
    else { let ok = null; const n = L.g.pos[L.g.turn].length; for (let i = n - 1; i >= 0 && !ok; i--) { const x = await call("POST", `/ludo/${code}/move`, { token: t, body: { i } }); if (x.status === 200) ok = x.data; } L = ok; }
    coups++;
  }
  check("Ludo : partie jouée jusqu'au bout", L.g.phase === "over" && L.g.winner >= 0, "coups " + coups);
  await new Promise((x) => setTimeout(x, 300));
  r = await call("GET", `/ludo/${code}`, { token: L.g.winner === 0 ? fille : autreFille });
  check("Ludo : étoiles de la gagnante données par le serveur", r.data.stars === 50, JSON.stringify(r.data.stars));

  // 6ter. Suppression d'un compte qui a écrit partout (avant : erreur, et arrêt du serveur)
  r = await call("POST", "/messages/start", { token: autreFille, body: { proId: mireilleId } });
  await call("POST", `/messages/conversations/${r.data.id}`, { token: autreFille, body: { body: "Coucou" } });
  await call("POST", `/messages/conversations/${r.data.id}/report`, { token: autreFille, body: { reason: "Essai" } });
  r = await call("GET", "/forum/categories", { token: autreFille });
  const catDel = r.data.find((c) => c.parentId) || r.data[0];
  r = await call("POST", "/forum/posts", { token: autreFille, body: { categoryId: catDel.id, title: "Sujet à supprimer", body: "Bonjour les filles" } });
  const postDel = r.data.id;
  r = await call("POST", `/forum/posts/${postDel}/comments`, { token: fille, body: { body: "Bienvenue" } });
  check("sujet et réponse avant suppression", !!postDel && r.status === 201);
  await call("POST", "/forum/reports", { token: fille, body: { postId: postDel, reason: "AUTRE" } });
  r = await call("DELETE", "/auth/account", { token: autreFille });
  check("suppression du compte avec toutes ses données", r.status === 204, JSON.stringify(r));
  r = await call("GET", `/forum/posts/${postDel}`, { token: fille });
  check("ses sujets ont disparu", r.status === 404);
  r = await call("GET", "/health");
  check("le serveur tourne toujours", r.status === 200);

  // 7. Désactivation immédiate d'un compte
  r = await call("GET", "/admin/users", { token: admin });
  const proId = r.data.find((u) => u.email === "sf@test.org").id;
  r = await call("PATCH", `/admin/users/${proId}`, { token: admin, body: { active: false } });
  check("désactivation du compte", r.status === 200);
  r = await call("GET", "/pro/mine", { token: pro });
  check("jeton d'un compte désactivé refusé immédiatement", r.status === 401);

  // 8. Formations : le test est verrouillé sans présence jusqu'à la fin
  r = await call("GET", "/catalog/courses");
  check("formations publiées", r.status === 200 && r.data.length >= 5);
  const slug = r.data[0].slug;
  r = await call("POST", `/catalog/courses/${slug}/enroll`, { token: fille });
  check("inscription refusée sans nom, date et lieu de naissance", r.status === 400);
  r = await call("POST", `/catalog/courses/${slug}/enroll`, { token: fille, body: { fullName: "Marie Test Ngaïssona", birthDate: "2008-03-14", birthPlace: "Bangui" } });
  check("inscription à une formation avec les vraies informations", r.status === 201);
  r = await call("GET", `/catalog/courses/${slug}/certificate`, { token: fille });
  check("pas d'attestation avant le test", r.status === 403);
  r = await call("GET", `/catalog/courses/${slug}/qcm`, { token: fille });
  check("test verrouillé tant que la fille n'a pas suivi le direct jusqu'au bout", r.status === 403);

  // 9. Formation en vidéos, avec attestation sans test : création, vidéo, suivi, attestation
  r = await call("POST", "/admin/courses", { token: admin, body: { title: "Formation vidéo test", summary: "Une formation en vidéos pour le test.", outlineMd: "Leçon 1\nLeçon 2", hours: 1, format: "VIDEOS", certified: true, hasTest: false, trainerName: "Mme Test" } });
  check("l'admin crée une formation en vidéos sans test", r.status === 201, JSON.stringify(r.data));
  const cid = r.data.id, cslug = r.data.slug;
  const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypmp42"), Buffer.alloc(2000, 1)]);
  let up = await fetch(base + "/api/admin/courses/" + cid + "/videos?title=" + encodeURIComponent("Leçon 1"), { method: "POST", headers: { Authorization: "Bearer " + admin, "Content-Type": "video/mp4" }, body: mp4 });
  check("envoi d'une vidéo par l'admin", up.status === 201, String(up.status));
  up = await fetch(base + "/api/admin/courses/" + cid + "/videos?title=faux", { method: "POST", headers: { Authorization: "Bearer " + admin, "Content-Type": "video/mp4" }, body: Buffer.alloc(3000, 7) });
  check("un fichier qui n'est pas une vidéo est refusé", up.status === 400, String(up.status));
  r = await call("POST", `/catalog/courses/${cslug}/enroll`, { token: fille, body: { fullName: "Marie Test Ngaïssona", birthDate: "2008-03-14", birthPlace: "Bangui" } });
  r = await call("GET", `/catalog/courses/${cslug}/videos`, { token: fille });
  check("la fille inscrite voit les vidéos", r.status === 200 && r.data.videos.length === 1 && r.data.videos[0].url.startsWith("/uploads/courses/"), JSON.stringify(r.data));
  r = await call("POST", `/catalog/courses/${cslug}/complete`, { token: fille });
  check("pas d'attestation avant d'avoir tout vu", r.status === 403);
  const vid = (await call("GET", `/catalog/courses/${cslug}/videos`, { token: fille })).data.videos[0].id;
  r = await call("POST", `/catalog/courses/${cslug}/videos/${vid}/done`, { token: fille });
  check("dernière vidéo vue : formation terminée", r.status === 200 && r.data.allDone === true);
  r = await call("POST", `/catalog/courses/${cslug}/complete`, { token: fille });
  check("attestation délivrée sans test", r.status === 200 && !!r.data.certificateNo, JSON.stringify(r.data));
  r = await call("GET", `/catalog/courses/${cslug}/certificate`, { token: fille });
  check("l'attestation PDF est générée avec le modèle par défaut", r.status === 200 && !!r.data.pdf, JSON.stringify(r.data).slice(0, 120));
  r = await call("GET", `/catalog/courses/${cslug}/qcm`, { token: fille });
  check("pas de test pour cette formation", r.status === 400);
  r = await call("PATCH", `/admin/courses/${cid}/content`, { token: admin, body: { certified: false } });
  r = await call("GET", `/catalog/courses/${cslug}/certificate`, { token: fille });
  check("formation sans certification : plus d'attestation", r.status === 400);
  r = await call("PATCH", `/admin/courses/${cid}/content`, { token: admin, body: { certified: true, hasTest: true, qcm: [{ q: "2 + 2 ?", options: ["3", "4"], correct: 1 }] } });
  check("l'admin remplit le test", r.status === 200);
  r = await call("GET", `/catalog/courses/${cslug}/qcm`, { token: fille });
  check("le test s'affiche sans les bonnes réponses", r.status === 200 && r.data.length === 1 && r.data[0].correct === undefined);

  // 10. Compte partenaire (sans photo) : propose une formation sans source ; centres de santé gérés par l'admin
  r = await call("POST", "/admin/users", { token: admin, body: { email: "asso@test.org", fullName: "Association Test", role: "PARTENAIRE" } });
  check("l'admin crée un compte partenaire sans photo", r.status === 201 && !!r.data.temporaryPassword, JSON.stringify(r.data));
  r = await call("POST", "/auth/login", { body: { email: "asso@test.org", password: r.data.temporaryPassword } });
  const asso = r.data && r.data.token;
  check("le partenaire se connecte", !!asso);
  r = await call("POST", "/pro/submit/courses", { token: asso, body: { title: "Formation du partenaire", summary: "Une formation proposée par un partenaire.", outlineMd: "Programme de la formation proposée par le partenaire", durationMin: 120, format: "VIDEOS", certified: true, hasTest: false } });
  check("le partenaire propose une formation sans source", r.status === 201, JSON.stringify(r.data));
  const partnerCourseId = r.data.id;
  r = await call("POST", "/pro/submit/articles", { token: asso, body: { titleFr: "Article interdit", categorySlug: "cycle-menstruel", bodyFr: "x".repeat(60), sources: [] } });
  check("le partenaire ne peut proposer que des formations", r.status === 403);
  r = await call("POST", `/admin/review/courses/${partnerCourseId}`, { token: admin, body: { decision: "approve" } });
  check("l'admin publie la formation sans source", r.status === 200, JSON.stringify(r.data));
  r = await call("POST", "/admin/health-centers", { token: admin, body: { name: "Centre test", kind: "Clinique", city: "Bangui", lat: 4.36, lng: 18.55 } });
  check("l'admin ajoute un centre de santé avec position", r.status === 201, JSON.stringify(r.data));
  r = await call("GET", "/catalog/health-centers", { token: fille });
  check("les centres de santé sont visibles côté appli avec leur position", r.status === 200 && r.data.some((c) => c.name === "Centre test" && c.lat === 4.36) && r.data.length >= 10, JSON.stringify(r.data).slice(0, 150));

  // 11. Gestion des contenus par l'admin : masquer, afficher, supprimer, ajouter
  r = await call("GET", "/admin/contents", { token: admin });
  check("l'admin voit tous les contenus", r.status === 200 && r.data.some((x) => x.type === "articles"), "n=" + (r.data && r.data.length));
  const pubArt = r.data.find((x) => x.type === "articles" && x.status === "PUBLIE");
  r = await call("PATCH", `/admin/contents/articles/${pubArt.id}`, { token: admin, body: { status: "MASQUE" } });
  check("l'admin masque une fiche", r.status === 200);
  r = await call("PATCH", `/admin/contents/articles/${pubArt.id}`, { token: admin, body: { status: "PUBLIE" } });
  check("l'admin réaffiche la fiche", r.status === 200);
  r = await call("POST", "/admin/stories", { token: admin, body: { title: "Histoire test admin", summary: "Une histoire ajoutée par l'admin.", category: "CONTE", credit: "Wali", chapters: [{ title: "Chapitre 1", body: "Il était une fois une histoire très courte." }], publish: true } });
  check("l'admin ajoute une histoire", r.status === 201, JSON.stringify(r.data));
  const newStory = r.data.id;
  r = await call("DELETE", `/admin/contents/stories/${newStory}`, { token: admin });
  check("l'admin supprime une histoire", r.status === 200, JSON.stringify(r.data));
  r = await call("GET", "/admin/forum-posts", { token: admin });
  check("l'admin voit les messages d'Entre Nous", r.status === 200 && Array.isArray(r.data));

  // 12. Annonce en image avec bouton
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  r = await call("POST", "/admin/announcements/image", { token: admin, body: { dataUrl: png } });
  check("l'admin envoie l'image d'une annonce", r.status === 201 && r.data.url.startsWith("/uploads/"), JSON.stringify(r.data));
  const annImg = r.data.url;
  r = await call("POST", "/admin/announcements", { token: admin, body: { emoji: "📣", title: "Annonce image", body: "", color: "rose", target: null, imageUrl: annImg, buttonLabel: "Je m'inscris", linkUrl: "https://example.org/inscription", country: null, endsAt: new Date(Date.now() + 86400000).toISOString() } });
  check("annonce en image créée (formulaire complet de l'admin)", r.status === 201, JSON.stringify(r.data));
  r = await call("POST", "/admin/announcements", { token: admin, body: { title: "Lien sans https", imageUrl: annImg, linkUrl: "exemple.org" } });
  check("un lien mal écrit est refusé avec un message clair", r.status === 400 && /adresse compl/.test(r.data.error || ""), JSON.stringify(r.data));
  r = await call("POST", "/admin/announcements", { token: admin, body: { title: "", imageUrl: annImg } });
  check("un titre vide est refusé avec un message clair", r.status === 400 && /titre/i.test(r.data.error || ""), JSON.stringify(r.data));
  r = await call("GET", "/catalog/announcements", { token: fille });
  check("l'annonce image arrive dans l'appli avec bouton et lien", r.status === 200 && r.data.some((a) => a.imageUrl && a.buttonLabel === "Je m'inscris" && a.linkUrl), JSON.stringify(r.data).slice(0, 200));

  // 13. Entre Nous : sujet d'un utilisateur dans un thème général, chat avec message vocal
  r = await call("GET", "/forum/categories", { token: fille });
  const theme = r.data.find((c) => !c.parentId);
  r = await call("POST", "/forum/posts", { token: fille, body: { categoryId: theme.id, title: "Mon sujet de test", body: "Premier message du sujet" } });
  check("une fille crée un sujet dans un thème général", r.status === 201, JSON.stringify(r.data));
  const topicId = r.data.id;
  r = await call("GET", `/forum/categories/${theme.id}/posts`, { token: fille });
  check("le sujet apparaît en tête de son thème", r.status === 200 && r.data[0] && r.data[0].id === topicId, JSON.stringify(r.data).slice(0, 120));
  const m4a = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypM4A "), Buffer.alloc(40, 1)]);
  const upv = await fetch(base + "/api/forum/media", { method: "POST", headers: { "Content-Type": "audio/mp4", Authorization: "Bearer " + fille }, body: m4a });
  const upData = await upv.json();
  check("un message vocal est accepté", upv.status === 201 && upData.kind === "audio", JSON.stringify(upData));
  r = await call("POST", `/forum/posts/${topicId}/comments`, { token: fille, body: { body: "", mediaUrl: upData.url, mediaType: "audio", durationSec: 5 } });
  check("le vocal est publié dans le chat du sujet", r.status === 201, JSON.stringify(r.data));
  r = await call("GET", `/forum/posts/${topicId}`, { token: fille });
  const firstComment = r.data.comments[0].id;
  r = await call("POST", `/forum/posts/${topicId}/comments`, { token: fille, body: { body: "Je réponds à ce message", replyToId: firstComment } });
  check("on répond à un message précis", r.status === 201, JSON.stringify(r.data));
  r = await call("GET", `/forum/posts/${topicId}`, { token: fille });
  check("le message cité est renvoyé avec la réponse", r.status === 200 && r.data.comments.some((c) => c.replyTo && c.replyTo.id === firstComment), JSON.stringify(r.data.comments).slice(0, 160));
  r = await call("GET", `/forum/posts/${topicId}`, { token: fille });
  check("le chat renvoie le vocal et « mine »", r.status === 200 && r.data.comments.some((c) => c.mediaType === "audio" && c.mine === true && c.durationSec === 5), JSON.stringify(r.data.comments).slice(0, 160));

  // 8. Pays, centres de santé, montants locaux, drapeau, formations payantes
  r = await call("GET", "/catalog/geo");
  check("reconnaissance du pays : réponse correcte", r.status === 200 && "country" in r.data);
  const sn = await call("POST", "/auth/signup", { body: { phone: "77 123 45 67", country: "SN", password: "motdepasse1", pseudonyme: "awa_dakar", birthDate: "2004-01-02", acceptTerms: true, photo: PNG } });
  check("inscription avec un numéro sénégalais", sn.status === 201 && sn.data.user.country === "SN", JSON.stringify(sn.data));
  const awa = sn.data.token;
  r = await call("POST", "/auth/login", { body: { identifier: "771234567", password: "motdepasse1" } });
  check("connexion avec le numéro local", r.status === 200 && r.data.user.pseudonyme === "awa_dakar");
  r = await call("POST", "/auth/login", { body: { identifier: "+221771234567", password: "motdepasse1" } });
  check("connexion avec le numéro international", r.status === 200);
  const ng = await call("POST", "/auth/signup", { body: { phone: "0803 123 4567", country: "NG", password: "motdepasse1", pseudonyme: "ada_lagos", birthDate: "2004-01-02", acceptTerms: true, photo: PNG } });
  check("inscription avec un numéro nigérian", ng.status === 201, JSON.stringify(ng.data));
  r = await call("GET", "/catalog/health-centers", { token: awa });
  check("10 centres de santé au Sénégal", r.status === 200 && r.data.length === 10, "n=" + r.data?.length);
  r = await call("GET", "/catalog/health-centers/more", { token: awa });
  const reg = r.data.regions[0];
  r = await call("GET", "/catalog/health-centers/more?region=" + encodeURIComponent(reg), { token: awa });
  check("les autres centres par région", r.data.list.length > 0 && r.data.list.every((x) => x.city === reg));
  r = await call("GET", "/admin/health-centers", { token: admin });
  const per = {}; for (const c of r.data) per[c.country] = (per[c.country] || 0) + 1;
  check("54 pays ont leurs centres", Object.keys(per).length === 54 && Object.values(per).every((n) => n >= 7), JSON.stringify(per));
  r = await call("GET", "/stories?category=POLAR", { token: fille });
  check("3 enquêtes à lire", r.data.length === 3);
  r = await call("GET", "/catalog/income", { token: ng.data.token });
  const naira = r.data.find((x) => x.slug === "vente-nourriture-preparee");
  check("activités adaptées au pays (aucun repère oublié)", r.data.length >= 18 && r.data.every((x) => !/[{}]/.test(x.summary + x.needsMd + x.stepsMd + x.risksMd)) && naira.country === "NG", JSON.stringify(naira).slice(0, 200));
  r = await call("POST", `/forum/posts/${topicId}/comments`, { token: awa, body: { body: "Bonjour de Dakar" } });
  r = await call("GET", `/forum/posts/${topicId}`, { token: fille });
  check("le drapeau accompagne le nom", r.data.comments.some((c) => c.author.pseudonyme === "awa_dakar" && c.author.flag === "🇸🇳" && !("country" in c.author)), JSON.stringify(r.data.comments.slice(-1)));
  await call("POST", `/forum/posts/${topicId}/comments`, { token: awa, body: { body: "Message discret", anonymous: true } });
  await call("PATCH", "/auth/privacy", { token: awa, body: { anonymousDefault: true } });
  r = await call("GET", `/forum/posts/${topicId}`, { token: fille });
  check("un message anonyme n'a pas de drapeau", r.data.comments.filter((c) => c.author.pseudonyme === "Anonyme").every((c) => !c.author.flag && !c.author.country));
  r = await call("PATCH", "/auth/privacy", { token: awa, body: { country: "CI" } });
  r = await call("GET", "/auth/me", { token: awa });
  check("on peut changer de pays", r.data.country === "CI");

  const mk = await call("POST", "/admin/courses", { token: admin, body: { title: "Formation payante de test", summary: "Une formation payante pour le test.", outlineMd: "1. Premier thème du cours", hours: 1, format: "VIDEOS", certified: true, hasTest: false, trainerName: "Formatrice Test" } });
  const pid = mk.data.id, ps = mk.data.slug;
  r = await call("PATCH", `/admin/courses/${pid}/content`, { token: admin, body: { priceFcfa: 5000 } });
  check("un prix demande un numéro où payer", r.status === 400);
  r = await call("PATCH", `/admin/courses/${pid}/content`, { token: admin, body: { priceFcfa: 5000, payInfo: "Orange Money 72 00 00 00" } });
  check("l'équipe fixe le prix", r.status === 200);
  r = await call("GET", "/catalog/courses", { token: fille });
  check("le prix est affiché", r.data.find((c) => c.slug === ps)?.priceText === "5 000 F CFA");
  const who = { fullName: "Marie Test Ngaïssona", birthDate: "2003-04-12", birthPlace: "Bangui" };
  r = await call("POST", `/catalog/courses/${ps}/enroll`, { token: fille, body: who });
  check("inscription : à payer", r.status === 201 && r.data.payStatus === "A_PAYER" && /Orange/.test(r.data.payInfo));
  r = await call("GET", `/catalog/courses/${ps}/videos`, { token: fille });
  check("pas d'accès avant paiement", r.status === 402);
  r = await call("POST", `/catalog/courses/${ps}/pay`, { token: fille, body: { ref: "MP2612.ABC", phone: "70123456" } });
  check("paiement déclaré", r.status === 200 && r.data.payStatus === "A_VERIFIER");
  r = await call("GET", `/catalog/courses/${ps}/videos`, { token: fille });
  check("toujours pas d'accès avant vérification", r.status === 402);
  await call("POST", `/catalog/courses/${ps}/enroll`, { token: awa, body: who });
  r = await call("POST", `/catalog/courses/${ps}/pay`, { token: awa, body: { ref: "mp2612.abc", phone: "70999999" } });
  check("un numéro de transaction ne sert qu'une fois", r.status === 409);
  r = await call("GET", "/admin/payments", { token: fille });
  check("les paiements sont réservés à l'équipe", r.status === 403);
  r = await call("GET", "/admin/payments", { token: admin });
  const pay = r.data.find((x) => x.ref === "MP2612.ABC");
  check("l'équipe voit le paiement", !!pay && pay.amount === 5000);
  r = await call("POST", `/admin/payments/${pay.id}`, { token: admin, body: { ok: true } });
  r = await call("GET", `/catalog/courses/${ps}/videos`, { token: fille });
  check("accès ouvert après confirmation", r.status === 200, JSON.stringify(r.data));
  r = await call("POST", `/catalog/courses/${ps}/enroll`, { token: fille, body: who });
  check("se réinscrire ne fait pas repayer", r.data.payStatus === "PAYE");

  console.log(failures ? `\n${failures} vérification(s) en échec` : "\nToutes les vérifications passent.");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
