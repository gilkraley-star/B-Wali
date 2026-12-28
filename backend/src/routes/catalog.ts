import { renderCertificate, frDate } from "../utils/certificate";
import { z } from "zod";
import { Router } from "express";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { parseSources } from "../utils/sources";

import { countryInfo, countryOfIp, normCountry } from "../utils/countries";
import { localize, money, rateOf } from "../utils/money";
import { verifyToken } from "../utils/jwt";
import { CENTRES } from "../data/centres";

const router = Router();
/** Formation gratuite, ou paiement confirmé par l'équipe. */
export const paidOk = (e: { payStatus: string }) => e.payStatus === "GRATUIT" || e.payStatus === "PAYE";
const PAY_FIRST = "Ton accès s'ouvre dès que l'équipe a confirmé ton paiement.";

function publicCourse(c: any, country = "CF") {
  const fcfa = c.priceFcfa ? String(c.priceFcfa).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " F CFA" : null, local = c.priceFcfa ? money(c.priceFcfa, country) : null;
  return {
    priceFcfa: c.priceFcfa, priceText: fcfa, priceLocal: local !== fcfa ? local : null,
    id: c.id,
    slug: c.slug,
    liveState: c.liveState,
    title: c.title,
    summary: c.summary,
    icon: c.icon,
    partner: /à confirmer/i.test(c.partner || "") ? null : c.partner,
    durationMin: c.durationMin,
    trainerName: c.trainerName, trainerTitle: c.trainerTitle, location: c.location, seats: c.seats,
    format: c.format, certified: c.certified, hasTest: c.hasTest,
    qcmReady: JSON.parse(c.qcmJson || "[]").length > 0,
    videos: JSON.parse(c.videosJson || "[]").map((v: any) => ({ id: v.id, title: v.title })),
    startsAt: c.startsAt,
    postponedTo: c.postponedTo,
    state: c.state,
    outlineMd: c.outlineMd,
    sources: parseSources(c.sourcesJson),
    author: c.author
      ? { fullName: c.author.fullName, profession: c.author.profession, photoUrl: c.author.photoUrl, certified: c.author.certified, role: c.author.role }
      : null,
  };
}

// GET /api/catalog/courses — formations publiées
router.get("/courses", async (req, res) => {
  const courses = await prisma.course.findMany({
    where: { status: "PUBLIE" },
    include: { author: true },
    orderBy: { createdAt: "asc" },
  });
  const country = await countryOfReq(req);
  // En direct d'abord, puis les formations programmées ou créées par l'équipe, puis les cours de base.
  const rank = (c: (typeof courses)[number]) => (c.liveState === "EN_COURS" ? 0 : c.startsAt || c.postponedTo ? 1 : c.trainerName || c.author ? 2 : 3);
  res.json(courses.sort((a, b) => rank(a) - rank(b)).map((c) => publicCourse(c, country)));
});

async function nextCertNo() {
  const count = await prisma.enrollment.count({ where: { certificateNo: { not: null } } });
  return `BW-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}`;
}
async function enrolled(req: AuthRequest, slug: string) {
  const course = await prisma.course.findFirst({ where: { slug, status: "PUBLIE" } });
  if (!course) return null;
  const e = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.userId!, courseId: course.id } } });
  return e ? { course, e } : null;
}
const noAccess = (x: { e: { payStatus: string } } | null, res: any): boolean => { if (!x) { res.status(403).json({ error: "Inscris-toi d'abord." }); return true; } if (!paidOk(x.e)) { res.status(402).json({ error: PAY_FIRST }); return true; } return false; };

