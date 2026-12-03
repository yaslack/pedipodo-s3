// Mise à jour de l'app installée sur le téléphone, sans la supprimer de l'écran d'accueil.
// Le site publie version.json à chaque déploiement ; on le compare à la version de ce téléphone.

export const APP_VERSION: string = __APP_VERSION__;

/** Version publiée sur le site, ou null (hors ligne, ou en développement). */
export async function latestVersion(): Promise<string | null> {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.v === 'string' ? j.v : null;
  } catch {
    return null;
  }
}

export async function updateAvailable(): Promise<boolean> {
  const v = await latestVersion();
  return !!v && v !== APP_VERSION;
}

/** Télécharge la nouvelle version (service worker), puis recharge. La progression (localStorage) n'est pas touchée. */
export async function applyUpdate(): Promise<void> {
  try {
    sessionStorage.setItem('pedipodo_updated_from', APP_VERSION);
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.update();
      const sw = reg.installing || reg.waiting;
      if (sw) {
        sw.postMessage({ type: 'SKIP_WAITING' });
        await new Promise<void>((resolve) => {
          const done = () => sw.state === 'activated' && resolve();
          sw.addEventListener('statechange', done);
          done();
          setTimeout(resolve, 10_000);
        });
      }
    }
  } catch {
    /* on recharge quand même */
  }
  location.reload();
}

/** Après un rechargement dû à une mise à jour : true une seule fois. */
export function justUpdated(): boolean {
  const from = sessionStorage.getItem('pedipodo_updated_from');
  if (!from) return false;
  sessionStorage.removeItem('pedipodo_updated_from');
  return from !== APP_VERSION;
}

/** Date lisible de la version (ex. « 3 déc. 18:05 »). */
export function versionLabel(v = APP_VERSION): string {
  const d = new Date(v);
  if (isNaN(d.getTime())) return v;
  return d.toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
