// Lance le tableau de bord en local SANS clés, avec des données fictives : `pnpm dev:demo`
// Connexion : n'importe quel e-mail et mot de passe. Le début de l'e-mail choisit le rôle :
// admin@…, editeur@…, lecteur@… (sinon Super Admin). Le mot de passe « faux » simule une erreur.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { startServer } from "./server.mjs";

const port = process.env.PORT || "3001";
const apiPort = process.env.DEMO_API_PORT || "3002";
const apiUrl = `http://localhost:${apiPort}`;
await startServer(Number(apiPort));

const child = spawn(process.execPath, [createRequire(import.meta.url).resolve("next/dist/bin/next"), "dev", "-p", port], {
  stdio: "inherit",
  env: {
    ...process.env,
    // Prioritaires sur .env.local : la démo ne touche jamais la vraie base.
    NEXT_PUBLIC_SUPABASE_URL: apiUrl,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "demo",
    NEXT_PUBLIC_CEY_WEBSITE_URL: apiUrl,
    NEXT_DEPLOYMENT_ID: `demo-${Date.now()}`,
  },
});
console.log(`[demo] Données fictives, gardées en mémoire jusqu'à l'arrêt — http://localhost:${port}`);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