// GET /api/catalog/courses/:slug/videos — les vidéos (réservées aux inscrites) et ce qui est déjà vu
router.get("/courses/:slug/videos", requireAuth, async (req: AuthRequest, res) => {
  const x = await enrolled(req, req.params.slug);
  if (!x || noAccess(x, res)) return x ? undefined : res.status(403).json({ error: "Inscris-toi pour voir les vidéos." });
  const done: string[] = JSON.parse(x.e.videosDoneJson || "[]");
  res.json({ videos: JSON.parse(x.course.videosJson || "[]").map((v: any) => ({ id: v.id, title: v.title, url: v.url, done: done.includes(v.id) })), allDone: x.e.attendedToEnd });
});
// POST /api/catalog/courses/:slug/videos/:vid/done — une vidéo terminée ; la dernière ouvre le test (ou l'attestation)
router.post("/courses/:slug/videos/:vid/done", requireAuth, async (req: AuthRequest, res) => {
  const x = await enrolled(req, req.params.slug);
  if (!x || noAccess(x, res)) return x ? undefined : res.status(403).json({ error: "Inscris-toi d'abord." });
  const vids: any[] = JSON.parse(x.course.videosJson || "[]");
  if (!vids.some((v) => v.id === req.params.vid)) return res.status(404).json({ error: "Vidéo introuvable." });
  const done: string[] = JSON.parse(x.e.videosDoneJson || "[]");
  if (!done.includes(req.params.vid)) done.push(req.params.vid);
  const all = vids.every((v) => done.includes(v.id));
  await prisma.enrollment.update({ where: { id: x.e.id }, data: { videosDoneJson: JSON.stringify(done), attendedToEnd: all || x.e.attendedToEnd } });
  res.json({ done: done.length, total: vids.length, allDone: all });
});
// POST /api/catalog/courses/:slug/complete — formation avec attestation mais sans test : l'attestation est délivrée à la fin
router.post("/courses/:slug/complete", requireAuth, async (req: AuthRequest, res) => {
  const x = await enrolled(req, req.params.slug);
  if (!x || noAccess(x, res)) return x ? undefined : res.status(403).json({ error: "Inscris-toi d'abord." });
  if (!x.course.certified || x.course.hasTest) return res.status(400).json({ error: "Cette formation ne se termine pas ainsi." });
  if (!x.e.attendedToEnd) return res.status(403).json({ error: "Termine d'abord toute la formation." });
  const no = x.e.certificateNo || (await nextCertNo());
  await prisma.enrollment.update({ where: { id: x.e.id }, data: { certificateNo: no, completedAt: x.e.completedAt || new Date() } });
  res.json({ certificateNo: no });
});

// POST /api/catalog/courses/:slug/enroll — s'inscrire à une formation
router.post("/courses/:slug/enroll", requireAuth, async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug, status: "PUBLIE" } });
  if (!course) return res.status(404).json({ error: "Formation introuvable." });
  // Vraies informations, utilisées ensuite sur l'attestation
  const p = z.object({
    fullName: z.string().trim().min(5, "Écris ton nom complet (nom et prénoms).").max(100),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date de naissance invalide."),
    birthPlace: z.string().trim().min(2, "Écris ton lieu de naissance.").max(80),
  }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || "Informations incomplètes." });
  const bd = new Date(p.data.birthDate);
  if (isNaN(bd.getTime()) || bd > new Date() || bd.getFullYear() < 1940) return res.status(400).json({ error: "Date de naissance invalide." });
  const e = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: req.userId!, courseId: course.id } },
    create: { userId: req.userId!, courseId: course.id, ...p.data, payStatus: course.priceFcfa > 0 ? "A_PAYER" : "GRATUIT", payAmount: course.priceFcfa || null },
    update: { ...p.data },
  });
  res.status(201).json({ enrolled: true, enrollmentId: e.id, payStatus: e.payStatus, payAmount: e.payAmount, payInfo: paidOk(e) ? null : course.payInfo });
});

// POST /api/catalog/courses/:slug/pay — la fille a envoyé l'argent : elle donne le numéro de transaction, l'équipe vérifie.
router.post("/courses/:slug/pay", requireAuth, async (req: AuthRequest, res) => {
  const p = z.object({ ref: z.string().trim().min(4, "Écris le numéro de transaction reçu par SMS.").max(60), phone: z.string().trim().min(6, "Écris le numéro qui a envoyé l'argent.").max(25) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message || "Informations incomplètes." });
  const x = await enrolled(req, req.params.slug);
  if (!x) return res.status(403).json({ error: "Inscris-toi d'abord." });
  if (paidOk(x.e)) return res.json({ payStatus: x.e.payStatus });
  const ref = p.data.ref.replace(/\s+/g, "").toUpperCase();
  if (await prisma.enrollment.findFirst({ where: { payRef: ref, id: { not: x.e.id } } })) return res.status(409).json({ error: "Ce numéro de transaction a déjà été utilisé. Vérifie ton SMS." });
  await prisma.enrollment.update({ where: { id: x.e.id }, data: { payRef: ref, payPhone: p.data.phone, payStatus: "A_VERIFIER", payNote: null } });
  res.json({ payStatus: "A_VERIFIER" });
});

// GET /api/catalog/my-enrollments
router.get("/my-enrollments", requireAuth, async (req: AuthRequest, res) => {
  const list = await prisma.enrollment.findMany({ where: { userId: req.userId }, include: { course: true } });
  res.json(
    list.map((e) => ({
      courseSlug: e.course.slug,
      title: e.course.title,
      attendedToEnd: e.attendedToEnd,
      score: e.score,
      certificateNo: e.certificateNo,
      payStatus: e.payStatus, payAmount: e.payAmount, payNote: e.payNote, payInfo: paidOk(e) ? null : e.course.payInfo,
      fullName: e.fullName,
    }))
  );
});

