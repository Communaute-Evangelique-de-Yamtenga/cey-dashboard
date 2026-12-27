// Imite, en mémoire, Supabase (connexion, lecture) et l'API d'administration de cey-website.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";

const iso = (days, hours = 0) => new Date(Date.now() + days * 86_400_000 - hours * 3_600_000).toISOString();
const day = (days) => iso(days).slice(0, 10);
const image = (label, color = "#2e3192") =>
  `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600"><rect width="100%" height="100%" fill="${color}"/><text x="50%" y="50%" fill="#fff" font-family="sans-serif" font-size="56" font-weight="700" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`).toString("base64")}`;
const rows = (list) => list.map((row, i) => ({ id: randomUUID(), created_at: iso(-i), ordre: i + 1, ...row }));

const vide = { public_cible: "À préciser", rendez_vous: "Jour & heure à préciser", photo_principale: null, photo_bureau: null };
const db = {
  annonces: rows([
    { text: "Annonce fictive : grande soirée d'évangélisation samedi à 15h.", date: "26/12/2026", active: true },
    { text: "Annonce fictive : culte d'action de grâces dimanche prochain.", date: "24/12/2026", active: true },
    { text: "Annonce fictive : inscriptions ouvertes pour le camp biblique des jeunes.", date: "20/12/2026", active: false },
  ]),
  evenements: rows([
    { title: "Culte d'action de grâces", description: "À l'issue du culte de dimanche", date: day(5), tag: "Action de grâces", tag_accent: "blue" },
    { title: "Bénédiction nuptiale", description: "Temple principal · 10h00", date: day(12), tag: "Mariage", tag_accent: "navy" },
    { title: "Camp biblique des jeunes", description: "Une semaine de formation", date: day(38), tag: "Jeunesse", tag_accent: "blue" },
    { title: "Soirée d'évangélisation", description: "Terrain de Yamtenga", date: day(-9), tag: "Évangélisation", tag_accent: "red" },
  ]),
  messages_contact: rows([
    { nom: "Prénom NOM 1", contact: "visiteur@example.com", message: "Bonjour, je souhaite rejoindre la structure JAD (Jeunesse des Assemblées de Dieu).", lu: false, created_at: iso(0, 2) },
    { nom: "Prénom NOM 2", contact: "+226 00 00 00 00", message: "Bonjour, à quelle heure commence le culte en français ?\n\nMerci d'avance.", lu: false, created_at: iso(-1) },
    { nom: "Prénom NOM 3", contact: "famille@example.com", message: "Merci pour votre accueil dimanche dernier.", lu: true, created_at: iso(-4) },
  ]),
  pasteurs: rows([
    { name: "Prénom NOM 1", role: "Pasteur principal", description: "Texte fictif.", photo: image("P1") },
    { name: "Prénom NOM 2", role: "Pasteur adjoint", description: "Texte fictif.", photo: "" },
  ]),
  programme: rows([
    { day: "Mardi", title: "Étude biblique", hours: "19h00 – 20h30" },
    { day: "Mercredi", title: "Prière d'intercession", hours: "À partir de 9h30" },
    { day: "Dimanche", title: "Culte en français", hours: "07h30 – 10h00" },
  ]),
  localisations: rows([
    { label: "Temple principal", type: "principal", iframe_url: "https://www.google.com/maps/embed?pb=demo", adresse: "Quartier Yamtenga — Ouagadougou" },
    { label: "Annexe fictive", type: "annexe", iframe_url: "https://www.google.com/maps/embed?pb=demo", adresse: "Ouagadougou" },
  ]),
  infos_contact: rows([{ adresse: "Quartier Yamtenga, Ouagadougou", telephone: "+226 00 00 00 00", horaires: "Lundi – vendredi : 9h00 – 17h00", facebook: "https://www.facebook.com/", youtube: "https://www.youtube.com/", tiktok: "" }]),
  hero_image: rows([{ url: image("Image à la une"), caption: "Mois de prière" }]),
  temple_image: rows([{ url: image("Nouveau temple", "#b4322a"), caption: "" }]),
  chantier_photos: rows([{ url: image("Fondations", "#11143d"), caption: "Fondations" }, { url: image("Murs", "#11143d"), caption: "" }]),
  structures: [
    { slug: "jad", id_sigle: "JAD", full_name: "Jeunesse des Assemblées de Dieu", public_cible: "Adolescents et jeunes", rendez_vous: "Samedi · 15h00", description: "Présentation fictive.", mission: "Mission fictive.", photo_principale: image("JAD"), photo_bureau: null },
    { slug: "asc", id_sigle: "ASC", full_name: "Association des Servantes de Christ", ...vide, public_cible: "Femmes de l'église", description: "Présentation de la structure ASC à compléter.", mission: "Mission à compléter." },
    { slug: "denad", id_sigle: "DENAD", full_name: "Signification à compléter", ...vide, description: "Présentation de la structure DENAD à compléter.", mission: "Mission à compléter." },
    { slug: "mheb", id_sigle: "MHEB", full_name: "Signification à compléter", ...vide, description: "Présentation de la structure MHEB à compléter.", mission: "Mission à compléter." },
  ],
  structure_activites: rows([{ structure_slug: "jad", title: "Rencontre hebdomadaire", date: "Chaque samedi", description: "Louange et partage.", photo: null, type: "upcoming" }]),
  structure_bureau: rows([{ structure_slug: "jad", role: "Responsable", nom: "Prénom NOM", mission: "Coordonne la structure.", photo: null }]),
  structure_galerie: rows([{ structure_slug: "jad", url: image("Galerie") }]),
  utilisateurs: rows([
    { email: "admin@demo.test", role: "admin", status: "actif" },
    { email: "editeur@demo.test", role: "editeur", status: "actif" },
    { email: "invite@demo.test", role: "lecteur", status: "en_attente", invitationExpired: false },
    { email: "expire@demo.test", role: "lecteur", status: "en_attente", invitationExpired: true },
  ]),
};
// Nom de route → table. Les images uniques renvoient un objet, pas une liste.
const TABLES = { "messages-contact": "messages_contact", localisations: "localisations", "infos-contact": "infos_contact", "hero-image": "hero_image", "temple-image": "temple_image", "chantier-photos": "chantier_photos", "structure-activites": "structure_activites", "structure-bureau": "structure_bureau", "structure-galerie": "structure_galerie" };
const SINGLE = new Set(["infos-contact", "hero-image", "temple-image"]);

const users = new Map();
function userFor(email) {
  if (!users.has(email)) users.set(email, { id: randomUUID(), aud: "authenticated", role: "authenticated", email, app_metadata: {}, user_metadata: { display_name: "Compte démo" }, created_at: iso(-30) });
  return users.get(email);
}
const b64 = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function sessionFor(email) {
  const user = userFor(email);
  const exp = Math.floor(Date.now() / 1000) + 86_400;
  return { access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, email, exp, role: "authenticated", aud: "authenticated" })}.${b64("demo")}`, token_type: "bearer", expires_in: 86_400, expires_at: exp, refresh_token: email, user };
}
function emailFrom(req) {
  try { return JSON.parse(Buffer.from(req.headers.authorization.split(".")[1], "base64url")).email ?? null; } catch { return null; }
}
const roleOf = (email) => ({ admin: "admin", editeur: "editeur", lecteur: "lecteur" })[email.split("@")[0]] ?? "super_admin";

