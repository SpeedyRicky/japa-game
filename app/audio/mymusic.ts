// "My music": songs the player adds from their own phone or computer, kept on the device (IndexedDB, never
// uploaded) and played in order, round and round, in place of the game's soundtrack.

export interface MyTrack { id: string; name: string }
interface Stored extends MyTrack { blob: Blob; added: number }

const DB_NAME = "japa-music";
const STORE = "tracks";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = run(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(r ? r.result : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

async function all(): Promise<Stored[]> {
  const rows = ((await tx("readonly", (s) => s.getAll())) ?? []) as Stored[];
  return rows.sort((a, b) => a.added - b.added);
}

/** The songs added so far, in the order they were added. */
export async function listTracks(): Promise<MyTrack[]> {
  try { return (await all()).map(({ id, name }) => ({ id, name })); } catch { return []; }
}

/** Adds songs picked by the player. Returns how many were added (non-audio files are skipped). */
export async function addTracks(files: FileList | File[]): Promise<number> {
  const audio = [...files].filter((f) => f.type.startsWith("audio/") || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$/i.test(f.name));
  let n = 0;
  for (const f of audio) {
    const row: Stored = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: f.name.replace(/\.[^.]+$/, ""), blob: f, added: Date.now() + n };
    await tx("readwrite", (s) => s.put(row));
    n += 1;
  }
  if (n) await player.reload();
  return n;
}

export async function removeTrack(id: string) {
  await tx("readwrite", (s) => s.delete(id));
  await player.reload();
}

// --- the player --------------------------------------------------------------------------------------------------
type Listener = () => void;

class MyMusicPlayer {
  readonly el: HTMLAudioElement | null = typeof Audio !== "undefined" ? new Audio() : null;
  private urls: { id: string; url: string; name: string }[] = [];
  private index = 0;
  private wanted = false;
  private listeners = new Set<Listener>();

  constructor() {
    if (!this.el) return;
    this.el.preload = "auto";
    // One song after another, then back to the first.
    this.el.addEventListener("ended", () => this.next());
    this.el.addEventListener("error", () => { if (this.urls.length > 1) this.next(); });
    void this.reload();
    // Read-only status for the browser tests, like the engine's __japaAudio.
    const el = this.el;
    (window as unknown as { __japaMyMusic?: object }).__japaMyMusic = { get playing() { return !el.paused; }, current: () => this.current };
  }

  /** The song playing now, if any. */
  get current(): string | null { return this.urls[this.index]?.name ?? null; }
  get count() { return this.urls.length; }

  onChange(l: Listener) { this.listeners.add(l); return () => { this.listeners.delete(l); }; }
  private changed() { this.listeners.forEach((l) => l()); }

  async reload() {
    if (!this.el) return;
    let rows: Stored[] = [];
    try { rows = await all(); } catch { /* storage blocked */ }
    const playingId = this.urls[this.index]?.id;
    this.urls.forEach((u) => URL.revokeObjectURL(u.url));
    this.urls = rows.map((r) => ({ id: r.id, name: r.name, url: URL.createObjectURL(r.blob) }));
    const keep = this.urls.findIndex((u) => u.id === playingId);
    this.index = keep >= 0 ? keep : 0;
    if (keep < 0) this.load();
    else this.el.src = this.urls[keep].url; // the old link was revoked: point at the new one
    if (this.wanted) this.play();
    this.changed();
  }

  private load() {
    if (!this.el) return;
    const t = this.urls[this.index];
    if (t) this.el.src = t.url;
    else { this.el.pause(); this.el.removeAttribute("src"); }
  }

  /** Starts (or keeps) playing. Phones only allow this inside a tap, which is when the game calls it. */
  play() {
    this.wanted = true;
    if (!this.el || !this.urls.length) return;
    if (!this.el.src) this.load();
    if (this.el.paused) void this.el.play().catch(() => {});
  }

  pause() {
    this.wanted = false;
    this.el?.pause();
  }

  next() {
    if (!this.urls.length) return;
    this.index = (this.index + 1) % this.urls.length;
    this.load();
    if (this.wanted) void this.el?.play().catch(() => {});
    this.changed();
  }
}

/** The one player for the whole page (created in the browser only). */
export const player = new MyMusicPlayer();
