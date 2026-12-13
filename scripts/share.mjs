#!/usr/bin/env node
/**
 * Partage MedIA Care en ligne via ngrok, sur UNE seule adresse :
 *   https://<sous-domaine>.ngrok-free.app/               -> espace médecin (+ admin)
 *   https://<sous-domaine>.ngrok-free.app/etablissement  -> espace hôpital
 *
 * Usage (depuis la racine du projet) :
 *   npm run share          build de production + vite preview (recommandé : rapide à distance)
 *   npm run share -- --dev serveur de développement (rechargement à chaud, plus lent à distance)
 *
 * Prérequis : ngrok installé et authentifié une fois (`ngrok config add-authtoken <jeton>`).
 * Variable optionnelle : NGROK_DOMAIN=mon-domaine.ngrok-free.app (domaine statique gratuit).
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FRONT = path.join(ROOT, 'apps', 'doctor-web');
const BACK = path.join(ROOT, 'backend');
const DEV = process.argv.includes('--dev');
const FRONT_PORT = DEV ? 3001 : 4173;
const API = 'http://127.0.0.1:8000';
const isWindows = process.platform === 'win32';
const children = [];
// Lu par l'API (app/core/config.py) : les liens des e-mails pointent vers le tunnel.
const PUBLIC_URL_FILE = path.join(BACK, '.public_url');

const log = (msg) => console.log(`\x1b[36m[share]\x1b[0m ${msg}`);
const warn = (msg) => console.log(`\x1b[33m[share] ⚠ ${msg}\x1b[0m`);

function start(command, args, cwd, label, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd,
    shell: isWindows,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.on('data', (d) => process.env.SHARE_VERBOSE && process.stdout.write(`[${label}] ${d}`));
  child.stderr.on('data', (d) => process.env.SHARE_VERBOSE && process.stderr.write(`[${label}] ${d}`));
  child.on('exit', (code) => code && code !== 0 && warn(`${label} s'est arrêté (code ${code}). Relancez avec SHARE_VERBOSE=1 pour le détail.`));
  children.push(child);
  return child;
}

async function reachable(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return res.status < 500;
  } catch {
    return false;
  }
}

async function waitFor(url, label, seconds = 90) {
  for (let i = 0; i < seconds; i += 1) {
    if (await reachable(url)) return;
    await sleep(1000);
  }
  throw new Error(`${label} ne répond pas (${url}).`);
}

function stopAll() {
  fs.rmSync(PUBLIC_URL_FILE, { force: true });
  for (const child of children) {
    if (child.exitCode !== null) continue;
    if (isWindows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGTERM');
  }
}

process.on('SIGINT', () => {
  log('Arrêt du partage…');
  stopAll();
  process.exit(0);
});

async function main() {
  // 1. API (écoute uniquement en local : elle n'est jamais exposée directement, seulement via le proxy)
  if (await reachable(`${API}/`)) {
    log('API déjà démarrée sur le port 8000.');
  } else {
    log('Démarrage de l’API…');
    start('python', ['-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8000'], BACK, 'api');
    await waitFor(`${API}/`, 'L’API');
  }

  // 2. Frontend
  if (await reachable(`http://127.0.0.1:${FRONT_PORT}/`)) {
    log(`Frontend déjà disponible sur le port ${FRONT_PORT}.`);
  } else if (DEV) {
    log('Démarrage du serveur de développement…');
    start('npx', ['vite', '--port', '3001', '--strictPort'], FRONT, 'vite');
    await waitFor('http://127.0.0.1:3001/', 'Le serveur de développement');
  } else {
    log('Compilation de production du frontend (1 à 2 minutes)…');
    const build = spawnSync('npx', ['vite', 'build'], { cwd: FRONT, shell: isWindows, stdio: 'inherit' });
    if (build.status !== 0) throw new Error('La compilation du frontend a échoué.');
    start('npx', ['vite', 'preview', '--port', '4173', '--strictPort', '--host', '127.0.0.1'], FRONT, 'preview');
    await waitFor('http://127.0.0.1:4173/', 'Le serveur de prévisualisation');
  }

  // 3. Sécurité : pas d'exposition publique avec le mot de passe administrateur par défaut.
  //    (Contrôle avant l'ouverture du tunnel. Dérogation volontaire : SHARE_ALLOW_DEFAULT_ADMIN=1.)
  try {
    const res = await fetch(`${API}/api/v1/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'jb.dmin@media-care.cg', password: 'Admin123' }),
    });
    if (res.ok && !process.env.SHARE_ALLOW_DEFAULT_ADMIN) {
      throw new Error(
        'Le compte administrateur (jb.dmin@media-care.cg) utilise encore le mot de passe par défaut « Admin123 », ' +
          'connu de tous. Changez-le dans l’espace admin > « Mon compte admin », puis relancez `npm run share`.'
      );
    }
    if (res.ok) warn('Mot de passe administrateur par défaut toujours actif (dérogation SHARE_ALLOW_DEFAULT_ADMIN).');
  } catch (err) {
    if (err instanceof Error && err.message.includes('Admin123')) throw err;
  }

  // 4. Tunnel ngrok
  log('Ouverture du tunnel ngrok…');
  const ngrokArgs = ['http', String(FRONT_PORT), '--log', 'stdout'];
  if (process.env.NGROK_DOMAIN) ngrokArgs.push(`--url=https://${process.env.NGROK_DOMAIN}`);
  start('ngrok', ngrokArgs, ROOT, 'ngrok');

  let publicUrl = null;
  for (let i = 0; i < 30 && !publicUrl; i += 1) {
    await sleep(1000);
    try {
      const res = await fetch('http://127.0.0.1:4040/api/tunnels', { signal: AbortSignal.timeout(2000) });
      const data = await res.json();
      publicUrl = data.tunnels?.find((t) => t.public_url?.startsWith('https://'))?.public_url ?? null;
    } catch {
      /* tunnel pas encore prêt */
    }
  }
  if (!publicUrl) {
    throw new Error(
      'Tunnel ngrok indisponible. Vérifiez votre jeton (`ngrok config add-authtoken …`) et qu’aucun autre tunnel ne tourne.'
    );
  }
  fs.writeFileSync(PUBLIC_URL_FILE, publicUrl, 'utf8');

  console.log(`
\x1b[32m✔ MedIA Care est en ligne\x1b[0m
  Espace médecin / admin : ${publicUrl}/
  Espace hôpital         : ${publicUrl}/etablissement
  Inspection ngrok       : http://127.0.0.1:4040

  • Un même navigateur ne garde qu’une session : utilisez une fenêtre privée pour tester les deux espaces en parallèle.
  • ngrok affiche une page d’avertissement à la première visite : cliquez sur « Visit Site ».
  • Ctrl+C pour tout arrêter.
`);
}

main().catch((err) => {
  console.error(`\x1b[31m[share] ${err.message}\x1b[0m`);
  stopAll();
  process.exit(1);
});
