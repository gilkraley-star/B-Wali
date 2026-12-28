import "./utils/asyncErrors"; // en premier : protège toutes les routes
import { startRetentionJob } from "./utils/retention";
import { loadNewContent } from "./utils/contentLoader";
import { startRates } from "./utils/money";
import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth";
import cycleRoutes from "./routes/cycle";
import contentRoutes from "./routes/content";
import forumRoutes from "./routes/forum";
import adminRoutes from "./routes/admin";
import proRoutes from "./routes/pro";
import catalogRoutes from "./routes/catalog";
import storiesRoutes from "./routes/stories";
import http from "http";
import { attachRealtime } from "./utils/realtime";
import assistantRoutes from "./routes/assistant";
import liveRoutes from "./routes/live";
import messagesRoutes from "./routes/messages";
import gamesRoutes from "./routes/games";
import ludoRoutes from "./routes/ludo";
import path from "path";
import { UPLOAD_DIR } from "./utils/uploads";
import { prisma } from "./db";
import { verifyToken } from "./utils/jwt";
import crypto from "crypto";
import { downloadPage } from "./utils/downloadPage";
import { ZodError } from "zod";

const app = express();
app.set("trust proxy", 1); // derrière Caddy : bonne adresse IP pour la limitation de débit

// CSP assouplie uniquement pour l'interface d'admin (page statique avec script intégré).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "blob:"], // blob: = aperçu d'une image choisie dans l'admin
        connectSrc: ["'self'"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors());
app.use(express.json({ limit: "6mb" })); // photos de profil envoyées en base64

// Limite de requêtes : comptée PAR COMPTE quand la personne est connectée. En Centrafrique, beaucoup
// de téléphones partagent la même adresse internet (opérateur mobile) : une limite par adresse
// bloquait des filles qui n'avaient rien fait.
function accountKey(req: express.Request): string | null {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return null;
  try { return "u:" + verifyToken(h.slice(7)).userId; } catch { return null; }
}
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1200,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => accountKey(req) || "ip:" + req.ip,
    message: { error: "Trop de demandes en peu de temps. Attends quelques minutes et réessaie." },
  })
);
// Mots de passe : 10 échecs par compte visé et par adresse en 15 min, puis on attend.
app.use(
  "/api/auth/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => "login:" + req.ip + ":" + String(req.body?.identifier || req.body?.email || "").trim().toLowerCase(),
    message: { error: "Trop d'essais. Attends 15 minutes avant de réessayer." },
  })
);

app.get("/api/health", (_req, res) => res.json({ status: "ok", app: "Wali API" }));

app.use("/api/auth", authRoutes);
app.use("/api/cycle", cycleRoutes);
app.use("/api/content", contentRoutes);
app.use("/api/forum", forumRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/pro", proRoutes);
app.use("/api/catalog", catalogRoutes);
app.use("/api/stories", storiesRoutes);
app.use("/api/games", gamesRoutes);
app.use("/api/ludo", ludoRoutes);
app.use("/api/live", liveRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/messages", messagesRoutes);

// Photos des comptes professionnels et interface d'administration web (/admin)
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "7d" }));
app.use("/admin", express.static(path.join(__dirname, "..", "public", "admin")));

// Page de téléchargement à partager (lien + code QR de l'appli).
app.get("/telecharger", (_req, res) => res.type("html").send(downloadPage()));

// Gestionnaire d'erreurs générique — ne jamais renvoyer de détails internes au client.
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (res.headersSent) return;
  if (err instanceof ZodError) return res.status(400).json({ error: "Informations manquantes ou incorrectes." });
  if (err?.type === "entity.too.large") return res.status(413).json({ error: "Fichier trop lourd." });
  if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "Demande illisible." });
  // La fille ne voit qu'un code court ; l'équipe retrouve l'erreur complète avec ce code dans les
  // journaux du serveur (docker logs … | grep CODE).
  const code = crypto.randomBytes(3).toString("hex").toUpperCase();
  console.error(`[erreur ${code}] ${_req.method} ${_req.path}`, err);
  res.status(500).json({ error: `Un problème est survenu de notre côté. Réessaie dans un instant. (code ${code})` });
});

// Dernier filet : une tâche de fond qui échoue ne doit pas arrêter le serveur pour tout le monde.
process.on("unhandledRejection", (e) => console.error("[promesse non gérée]", e));

const PORT = process.env.PORT || 4000;
const server = http.createServer(app);
attachRealtime(server);

// Dates du forum (lastActivityAt). Prisma écrit un NOMBRE (millisecondes) ; tout autre format le fait planter.
//  1. "1798488485811.000Z" : date abîmée par une ancienne version de cette réparation, à chaque redémarrage. On remet le nombre.
//  2. "2026-11-18 13:51:47" : date écrite par SQLite lui-même quand la colonne a été ajoutée. On la range aussi en nombre, pour que le tri reste juste.
// On ne touche JAMAIS à une ligne déjà rangée en nombre. Sans danger à relancer.
async function repairLegacyDates() {
  try {
    await prisma.$executeRawUnsafe(`UPDATE ForumPost SET lastActivityAt = CAST(lastActivityAt AS INTEGER) WHERE typeof(lastActivityAt) = 'text' AND lastActivityAt NOT LIKE '%-%'`);
    await prisma.$executeRawUnsafe(`UPDATE ForumPost SET lastActivityAt = CAST(strftime('%s', lastActivityAt) AS INTEGER) * 1000 WHERE typeof(lastActivityAt) = 'text' AND strftime('%s', lastActivityAt) IS NOT NULL`);
  } catch (e) {
    console.error("Réparation des dates du forum : échec (non bloquant)", e);
  }
}

// Les nouveaux contenus sont rangés AVANT d'ouvrir : la première visite voit tout.
repairLegacyDates().then(() => loadNewContent()).catch((e) => console.error("[contenu]", e)).finally(() => {
  server.listen(PORT, () => {
    console.log(`Wali API démarrée sur le port ${PORT}`);
    startRetentionJob();
    startRates();
  });
});
