// Modo de demonstração (GitHub Pages): sem o Claude por trás, os dados ficam
// só no navegador de quem abre a página (localStorage). Pedidos e clientes são fictícios; os trabalhos entregues são reais.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DB, Platform, QuerySnap, DocSnap } from './platform';

const KEY = 'woodji-demo-v2';
export const demoFiles = new Map<string, string>();

function seed(): Record<string, any> {
  const now = Date.now(), D = 86400000;
  const it = (id: string, desc: string, shape: string, w: number, h: number, d: number, unit: number, material = 'melaminico') => ({ id, desc, shape, material, w, h, d, qty: 1, unit });
  const q = (items: any[], iss: number) => ({ items: items.map((x: any, k: number) => (k === 0 ? { ...x, unit: x.unit + Math.round(160000 / (x.qty || 1)) } : x)), labor: 0, finish: 0, delivery: 0, discount: 0, vat: true, leadDays: 21, validDays: 15, notes: 'Acabamento em verniz mate. Confirmamos as medidas no local antes de cortar.', issuedAt: iss });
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
    'portfolio/wj-cozinha-nogueira': { ...{"title": "Cozinha em nogueira e lacado areia", "category": "Móvel de cozinha", "description": "Móveis altos e de parede em folha de nogueira, frentes lacadas cor de areia sem puxadores e ilha com tampo em nogueira. Luz LED embutida por baixo dos móveis de parede.", "material": "folheado", "place": "Luanda", "photos": [{"id": "static/trabalhos/cozinha-nogueira-2.jpg", "name": "cozinha-nogueira-2.jpg", "type": "image/jpeg", "size": 107588}, {"id": "static/trabalhos/cozinha-nogueira-1.jpg", "name": "cozinha-nogueira-1.jpg", "type": "image/jpeg", "size": 124918}], "published": true}, deliveredAt: now - 15 * D },
    'portfolio/wj-parede-ondulada': { ...{"title": "Parede ondulada para stand de feira", "category": "Decoração", "description": "Lâminas verticais cortadas em CNC, lacadas a branco, com luz LED entre cada uma. Montámos a parede na oficina para testar e depois no stand, com o pórtico laranja.", "material": "", "place": "Luanda", "photos": [{"id": "static/trabalhos/parede-ondulada.jpg", "name": "parede-ondulada.jpg", "type": "image/jpeg", "size": 45915}, {"id": "static/trabalhos/parede-ondulada.mp4", "name": "parede-ondulada.mp4", "type": "video/mp4", "size": 1565043}], "published": true}, deliveredAt: now - 30 * D },
    'portfolio/wj-balcoes-parametricos': { ...{"title": "Balcões de receção paramétricos", "category": "Móvel de escritório", "description": "Dois balcões feitos de dezenas de lâminas cortadas uma a uma em CNC e montadas em onda, um lacado a branco e outro a vermelho. Cada lâmina tem um perfil diferente, desenhado a partir de um modelo 3D.", "material": "", "place": "Luanda", "photos": [{"id": "static/trabalhos/balcao-vermelho.jpg", "name": "balcao-vermelho.jpg", "type": "image/jpeg", "size": 158321}, {"id": "static/trabalhos/balcao-branco.jpg", "name": "balcao-branco.jpg", "type": "image/jpeg", "size": 89516}], "published": true}, deliveredAt: now - 45 * D },
    'portfolio/wj-lounge': { ...{"title": "Lounge com floreiras e mesas de apoio", "category": "Decoração", "description": "Floreiras compridas forradas a madeira, que separam a zona de estar, e mesas de apoio em madeira maciça montadas em degrau entre os cadeirões. É um espaço com muita passagem, por isso o acabamento é resistente ao uso.", "material": "mussivi", "place": "Luanda", "photos": [{"id": "static/trabalhos/lounge-1.jpg", "name": "lounge-1.jpg", "type": "image/jpeg", "size": 110946}, {"id": "static/trabalhos/lounge-2.jpg", "name": "lounge-2.jpg", "type": "image/jpeg", "size": 122701}], "published": true}, deliveredAt: now - 60 * D },
    'portfolio/wj-cozinha-ardosia': { ...{"title": "Cozinha azul-ardósia com ilha", "category": "Móvel de cozinha", "description": "Frentes lisas em azul-ardósia, laterais em madeira a fazer contraste e luz por baixo dos móveis de parede. Bancada e ilha em pedra, com lava-loiça embutido.", "material": "", "place": "Luanda", "photos": [{"id": "static/trabalhos/cozinha-ardosia.jpg", "name": "cozinha-ardosia.jpg", "type": "image/jpeg", "size": 48264}], "published": true}, deliveredAt: now - 80 * D },
    'portfolio/wj-piso-viatura': { ...{"title": "Piso de madeira para todo-o-terreno", "category": "Outro", "description": "Piso da bagageira em contraplacado marítimo, envernizado em tom escuro, com ranhuras antiderrapantes e o emblema do carro gravado ao centro. Feito à medida entre os bancos laterais.", "material": "contra", "place": "Luanda", "photos": [{"id": "static/trabalhos/piso-viatura.jpg", "name": "piso-viatura.jpg", "type": "image/jpeg", "size": 163028}], "published": true}, deliveredAt: now - 100 * D },
    'portfolio/wj-teto-ripado': { ...{"title": "Teto ripado na varanda", "category": "Outro", "description": "Ripas de madeira maciça no teto da varanda, com junta aberta entre cada ripa e remate preto a contornar a laje. Tratadas para aguentar sol e humidade.", "material": "pinho", "place": "Luanda", "photos": [{"id": "static/trabalhos/teto-ripado.jpg", "name": "teto-ripado.jpg", "type": "image/jpeg", "size": 92077}], "published": true}, deliveredAt: now - 120 * D },
    'portfolio/wj-corredor': { ...{"title": "Portas e aparador de corredor", "category": "Porta / janela", "description": "Portas lacadas a branco, do chão ao teto, com aro em alumínio. No mesmo corredor, um aparador com frente em madeira e tampo branco.", "material": "", "place": "Luanda", "photos": [{"id": "static/trabalhos/corredor-portas.jpg", "name": "corredor-portas.jpg", "type": "image/jpeg", "size": 92404}], "published": true}, deliveredAt: now - 140 * D },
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
