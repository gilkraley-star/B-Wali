import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db";
import { requireAuth, AuthRequest } from "../middleware/auth";
import * as L from "../games/ludoRooms";

const router = Router();
router.use(requireAuth);
const opts = z.object({ size: z.number().int().min(2).max(4), fast: z.boolean() });
async function nameOf(uid: string) { const u = await prisma.user.findUnique({ where: { id: uid }, select: { pseudonyme: true, anonymousDefault: true } }); return !u || u.anonymousDefault ? "Joueuse " + uid.slice(0, 3).toUpperCase() : u.pseudonyme; }
const h = (f: (req: AuthRequest) => any) => async (req: AuthRequest, res: any) => {
  try { res.json(await f(req)); } catch (e) { if (e instanceof L.LudoError) return res.status(e.status).json({ error: e.message }); throw e; }
};
const V = (r: any, req: AuthRequest) => L.view(r, req.userId!);

router.get("/mine", h((q) => { const r = L.current(q.userId!); return { room: r ? V(r, q) : null }; }));
router.post("/quick", h(async (q) => { const o = opts.parse(q.body); return V(L.quick(q.userId!, await nameOf(q.userId!), o.size, o.fast), q); }));
router.post("/create", h(async (q) => { const o = opts.parse(q.body); return V(L.create(q.userId!, await nameOf(q.userId!), o.size, o.fast), q); }));
router.post("/join", h(async (q) => { const { code } = z.object({ code: z.string().trim().length(4) }).parse(q.body); return V(L.join(code, q.userId!, await nameOf(q.userId!)), q); }));
router.get("/:code", h((q) => V(L.roomOf(q.params.code, q.userId!), q)));
router.post("/:code/start", h((q) => { const r = L.roomOf(q.params.code, q.userId!); L.start(r, q.userId!); return V(r, q); }));
router.post("/:code/back", h((q) => { const r = L.roomOf(q.params.code, q.userId!); L.comeBack(r, q.userId!); return V(r, q); }));
router.post("/:code/roll", h((q) => { const r = L.roomOf(q.params.code, q.userId!); L.act(r, q.userId!, "roll"); return V(r, q); }));
router.post("/:code/move", h((q) => { const { i } = z.object({ i: z.number().int().min(0).max(3) }).parse(q.body); const r = L.roomOf(q.params.code, q.userId!); L.act(r, q.userId!, "move", i); return V(r, q); }));
router.post("/:code/say", h((q) => { const { m } = z.object({ m: z.number().int().min(0).max(L.SAYS.length - 1) }).parse(q.body); const r = L.roomOf(q.params.code, q.userId!); L.say(r, q.userId!, m); return V(r, q); }));
router.post("/:code/leave", h((q) => { L.leave(L.roomOf(q.params.code, q.userId!), q.userId!); return { ok: true }; }));
export default router;