async function handle(req, url, raw) {
  const type = req.headers["content-type"] ?? "";
  const body = type.includes("json") && raw.length ? JSON.parse(raw) : {};
  const path = url.pathname;
  const denied = [400, { error: "Email ou mot de passe incorrect.", error_code: "invalid_credentials", msg: "Invalid login credentials" }];

  if (path === "/auth/v1/token") {
    if (url.searchParams.get("grant_type") === "refresh_token") return [200, sessionFor(body.refresh_token)];
    return body.password === "faux" ? denied : [200, sessionFor(body.email)];
  }
  if (path === "/auth/v1/logout") return [204];
  if (path === "/api/admin/login") return body.password === "faux" ? denied : [200, { session: sessionFor(body.email.trim().toLowerCase()) }];
  if (path.startsWith("/api/admin/password-reset/")) return [200, { success: true, resetToken: "demo" }];
  if (path === "/") return [302, null, { Location: "http://localhost:3000" }];

  const email = emailFrom(req);
  if (!email) return [401, { error: "Non autorisé" }];
  if (path === "/auth/v1/user") {
    const user = userFor(email);
    if (req.method === "PUT") Object.assign(user.user_metadata, body.data);
    return [200, user];
  }

  if (path.startsWith("/rest/v1/")) {
    let list = [...(db[path.slice(9)] ?? [])];
    for (const [key, value] of url.searchParams) {
      if (value.startsWith("eq.")) list = list.filter((r) => String(r[key]) === value.slice(3));
      if (value.startsWith("gte.")) list = list.filter((r) => String(r[key]) >= value.slice(4));
    }
    const [column, direction] = (url.searchParams.get("order") ?? "").split(".");
    if (column) list.sort((a, b) => String(a[column]).localeCompare(String(b[column])) * (direction === "desc" ? -1 : 1));
    const total = list.length;
    list = list.slice(0, Number(url.searchParams.get("limit") ?? total));
    return [200, list, { "Content-Range": `0-${Math.max(0, list.length - 1)}/${total}` }];
  }

  const name = path.replace("/api/admin/", "");
  if (name === "me/role") return [200, { role: roleOf(email) }];
  if (name === "activation") return [200, { activatedAccountContext: "demo" }];
  if (name === "upload") {
    const form = await new Response(raw, { headers: { "Content-Type": type } }).formData();
    const file = form.get("file");
    return [200, { url: `data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}` }];
  }

  const table = db[TABLES[name] ?? name];
  if (!table) return [404, { error: "Introuvable" }];
  const find = () => table.find((r) => (name === "structures" ? r.slug === body.slug : r.id === body.id));
  switch (req.method) {
    case "GET": {
      const slug = url.searchParams.get("slug");
      // Même tri que l'API du site.
      if (name === "evenements") table.sort((a, b) => a.date.localeCompare(b.date));
      if (["programme", "pasteurs"].includes(name)) table.sort((a, b) => a.ordre - b.ordre);
      if (name === "utilisateurs") return [200, [{ id: userFor(email).id, email, role: roleOf(email), status: "actif", created_at: iso(-90) }, ...table.filter((u) => u.email !== email)]];
      return [200, SINGLE.has(name) ? table[0] ?? null : slug ? table.filter((r) => r.structure_slug === slug) : table];
    }
    case "POST": {
      if (SINGLE.has(name)) table.length = 0;
      const row = { id: randomUUID(), created_at: iso(0), ...(name === "utilisateurs" ? { status: "en_attente" } : {}), ...body };
      if (name === "pasteurs") row.ordre = Math.max(0, ...table.map((r) => r.ordre)) + 1;
      table.unshift(row);
      return [200, row];
    }
    case "PUT":
    case "PATCH": {
      const row = find();
      return row ? [200, Object.assign(row, body)] : [404, { error: "Introuvable" }];
    }
    case "DELETE": {
      if (SINGLE.has(name)) table.length = 0;
      else if (find()) table.splice(table.indexOf(find()), 1);
      return [200, { success: true }];
    }
  }
  return [405, { error: "Méthode non gérée" }];
}

export function startServer(port) {
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const cors = {
      "Access-Control-Allow-Origin": req.headers.origin ?? "*",
      "Access-Control-Allow-Methods": "GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] ?? "*",
    };
    if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
    let result;
    try {
      result = await handle(req, new URL(req.url, `http://localhost:${port}`), Buffer.concat(chunks));
    } catch (error) {
      console.error("[demo]", req.method, req.url, error);
      result = [500, { error: "Erreur du serveur de démo" }];
    }
    const [status, data, headers] = result;
    res.writeHead(status, { ...cors, "Content-Type": "application/json", ...headers });
    res.end(data == null || req.method === "HEAD" ? (status === 200 && req.method !== "HEAD" ? "null" : undefined) : JSON.stringify(data));
  });
  // Accessible uniquement depuis cet ordinateur.
  return new Promise((resolve, reject) => server.once("error", reject).listen(port, "localhost", resolve));
}
