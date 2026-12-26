// Lien qui donne toujours la dernière version publiée de l'APK.
const LATEST_APK = "https://github.com/gilkraley-star/B-Wali/releases/latest/download/Wali.apk";

function apkUrl(): string {
  const u = process.env.DOWNLOAD_URL || "";
  // Ancien réglage = page GitHub des versions, illisible pour une fille : on donne le fichier directement.
  if (!/^https:\/\/[^\s"'<>]+$/.test(u) || /github\.com\/[^/]+\/[^/]+\/releases\/?$/.test(u)) return LATEST_APK;
  return u;
}

export function downloadPage(): string {
  const site = "https://" + (process.env.PUBLIC_HOST || "bewali.naxaci.com");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Télécharger Wali</title>
<meta name="description" content="Ton cycle, ta santé, tes questions : une appli gratuite et privée pour les filles et les femmes.">
<meta property="og:title" content="Wali 💗 Mon corps, ma santé, ma communauté">
<meta property="og:description" content="Une appli gratuite et privée pour les filles et les femmes. Touche pour l'installer.">
<meta property="og:image" content="${site}/admin/logo.png"><meta property="og:url" content="${site}/telecharger">
<link rel="icon" href="/admin/favicon.png">
<style>
*{box-sizing:border-box}body{margin:0;background:#FFF6F0;color:#3B1D33;font:16px/1.5 system-ui,-apple-system,Roboto,sans-serif}
main{max-width:460px;margin:0 auto;padding:36px 22px 48px;text-align:center}
img{height:112px}h1{font-size:30px;line-height:1.15;margin:14px 0 6px}p{margin:0}
.go{display:block;margin:26px 0 8px;padding:17px;border-radius:999px;background:linear-gradient(135deg,#FF5470,#FF8A5B);color:#fff;font-weight:800;font-size:18px;text-decoration:none}
.go:focus-visible{outline:3px solid #3B1D33;outline-offset:3px}
small{color:#6E5C68}ol{text-align:left;background:#fff;border-radius:22px;padding:20px 20px 20px 42px;margin:26px 0 16px}li+li{margin-top:12px}
.ios{background:#F3E4FF;border-radius:18px;padding:14px 16px;font-size:14px;text-align:left}
</style></head><body><main>
<img src="/admin/logo.png" alt="Logo Wali"><h1>Wali</h1><p>Ton cycle, ta santé, tes questions. Gratuit et privé.</p>
<a class="go" href="${apkUrl()}">Télécharger l'appli</a><small>Pour téléphone Android</small>
<ol><li>Touche le bouton, puis attends la fin du téléchargement.</li><li>Ouvre le fichier <b>Wali.apk</b>.</li><li>Si ton téléphone demande une autorisation, accepte d'installer depuis cette source.</li><li>Touche « Installer », puis « Ouvrir ».</li></ol>
<p class="ios">Tu as un iPhone ? Wali n'est pas encore disponible sur iPhone.</p>
</main></body></html>`;
}
