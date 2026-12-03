// Modo de demonstração (GitHub Pages): sem o Claude por trás, os dados ficam
// só no navegador de quem abre a página (localStorage). Tudo o que aqui está é fictício.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DB, Platform, QuerySnap, DocSnap } from './platform';

const KEY = 'woodji-demo-v1';
export const demoFiles = new Map<string, string>();

function seed(): Record<string, any> {
  const now = Date.now(), D = 86400000;
  const it = (id: string, desc: string, shape: string, w: number, h: number, d: number, unit: number, material = 'mdf18') => ({ id, desc, shape, material, w, h, d, qty: 1, unit });
  const q = (items: any[], iss: number) => ({ items, labor: 120000, finish: 25000, delivery: 15000, discount: 0, vat: true, leadDays: 21, validDays: 15, notes: 'Acabamento em verniz mate. Confirmamos as medidas no local antes de cortar.', issuedAt: iss });
  return {
    'clients/demo': {
      profile: { name: 'Cliente de demonstração', phone: '923 000 000', email: '', nif: '', address: '', city: 'Luanda', company: '', notes: '' },
      orders: {
        a1: { id: 'a1', code: 'WJ-DEMO-0001', title: 'Roupeiro do quarto', category: 'Roupeiro / closet', description: 'Roupeiro de 3 portas para um nicho, com 2 gavetas e varão. Branco mate.', files: [], createdAt: now - 5 * D, dims: { w: 180, h: 220, d: 60 } },
        a2: { id: 'a2', code: 'WJ-DEMO-0002', title: 'Mesa de jantar', category: 'Mesa', description: 'Mesa para 6 pessoas em madeira maciça.', files: [], createdAt: now - 44 * D },
      },
    },
    'quotes/demo': {
      orders: {
        a1: { status: 'orcamentado', quote: q([it('i1', 'Roupeiro 3 portas', 'movel', 180, 220, 60, 365000)], now - 2 * D), history: [{ status: 'recebido', at: now - 5 * D }, { status: 'em_analise', at: now - 4 * D }, { status: 'orcamentado', at: now - 2 * D, note: 'Orçamento enviado' }] },
        a2: { status: 'em_producao', quote: q([it('i2', 'Mesa de jantar', 'mesa', 180, 76, 90, 290000, 'mussivi')], now - 40 * D), paidAt: now - 30 * D, paidAmount: 512000, deliveryDate: now + 2 * D, history: [{ status: 'recebido', at: now - 44 * D }, { status: 'orcamentado', at: now - 40 * D }, { status: 'pago', at: now - 30 * D }, { status: 'em_producao', at: now - 25 * D }] },
      },
    },
    'portfolio/p1': { title: 'Mesa de jantar em mussivi', category: 'Mesa', description: 'Exemplo fictício.', material: 'mussivi', dims: { w: 220, h: 76, d: 100 }, place: 'Luanda', photos: [], published: true, deliveredAt: now - 20 * D },
    'portfolio/p2': { title: 'Cozinha em MDF hidrófugo', category: 'Móvel de cozinha', description: 'Exemplo fictício.', material: 'mdfh', place: 'Luanda', photos: [], published: true, deliveredAt: now - 50 * D },
    'portfolio/p3': { title: 'Deck em kambala', category: 'Outro', description: 'Exemplo fictício.', material: 'kambala', place: 'Luanda', photos: [], published: true, deliveredAt: now - 80 * D },
  };
}

export function demoPlatform(): Platform {
  let store: Record<string, any>;
  try { store = JSON.parse(localStorage.getItem(KEY) || 'null') ?? seed(); } catch { store = seed(); }
  const listeners = new Set<() => void>();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* sem espaço: fica só em memória */ } };
  const notify = () => { persist(); listeners.forEach((f) => f()); };
  const clone = (v: any) => JSON.parse(JSON.stringify(v));
  const merge = (a: any, b: any) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') merge(a[k], b[k]); else a[k] = b[k]; } };
  const snap = (path: string): DocSnap => ({ id: path.split('/').pop()!, exists: path in store, data: () => (path in store ? clone(store[path]) : undefined), metadata: { fromCache: false } });
  const db: DB = {
    doc: (path) => ({
      get: async () => snap(path),
      set: async (d) => { store[path] = clone(d); notify(); },
      update: async (d) => { if (!(path in store)) throw new Error('Documento inexistente'); merge(store[path], clone(d)); notify(); },
      delete: async () => { delete store[path]; notify(); },
      onSnapshot: (n) => { const f = () => n(snap(path)); listeners.add(f); setTimeout(f, 30); return () => listeners.delete(f); },
    }),
    collection: (c) => ({
      onSnapshot: (n: (s: QuerySnap) => void) => {
        const f = () => n({ docs: Object.keys(store).filter((k) => k.split('/').length === 2 && k.split('/')[0] === c).map(snap), metadata: { fromCache: false } });
        listeners.add(f); setTimeout(f, 30); return () => listeners.delete(f);
      },
    }),
  };
  return {
    db,
    user: null,
    assets: {
      upload: async (b: Blob) => {
        const id = 'demo-' + Math.random().toString(36).slice(2, 10);
        demoFiles.set(id, URL.createObjectURL(b));
        return { id, url: demoFiles.get(id)!, sizeBytes: b.size, contentType: b.type };
      },
    },
    sample: null,
    uid: 'demo',
    isAdmin: true,
    me: { name: 'Cliente de demonstração' },
  };
}

export function resetDemo() { try { localStorage.removeItem(KEY); } catch { /* nada */ } location.reload(); }