// POST /api/catalog/courses/:slug/attended — marquer "a suivi le direct jusqu'à la fin".
// En prod, ceci sera déclenché par le serveur de direct (présence cumulée), pas par le téléphone.
// Ici l'appel est réservé aux professionnelles/admin (la formatrice valide la présence).
router.post("/courses/:slug/attendance", requireAuth, async (req: AuthRequest, res) => {
  if (!["FORMATRICE", "PROFESSIONNELLE", "COACH", "ADMIN"].includes(req.userRole || "")) {
    return res.status(403).json({ error: "Réservé aux formatrices et à l'équipe." });
  }
  const userId = String(req.body?.userId || "");
  const course = await prisma.course.findUnique({ where: { slug: req.params.slug } });
  if (!course || !userId) return res.status(400).json({ error: "Données invalides." });
  const updated = await prisma.enrollment.updateMany({
    where: { userId, courseId: course.id },
    data: { attendedToEnd: true },
  });
  res.json({ updated: updated.count });
});

// GET /api/catalog/courses/:slug/qcm — le test n'est accessible qu'aux inscrites ayant suivi le direct jusqu'à la fin
router.get("/courses/:slug/qcm", requireAuth, async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug, status: "PUBLIE" } });
  if (!course) return res.status(404).json({ error: "Formation introuvable." });
  const e = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: req.userId!, courseId: course.id } },
  });
  if (!e) return res.status(403).json({ error: "Tu dois être inscrite pour passer le test." });
  if (!paidOk(e)) return res.status(402).json({ error: PAY_FIRST });
  if (!e.attendedToEnd) return res.status(403).json({ error: "Le test s'ouvre après avoir suivi le direct jusqu'à la fin." });
  if (!course.certified || !course.hasTest) return res.status(400).json({ error: "Cette formation n'a pas de test." });
  const qcm = JSON.parse(course.qcmJson || "[]");
  if (qcm.length === 0) return res.status(409).json({ error: "Le test sera bientôt disponible. Reviens un peu plus tard !" });
  // On n'envoie jamais les bonnes réponses au téléphone : la correction est faite par le serveur.
  res.json(qcm.map((q: any) => ({ q: q.q, options: q.options })));
});

// POST /api/catalog/courses/:slug/qcm — corrige le test, délivre l'attestation si >= 75 %
router.post("/courses/:slug/qcm", requireAuth, async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug, status: "PUBLIE" } });
  if (!course) return res.status(404).json({ error: "Formation introuvable." });
  const e = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: req.userId!, courseId: course.id } },
  });
  if (!e || !e.attendedToEnd || !paidOk(e)) return res.status(403).json({ error: "Test non autorisé." });
  if (!course.certified || !course.hasTest) return res.status(400).json({ error: "Cette formation n'a pas de test." });
  const qcm = JSON.parse(course.qcmJson || "[]") as { correct: number }[];
  if (qcm.length === 0) return res.status(409).json({ error: "Le test sera bientôt disponible." });
  const answers: unknown = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== qcm.length) {
    return res.status(400).json({ error: "Réponses incomplètes." });
  }
  const score = qcm.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
  const passed = score / qcm.length >= 0.75;
  let certificateNo = e.certificateNo;
  if (passed && !certificateNo) {
    certificateNo = await nextCertNo();
  }
  await prisma.enrollment.update({ where: { id: e.id }, data: { score, certificateNo: passed ? certificateNo : e.certificateNo, completedAt: passed ? e.completedAt || new Date() : e.completedAt } });
  res.json({ score, total: qcm.length, passed, certificateNo: passed ? certificateNo : null });
});

// GET /api/catalog/courses/:slug/certificate — l'attestation PDF, remplie avec les infos de l'inscription
router.get("/courses/:slug/certificate", requireAuth, async (req: AuthRequest, res) => {
  const course = await prisma.course.findFirst({ where: { slug: req.params.slug } });
  if (!course) return res.status(404).json({ error: "Formation introuvable." });
  const e = await prisma.enrollment.findUnique({ where: { userId_courseId: { userId: req.userId!, courseId: course.id } } });
  if (!e || !e.certificateNo) return res.status(403).json({ error: "Tu n'as pas encore ton attestation : suis le direct jusqu'au bout puis réussis le test." });
  if (!course.certified) return res.status(400).json({ error: "Cette formation ne donne pas d'attestation." });
  const tpl = (course.certTemplateId ? await prisma.certTemplate.findUnique({ where: { id: course.certTemplateId } }) : null) || (await prisma.certTemplate.findFirst({ orderBy: { createdAt: "asc" } }));
  if (!tpl) return res.status(409).json({ error: "Ton attestation est en préparation. Reviens bientôt !" });
  const pdf = await renderCertificate(tpl, {
    fullName: e.fullName || "—", birthDate: e.birthDate || "", birthPlace: e.birthPlace || "—",
    courseTitle: course.title, dateText: "Fait à Bangui, le " + frDate((e.completedAt || course.liveEndedAt || e.createdAt).toISOString().slice(0, 10)), number: e.certificateNo,
  });
  res.json({ pdf: Buffer.from(pdf).toString("base64"), fileName: `Attestation-${e.certificateNo}.pdf` });
});

