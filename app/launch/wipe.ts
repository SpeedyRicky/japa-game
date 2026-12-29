// "Delete all my data": everything the game keeps is on this device, so deleting it here deletes it everywhere.
// The profile, saves, points, endings, settings, your own songs (IndexedDB) and the offline copy (service worker).
import { player } from "../audio/mymusic";

export async function deleteAllData() {
  player.pause();
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("japa.") || k.startsWith("japa-")) localStorage.removeItem(k);
    sessionStorage.clear();
  } catch { /* storage blocked */ }
  await new Promise<void>((done) => {
    try {
      const r = indexedDB.deleteDatabase("japa-music");
      r.onsuccess = r.onerror = r.onblocked = () => done();
    } catch { done(); }
  });
  try { for (const k of await caches.keys()) await caches.delete(k); } catch { /* no caches */ }
  try { for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister(); } catch { /* none */ }
}
