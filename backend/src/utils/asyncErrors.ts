// À importer AVANT les routes (voir index.ts).
//
// Express 4 ignore les erreurs des fonctions "async" : la requête reste sans réponse et, avec
// Node 15+, l'erreur non rattrapée ARRÊTE le serveur entier. Ici, chaque route et chaque
// middleware renvoie automatiquement ses erreurs au gestionnaire d'erreurs général.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Layer = require("express/lib/router/layer");

const original = Layer.prototype.handle_request;
Layer.prototype.handle_request = function handle(req: any, res: any, next: any) {
  const fn = this.handle;
  if (typeof fn !== "function" || fn.length > 3) return original.call(this, req, res, next);
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === "function") out.catch((e: any) => next(e || new Error("Erreur inconnue")));
  } catch (e) {
    next(e);
  }
};

export {};
