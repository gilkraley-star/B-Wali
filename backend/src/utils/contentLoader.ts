import { prisma } from "../db";
import { CENTRES } from "../data/centres";
import { ARTICLES, INCOME } from "../seed/content";
import { MORE_ARTICLES } from "../seed/more-articles";
import { INCOME2 } from "../seed/more-income";
import { MORE_STORIES } from "../seed/more-stories";

// Au démarrage : ajoute les NOUVEAUX contenus de cette version, une seule fois chacun.
//  - Ce que l'équipe a modifié n'est jamais touché ; ce qu'elle a supprimé ne revient pas (journal LOAD_CONTENT).
//  - Fiches santé et histoires arrivent en « À valider ».
//  - Les activités de revenus déjà connues reçoivent leur nouveau plan seulement si leur texte n'a pas été changé.
const S = "système";
export async function loadNewContent() {
  const done = new Set((await prisma.auditLog.findMany({ where: { action: "LOAD_CONTENT" }, select: { target: true } })).map((x) => x.target));
  const once = async (key: string, fn: () => Promise<unknown>) => {
    if (done.has(key)) return;
    try { await fn(); await prisma.auditLog.create({ data: { actorId: S, action: "LOAD_CONTENT", target: key } }); }
    catch (e) { console.error(`[contenu] ${key} : échec, nouvel essai au prochain démarrage`, e); }
  };
  if ((await prisma.articleCategory.count()) > 0) for (const a of MORE_ARTICLES) await once("article:" + a.slug, async () => {
    const cat = await prisma.articleCategory.findUnique({ where: { slug: a.categorySlug } });
    if (!cat) throw new Error("rubrique absente : " + a.categorySlug);
    if (await prisma.article.findUnique({ where: { slug: a.slug } })) return;
    await prisma.article.create({ data: { slug: a.slug, categoryId: cat.id, titleFr: a.titleFr, bodyFr: a.bodyFr, sourcesJson: JSON.stringify(a.sources), reviewNote: a.reviewNote, status: "A_VALIDER" } });
  });
  for (const x of MORE_STORIES) await once("story:" + x.slug, async () => {
    if (await prisma.story.findUnique({ where: { slug: x.slug } })) return;
    await prisma.story.create({ data: { slug: x.slug, title: x.title, summary: x.summary, category: x.category, ageMin: x.ageMin, icon: x.icon, origin: x.origin, credit: x.credit, readMin: x.readMin, reviewNote: x.reviewNote ?? null, status: "A_VALIDER", chapters: { create: x.chapters.map((c, i) => ({ position: i + 1, title: c.title, body: c.body })) } } });
  });
  for (const n of INCOME2) await once("income2:" + n.slug, async () => {
    const data = { title: n.title, icon: n.icon, capitalMinFcfa: n.capitalMinFcfa, summary: n.summary, needsMd: n.needsMd, stepsMd: n.stepsMd, risksMd: n.risksMd, courseSlug: n.courseSlug ?? null, sourcesJson: JSON.stringify(n.sources) };
    const row = await prisma.incomeActivity.findUnique({ where: { slug: n.slug } });
    if (!row) { await prisma.incomeActivity.create({ data: { ...data, slug: n.slug, status: "A_VALIDER" } }); return; }
    const old = INCOME.find((o) => o.slug === n.slug);
    if (old && row.stepsMd === old.stepsMd && row.summary === old.summary && row.title === old.title) await prisma.incomeActivity.update({ where: { id: row.id }, data });
  });
  for (const [country, list] of Object.entries(CENTRES.top)) await once("centres:" + country, async () => {
    if (await prisma.healthCenter.count({ where: { country } })) return;
    await prisma.healthCenter.createMany({ data: (list as any[]).map((c, i) => ({ country, name: c.n, kind: c.k, city: c.r || "", lat: c.a ?? null, lng: c.o ?? null, sort: i + 1 })) });
  });
}
