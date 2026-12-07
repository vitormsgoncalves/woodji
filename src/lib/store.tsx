import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { connect, IS_DEMO, type Platform, type QuerySnap } from './platform';
import {
  defaultSettings, effectiveStatus, emptyProfile,
  type AdminOrder, type ClientOrder, type ExpressTx, type Notif, type Order, type Profile, type Project, type Settings, type Status,
} from './model';
import type { FileRef } from './model';

type Load = 'loading' | 'ready' | 'slow' | 'offline';

export interface ClientDoc { profile?: Profile; orders?: Record<string, ClientOrder> }
export interface QuoteDoc { orders?: Record<string, AdminOrder> }

export type Provider = 'google' | 'apple';
export interface Ctx {
  mode: 'claude' | 'demo' | 'supabase';
  signedIn: boolean;
  authReady: boolean;
  account: { email: string; name: string } | null;
  signIn(provider: Provider): Promise<void>;
  signInEmail(email: string): Promise<void>;
  signOut(): Promise<void>;
  p: Platform | null;
  load: Load;
  settings: Settings;
  profile: Profile;
  hasProfile: boolean;
  myOrders: Order[];
  allOrders: Order[];
  clients: { uid: string; profile: Profile; orders: Order[] }[];
  projects: Project[];
  notifications: Notif[];
  payments: ExpressTx[];
  expressEnabled: boolean;
  markRead(ids: number[] | 'all'): Promise<void>;
  payExpress(orderId: string, mobile: string): Promise<{ id: string; amount: number }>;
  payStatus(id: string): Promise<{ status: string; reason?: string | null }>;
  signOutEverywhere(): Promise<void>;
  saveProject(p: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;
  saveProfile(pr: Profile): Promise<void>;
  createOrder(o: ClientOrder): Promise<void>;
  patchMyOrder(id: string, patch: Partial<ClientOrder>): Promise<void>;
  patchAdmin(uid: string, id: string, patch: Partial<AdminOrder>, prev?: AdminOrder): Promise<void>;
  setStatus(o: Order, s: Status, note?: string, extra?: Partial<AdminOrder>): Promise<void>;
  saveSettings(s: Settings): Promise<void>;
  upload(f: File, opts?: { public?: boolean; owner?: string }): Promise<FileRef>;
}

export const C = createContext<Ctx | null>(null);
export const useStore = () => useContext(C)!;

export function join(uid: string, c: ClientDoc | undefined, q: QuoteDoc | undefined): Order[] {
  const profile = { ...emptyProfile, ...(c?.profile ?? {}) };
  return Object.values(c?.orders ?? {}).map((o) => {
    const a: AdminOrder = q?.orders?.[o.id] ?? { status: 'recebido', history: [{ status: 'recebido', at: o.createdAt }] };
    return { ...o, files: o.files ?? [], uid, profile, admin: { ...a, history: a.history ?? [], status: effectiveStatus(o, a) } };
  }).sort((x, y) => y.createdAt - x.createdAt);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Platform | null>(null);
  const [load, setLoad] = useState<Load>('loading');
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [mine, setMine] = useState<ClientDoc | undefined>();
  const [myQ, setMyQ] = useState<QuoteDoc | undefined>();
  const [allC, setAllC] = useState<Record<string, ClientDoc>>({});
  const [allQ, setAllQ] = useState<Record<string, QuoteDoc>>({});
  const [pub, setPub] = useState<Project[]>([]);
  const [drafts, setDrafts] = useState<Project[]>([]);
  const exists = useRef({ client: false, quotes: new Set<string>() });

  useEffect(() => { connect().then(setP); }, []);

  useEffect(() => {
    if (!p) return;
    if (!p.db) { setLoad('offline'); return; }
    const db = p.db;
    const timer = setTimeout(() => setLoad((l) => (l === 'loading' ? 'slow' : l)), 10000);
    const done = () => { clearTimeout(timer); setLoad('ready'); };
    const subs: (() => void)[] = [];
    subs.push(db.doc('settings/store').onSnapshot((s) => {
      if (s.exists) setSettings({ ...defaultSettings, ...s.data() });
      if (!s.metadata.fromCache && !p.uid && !p.isAdmin) done();
    }, done));
    const toP = (s: QuerySnap) => s.docs.filter((d) => d.exists).map((d) => ({ ...d.data(), id: d.id, photos: d.data().photos ?? [] }) as Project);
    subs.push(db.collection('portfolio').onSnapshot((s) => setPub(toP(s)), () => {}));
    if (p.isAdmin) subs.push(db.collection('drafts').onSnapshot((s) => setDrafts(toP(s)), () => {}));
    if (p.uid) {
      subs.push(db.doc('clients/' + p.uid).onSnapshot((s) => {
        exists.current.client = s.exists;
        setMine(s.exists ? s.data() : undefined);
        if (!s.metadata.fromCache) done();
      }, done));
      subs.push(db.doc('quotes/' + p.uid).onSnapshot((s) => setMyQ(s.exists ? s.data() : undefined), () => {}));
    }
    if (p.isAdmin) {
      subs.push(db.collection('clients').onSnapshot((s) => {
        const m: Record<string, ClientDoc> = {};
        s.docs.forEach((d) => { if (d.exists) m[d.id] = d.data(); });
        setAllC(m);
        if (!s.metadata.fromCache) done();
      }, done));
      subs.push(db.collection('quotes').onSnapshot((s) => {
        const m: Record<string, QuoteDoc> = {};
        s.docs.forEach((d) => { if (d.exists) { m[d.id] = d.data(); exists.current.quotes.add(d.id); } });
        setAllQ(m);
      }, () => {}));
    }
    if (!p.uid && !p.isAdmin) done();
    return () => { clearTimeout(timer); subs.forEach((u) => u()); };
  }, [p]);

  const value = useMemo<Ctx>(() => {
    const db = p?.db;
    const need = () => { if (!db || !p?.uid) throw new Error('Inicie sessão no Claude para guardar dados.'); return { db, uid: p.uid }; };
    const writeClient = async (data: Record<string, unknown>) => {
      const { db, uid } = need();
      const ref = db.doc('clients/' + uid);
      if (exists.current.client) await ref.update(data);
      else {
        const cur = await ref.get();
        if (cur.exists) await ref.update(data); else await ref.set(data);
        exists.current.client = true;
      }
    };
    const myOrders = p?.uid ? join(p.uid, mine, myQ) : [];
    const clients = Object.entries(allC).map(([uid, c]) => ({ uid, profile: { ...emptyProfile, ...(c.profile ?? {}) }, orders: join(uid, c, allQ[uid]) }));
    const allOrders = clients.flatMap((c) => c.orders).sort((a, b) => b.createdAt - a.createdAt);

    const patchAdmin: Ctx['patchAdmin'] = async (uid, id, patch) => {
      if (!db) throw new Error('Sem ligação aos dados.');
      const ref = db.doc('quotes/' + uid);
      const body = { orders: { [id]: patch } };
      if (exists.current.quotes.has(uid)) await ref.update(body);
      else {
        const cur = await ref.get();
        if (cur.exists) await ref.update(body); else await ref.set(body);
        exists.current.quotes.add(uid);
      }
    };

    return {
      mode: IS_DEMO ? 'demo' : 'claude',
      signedIn: !!p?.uid,
      authReady: true,
      account: p?.uid ? { email: p.me.email ?? '', name: p.me.name ?? '' } : null,
      signIn: async () => {}, signInEmail: async () => {}, signOut: async () => {}, signOutEverywhere: async () => {},
      notifications: [], payments: [], expressEnabled: false, markRead: async () => {},
      payExpress: async () => { throw new Error('Pagamento automático indisponível nesta versão.'); },
      payStatus: async () => ({ status: 'pending' }),
      p, load, settings,
      profile: { ...emptyProfile, name: p?.me.name ?? '', email: p?.me.email ?? '', ...(mine?.profile ?? {}) },
      hasProfile: !!mine?.profile?.name,
      myOrders, allOrders, clients,
      projects: [...pub.map((x) => ({ ...x, published: true })), ...(p?.isAdmin ? drafts.map((x) => ({ ...x, published: false })) : [])].sort((a, b) => b.deliveredAt - a.deliveredAt),
      // Rascunhos ficam em drafts/ (só a equipa lê); publicados em portfolio/ (todos leem).
      saveProject: async (pr) => {
        if (!db) throw new Error('Sem ligação aos dados.');
        await db.doc((pr.published ? 'portfolio/' : 'drafts/') + pr.id).set(pr);
        await db.doc((pr.published ? 'drafts/' : 'portfolio/') + pr.id).delete();
      },
      deleteProject: async (id) => { if (!db) throw new Error('Sem ligação aos dados.'); await db.doc('portfolio/' + id).delete(); await db.doc('drafts/' + id).delete(); },
      saveProfile: (pr) => writeClient({ profile: pr as unknown as Record<string, unknown> }),
      createOrder: (o) => writeClient({ orders: { [o.id]: o } }),
      patchMyOrder: (id, patch) => writeClient({ orders: { [id]: patch } }),
      patchAdmin,
      setStatus: (o, s, note, extra) => patchAdmin(o.uid, o.id, {
        status: s, ...extra,
        history: [...(o.admin.history ?? []), { status: s, at: Date.now(), ...(note ? { note } : {}) }],
      }),
      saveSettings: async (s) => { if (!db) throw new Error('Sem ligação aos dados.'); await db.doc('settings/store').set(s as unknown as Record<string, unknown>); },
      upload: async (f) => {
        if (!p?.assets) throw new Error('O envio de ficheiros não está disponível nesta sessão.');
        const r = await p.assets.upload(f);
        return { id: r.id, name: f.name, type: f.type || r.contentType, size: f.size };
      },
    };
  }, [p, load, settings, mine, myQ, allC, allQ, pub, drafts]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