/** Pays de la fille connectée (ou pays demandé par une appli pas encore connectée). */
async function countryOfReq(req: any): Promise<string> {
  const h = req.headers.authorization;
  if (h?.startsWith("Bearer ")) { try { const u = await prisma.user.findUnique({ where: { id: verifyToken(h.slice(7)).userId }, select: { country: true } }); if (u) return normCountry(u.country); } catch {} }
  return normCountry(typeof req.query.country === "string" ? req.query.country : null);
}

// GET /api/catalog/geo — pays reconnu, pour préremplir l'inscription (la fille peut toujours changer).
router.get("/geo", (req, res) => res.json({ country: countryOfIp(req.ip) }));

// GET /api/catalog/health-centers — centres de santé actifs du pays de la fille
router.get("/health-centers", requireAuth, async (req: AuthRequest, res) => {
  const country = await countryOfReq(req);
  const list = await prisma.healthCenter.findMany({ where: { active: true, country }, orderBy: [{ sort: "asc" }, { createdAt: "asc" }] });
  res.json(list.map((c) => ({ id: c.id, name: c.name, kind: c.kind, city: c.city, district: c.district, phone: c.phone, lat: c.lat, lng: c.lng })));
});
// GET /api/catalog/health-centers/more?region= — listes des ministères de la Santé, par région
router.get("/health-centers/more", requireAuth, async (req: AuthRequest, res) => {
  const all = CENTRES.more[await countryOfReq(req)] || [];
  const region = typeof req.query.region === "string" ? req.query.region : null;
  res.json({ regions: [...new Set(all.map((x) => x[2]))].sort((a, b) => a.localeCompare(b, "fr")), list: region ? all.filter((x) => x[2] === region).map((x) => ({ name: x[0], kind: x[1], city: x[2], lat: x[3], lng: x[4] })) : [] });
});

// GET /api/catalog/announcements — annonces actives pour le défilement de l'accueil
router.get("/announcements", requireAuth, async (req: AuthRequest, res) => {
  const now = new Date();
  const me = await prisma.user.findUnique({ where: { id: req.userId }, select: { country: true } });
  const list = await prisma.announcement.findMany({ where: { active: true, AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }, { OR: [{ country: null }, { country: me?.country || "CF" }] }] }, orderBy: { createdAt: "desc" }, take: 5 });
  res.json(list.map((a) => ({ id: a.id, emoji: a.emoji, title: a.title, body: a.body, color: a.color, target: a.target, imageUrl: a.imageUrl, buttonLabel: a.buttonLabel, linkUrl: a.linkUrl })));
});

// GET /api/catalog/income — activités génératrices de revenus publiées
router.get("/income", async (req: any, res) => {
  const list = await prisma.incomeActivity.findMany({ where: { status: "PUBLIE" }, orderBy: { capitalMinFcfa: "asc" } });
  const code = await countryOfReq(req), info = countryInfo(code), L = (x: string) => localize(x, code);
  res.json(list.map((a) => ({
    ...a, summary: L(a.summary), needsMd: L(a.needsMd), stepsMd: L(a.stepsMd), risksMd: L(a.risksMd),
    capitalText: a.capitalMinFcfa ? money(a.capitalMinFcfa, code) : null, country: code, currency: rateOf(code) === null ? "F CFA" : info.money, rate: rateOf(code) ?? 1,
    sources: parseSources(a.sourcesJson), sourcesJson: undefined,
  })));
});

// GET /api/catalog/professionals — annuaire des professionnelles actives et certifiées
router.get("/professionals", async (_req, res) => {
  const pros = await prisma.user.findMany({
    where: { role: { in: ["PROFESSIONNELLE", "COACH", "FORMATRICE"] }, active: true },
    select: { id: true, fullName: true, profession: true, bio: true, photoUrl: true, certified: true, available: true, role: true },
    orderBy: { fullName: "asc" },
  });
  res.json(pros);
});

export default router;
