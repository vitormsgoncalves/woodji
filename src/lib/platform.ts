// Ligação às capacidades da página publicada (db, user, assets, sample).
// Cada uma pode faltar: a interface degrada em vez de partir.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Unsub = () => void;
export interface DocSnap { id: string; exists: boolean; data(): any; metadata: { fromCache: boolean } }
export interface QuerySnap { docs: DocSnap[]; metadata: { fromCache: boolean } }
export interface DocRef {
  get(): Promise<DocSnap>;
  set(d: Record<string, unknown>): Promise<void>;
  update(d: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
  onSnapshot(n: (s: DocSnap) => void, e?: (err: any) => void): Unsub;
}
export interface ColRef { onSnapshot(n: (s: QuerySnap) => void, e?: (err: any) => void): Unsub }
export interface DB { doc(p: string): DocRef; collection(p: string): ColRef }
export interface UserCap {
  id(): Promise<string | null>;
  me(): Promise<{ name?: string; email?: string }>;
  canEdit(): Promise<boolean>;
  isOwner(): Promise<boolean>;
}
export interface Assets { upload(b: Blob): Promise<{ id: string; url: string; sizeBytes: number; contentType: string }> }
export type Sample = ((input: string, opts?: any) => Promise<{ text: string }>) & {
  json?: (input: string, opts?: any) => Promise<any>;
  limits?: () => Promise<{ images?: boolean }>;
};

declare global { interface Window { claude?: { use(name: string): Promise<any> } } }

async function use<T>(name: string): Promise<T | null> {
  // window.claude aparece depois do primeiro ciclo; espera até 10 s.
  for (let i = 0; i < 50 && !window.claude; i++) await new Promise((r) => setTimeout(r, 200));
  if (!window.claude) return null;
  try { return (await window.claude.use(name)) as T | null; } catch { return null; }
}

export interface Platform {
  db: DB | null;
  user: UserCap | null;
  assets: Assets | null;
  sample: Sample | null;
  uid: string | null;
  isAdmin: boolean;
  me: { name?: string; email?: string };
}

let cached: Promise<Platform> | null = null;
export const IS_DEMO = import.meta.env.VITE_DEMO === '1';
export function connect(): Promise<Platform> {
  if (cached) return cached;
  if (IS_DEMO) { cached = import('./demo').then((m) => m.demoPlatform()); return cached; }
  cached = (async () => {
    const [db, user, assets, sample] = await Promise.all([
      use<DB>('db'), use<UserCap>('user'), use<Assets>('assets'), use<Sample>('sample'),
    ]);
    let uid: string | null = null, isAdmin = false, me = {};
    if (user) {
      try { uid = await user.id(); } catch { /* sem id */ }
      try { isAdmin = (await user.canEdit()) ?? false; } catch { /* não é admin */ }
      try { me = (await user.me()) ?? {}; } catch { /* sem perfil */ }
    }
    return { db, user, assets, sample, uid, isAdmin, me };
  })();
  return cached;
}

import { demoFiles } from './demo';
import { useEffect, useState } from 'react';

// Endereços dos ficheiros. No Claude e na demo são imediatos; no Supabase os
// ficheiros privados precisam de um link assinado, pedido uma vez e guardado.
const urlCache = new Map<string, string>();
const pending = new Set<string>();
const urlSubs = new Set<() => void>();
let resolver: ((id: string) => Promise<string>) | null = null;
export function setUrlResolver(r: (id: string) => Promise<string>) { resolver = r; }

export function blobUrl(id: string): string {
  // Ficheiros publicados com o site (pasta public/): caminho relativo, igual em todas as versões.
  if (id.startsWith('static/')) return id.slice(7);
  const d = demoFiles.get(id);
  if (d) return d;
  if (!resolver) return '/_blob/' + encodeURIComponent(id);
  const c = urlCache.get(id);
  if (c) return c;
  if (!pending.has(id)) {
    pending.add(id);
    resolver(id).then((u) => { urlCache.set(id, u); urlSubs.forEach((f) => f()); }).catch(() => pending.delete(id));
  }
  return '';
}
/** Volta a desenhar o componente quando chega um link de ficheiro. */
export function useFileUrls() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((x) => x + 1); urlSubs.add(f); return () => { urlSubs.delete(f); }; }, []);
}
