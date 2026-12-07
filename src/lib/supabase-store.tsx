import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createClient, type Session } from '@supabase/supabase-js';
import { C, join, type ClientDoc, type Ctx, type QuoteDoc } from './store';
import { setUrlResolver, type Platform } from './platform';
import {
  defaultSettings, emptyProfile,
  type AdminOrder, type ClientOrder, type ExpressTx, type FileRef, type Notif, type Profile, type Project, type Settings,
} from './model';

// Versão da loja ligada ao Supabase (Netlify). Tabelas wj_*, ficheiros em wj-pedidos (privado)
// e wj-trabalhos (público). As regras de acesso estão na base de dados (RLS).

const URL = import.meta.env.VITE_SUPABASE_URL as string;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
export const supabase = createClient(URL, KEY, { auth: { flowType: 'pkce', persistSession: true, detectSessionInUrl: true } });

const PRIV = 'wj-pedidos', PUB = 'wj-trabalhos';
setUrlResolver(async (id) => {
  const [bucket, ...rest] = id.split('/');
  const path = rest.join('/');
  if (bucket === PUB) return supabase.storage.from(PUB).getPublicUrl(path).data.publicUrl;
  const { data, error } = await supabase.storage.from(PRIV).createSignedUrl(path, 3600);
  if (error || !data) throw error ?? new Error('sem link');
  return data.signedUrl;
});

const RETURN_KEY = 'wj-return-hash';
const safeName = (n: string) => n.normalize('NFD').replace(/[^\w.-]+/g, '-').slice(-80) || 'ficheiro';
const fail = (e: { message?: string } | null, msg: string) => { if (e) throw new Error(`${msg} (${e.message ?? 'erro'})`); };

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

function toClientOrder(r: Row): ClientOrder {
  return {
    id: r.id, code: r.code, title: r.title, description: r.description, category: r.category,
    ...(r.dims ? { dims: r.dims } : {}), ...(r.budget != null ? { budget: Number(r.budget) } : {}), ...(r.deadline ? { deadline: r.deadline } : {}),
    files: r.files ?? [], createdAt: Number(r.created_at),
    ...(r.wood ? { wood: r.wood } : {}),
    ...(r.accepted_at ? { acceptedAt: Number(r.accepted_at) } : {}),
    ...(r.payment ? { payment: r.payment } : {}),
    ...(r.cancelled_at ? { cancelledAt: Number(r.cancelled_at) } : {}),
  };
}
function toAdmin(r: Row): AdminOrder {
  return {
    status: r.status, history: r.history ?? [],
    ...(r.quote ? { quote: r.quote } : {}),
    ...(r.delivery_date ? { deliveryDate: Number(r.delivery_date) } : {}),
    ...(r.paid_at ? { paidAt: Number(r.paid_at) } : {}),
    ...(r.paid_amount != null ? { paidAmount: Number(r.paid_amount) } : {}),
  };
}

export function SupabaseStoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [load, setLoad] = useState<'loading' | 'ready' | 'slow' | 'offline'>('loading');
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [orders, setOrders] = useState<Row[]>([]);
  const [admins, setAdmins] = useState<Row[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [pays, setPays] = useState<ExpressTx[]>([]);
  const [expressEnabled, setExpressEnabled] = useState(false);
  const uid = session?.user.id ?? null;
  const loadSeq = useRef(0);

  // Sessão: entrada com Google/Apple volta com ?code= e a biblioteca troca-o pela sessão.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setAuthReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s) {
        if (location.search.includes('code=')) history.replaceState(null, '', location.pathname + location.hash);
        let back: string | null = null;
        try { back = sessionStorage.getItem(RETURN_KEY); sessionStorage.removeItem(RETURN_KEY); } catch { /* nada */ }
        if (back) location.hash = back;
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!uid) { setIsAdmin(false); return; }
    supabase.rpc('wj_is_admin').then(({ data }) => setIsAdmin(data === true));
  }, [uid]);

  const refresh = useCallback(async () => {
    const seq = ++loadSeq.current;
    const timer = setTimeout(() => setLoad((l) => (l === 'loading' ? 'slow' : l)), 10000);
    try {
      const [st, pj] = await Promise.all([
        supabase.from('wj_settings').select('data').eq('id', 1).maybeSingle(),
        supabase.from('wj_projects').select('*'),
      ]);
      if (seq !== loadSeq.current) return;
      if (st.data?.data) setSettings({ ...defaultSettings, ...st.data.data });
      setProjects((pj.data ?? []).map((r: Row) => ({ ...r.data, id: r.id, published: r.published, deliveredAt: Number(r.delivered_at), photos: r.data?.photos ?? [] })));
      if (uid) {
        const [pr, o, a, nt, py] = await Promise.all([
          supabase.from('wj_profiles').select('*'),
          supabase.from('wj_orders').select('*'),
          supabase.from('wj_order_admin').select('*'),
          supabase.from('wj_notifications').select('*').order('created_at', { ascending: false }).limit(100),
          supabase.from('wj_payments').select('*').order('created_at', { ascending: false }),
        ]);
        setNotifs((nt.data ?? []).map((r: Row) => ({ id: r.id, orderId: r.order_id, kind: r.kind, title: r.title, body: r.body, readAt: r.read_at, createdAt: r.created_at })));
        setPays((py.data ?? []).map((r: Row) => ({ id: r.id, orderId: r.order_id, amount: Number(r.amount), mobile: r.mobile, status: r.status, reason: r.status_reason, createdAt: r.created_at })));
        if (seq !== loadSeq.current) return;
        const pm: Record<string, Profile> = {};
        (pr.data ?? []).forEach((r: Row) => { const { id, updated_at: _u, delete_requested_at, prefs, addresses, ...rest } = r; void _u; pm[id] = { ...emptyProfile, ...rest, addresses: addresses ?? [], prefs: { ...emptyProfile.prefs, ...(prefs ?? {}) }, deleteRequestedAt: delete_requested_at }; });
        setProfiles(pm); setOrders(o.data ?? []); setAdmins(a.data ?? []);
      } else { setProfiles({}); setOrders([]); setAdmins([]); setNotifs([]); setPays([]); }
      setLoad(st.error && pj.error ? 'offline' : 'ready');
    } finally { clearTimeout(timer); }
  }, [uid]);

  useEffect(() => {
    if (!authReady) return;
    refresh();
    const ch = supabase.channel('wj-live');
    supabase.functions.invoke('wj-pay-express', { body: { action: 'check' } }).then(({ data }) => setExpressEnabled(!!data?.enabled)).catch(() => {});
    ['wj_orders', 'wj_order_admin', 'wj_profiles', 'wj_settings', 'wj_projects', 'wj_notifications', 'wj_payments'].forEach((t) =>
      ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => refresh()));
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [authReady, refresh]);

  const value = useMemo<Ctx>(() => {
    const need = () => { if (!uid) throw new Error('Entre na sua conta para continuar.'); return uid; };
    const byUser = new Map<string, { c: ClientDoc; q: QuoteDoc }>();
    const slot = (u: string) => { let s = byUser.get(u); if (!s) { s = { c: { profile: profiles[u], orders: {} }, q: { orders: {} } }; byUser.set(u, s); } return s; };
    if (isAdmin) Object.keys(profiles).forEach((u) => slot(u));
    orders.forEach((r) => { slot(r.user_id).c.orders![r.id] = toClientOrder(r); });
    admins.forEach((r) => { slot(r.user_id).q.orders![r.order_id] = toAdmin(r); });
    const clients = [...byUser.entries()].map(([u, s]) => ({ uid: u, profile: { ...emptyProfile, ...(profiles[u] ?? {}) }, orders: join(u, s.c, s.q) }));
    const allOrders = clients.flatMap((c) => c.orders).sort((a, b) => b.createdAt - a.createdAt);
    const meta = session?.user.user_metadata ?? {};
    const account = session ? { email: session.user.email ?? '', name: (meta.full_name || meta.name || '') as string } : null;
    const mine = uid ? profiles[uid] : undefined;

    const patchAdmin: Ctx['patchAdmin'] = async (u, id, patch) => {
      const row: Row = { order_id: id, user_id: u, updated_at: new Date().toISOString() };
      if (patch.status) row.status = patch.status;
      if (patch.quote !== undefined) row.quote = patch.quote;
      if (patch.history) row.history = patch.history;
      if (patch.deliveryDate !== undefined) row.delivery_date = patch.deliveryDate;
      if (patch.paidAt !== undefined) row.paid_at = patch.paidAt;
      if (patch.paidAmount !== undefined) row.paid_amount = patch.paidAmount;
      const { error } = await supabase.from('wj_order_admin').upsert(row, { onConflict: 'order_id' });
      fail(error, 'Não foi possível guardar o pedido');
      await refresh();
    };

    const upload: Ctx['upload'] = async (f, opts) => {
      const me = need();
      const bucket = opts?.public ? PUB : PRIV;
      const folder = opts?.public ? 'trabalhos' : opts?.owner ?? me;
      const path = `${folder}/${crypto.randomUUID()}-${safeName(f.name)}`;
      const { error } = await supabase.storage.from(bucket).upload(path, f, { contentType: f.type || undefined, upsert: false });
      fail(error, `O ficheiro ${f.name} não foi enviado`);
      return { id: `${bucket}/${path}`, name: f.name, type: f.type, size: f.size };
    };

    // Fotos de pedidos são privadas: ao publicar um trabalho, passam a uma cópia pública.
    const makePublic = async (f: FileRef): Promise<FileRef> => {
      if (!f.id.startsWith(PRIV + '/')) return f;
      const { data, error } = await supabase.storage.from(PRIV).download(f.id.slice(PRIV.length + 1));
      fail(error, `Não foi possível copiar ${f.name}`);
      return upload(new File([data!], f.name, { type: f.type }), { public: true });
    };

    const platform: Platform = { db: (uid ? {} : null) as never, user: null, assets: null, sample: null, uid, isAdmin, me: account ?? {} };

    return {
      mode: 'supabase',
      signedIn: !!session,
      authReady,
      account,
      signIn: async (provider) => {
        try { sessionStorage.setItem(RETURN_KEY, (location.hash || '#inicio').slice(1)); } catch { /* nada */ }
        const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
        fail(error, 'A entrada com Google falhou');
      },
      signInEmail: async (email) => {
        try { sessionStorage.setItem(RETURN_KEY, (location.hash || '#inicio').slice(1)); } catch { /* nada */ }
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } });
        fail(error, 'Não foi possível enviar o email');
      },
      signOut: async () => { await supabase.auth.signOut(); location.hash = 'inicio'; },
      p: platform,
      load: authReady ? load : 'loading',
      settings,
      profile: { ...emptyProfile, name: account?.name ?? '', email: account?.email ?? '', ...(mine ?? {}) },
      hasProfile: !!mine?.name,
      myOrders: uid ? allOrders.filter((o) => o.uid === uid) : [],
      allOrders: isAdmin ? allOrders : [],
      clients: isAdmin ? clients : [],
      projects: [...projects].sort((a, b) => b.deliveredAt - a.deliveredAt),
      notifications: notifs,
      payments: pays,
      expressEnabled,
      markRead: async (ids) => {
        const now = new Date().toISOString();
        let q = supabase.from('wj_notifications').update({ read_at: now }).is('read_at', null);
        if (ids !== 'all') q = q.in('id', ids);
        const { error } = await q; fail(error, 'Não foi possível marcar como lida'); await refresh();
      },
      payExpress: async (orderId, mobile) => {
        const { data, error } = await supabase.functions.invoke('wj-pay-express', { body: { action: 'create', order_id: orderId, mobile } });
        if (error) { let msg = 'O pedido de pagamento falhou.'; try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch { /* nada */ } throw new Error(msg); }
        await refresh();
        return data as { id: string; amount: number };
      },
      payStatus: async (id) => {
        const { data } = await supabase.functions.invoke('wj-pay-express', { body: { action: 'status', id } });
        if (data?.status && data.status !== 'pending') await refresh();
        return data ?? { status: 'pending' };
      },
      signOutEverywhere: async () => { await supabase.auth.signOut({ scope: 'global' }); location.hash = 'inicio'; },
      saveProfile: async (pr) => {
        const me = need();
        const { deleteRequestedAt, ...rest } = pr;
        const { error } = await supabase.from('wj_profiles').upsert({ id: me, ...rest, ...(deleteRequestedAt !== undefined ? { delete_requested_at: deleteRequestedAt } : {}), updated_at: new Date().toISOString() });
        fail(error, 'Não foi possível guardar a ficha'); await refresh();
      },
      createOrder: async (o) => {
        const me = need();
        const { error } = await supabase.from('wj_orders').insert({
          id: o.id, user_id: me, code: o.code, title: o.title, description: o.description, category: o.category,
          dims: o.dims ?? null, budget: o.budget ?? null, deadline: o.deadline ?? null, files: o.files, created_at: o.createdAt, wood: o.wood ?? null,
        });
        fail(error, 'O pedido não foi gravado'); await refresh();
      },
      patchMyOrder: async (id, patch) => {
        const row: Row = {};
        if (patch.acceptedAt !== undefined) row.accepted_at = patch.acceptedAt;
        if (patch.payment !== undefined) row.payment = patch.payment;
        if (patch.cancelledAt !== undefined) row.cancelled_at = patch.cancelledAt;
        const { error } = await supabase.from('wj_orders').update(row).eq('id', id);
        fail(error, 'Não foi possível atualizar o pedido'); await refresh();
      },
      patchAdmin,
      setStatus: (o, s, note, extra) => patchAdmin(o.uid, o.id, {
        status: s, ...extra,
        history: [...(o.admin.history ?? []), { status: s, at: Date.now(), ...(note ? { note } : {}) }],
      }),
      saveSettings: async (s) => {
        const { error } = await supabase.from('wj_settings').upsert({ id: 1, data: s, updated_at: new Date().toISOString() });
        fail(error, 'Não foi possível guardar as definições'); await refresh();
      },
      upload,
      saveProject: async (pr) => {
        const photos = pr.published ? await Promise.all(pr.photos.map(makePublic)) : pr.photos;
        const { id, published, deliveredAt, ...data } = { ...pr, photos };
        const { error } = await supabase.from('wj_projects').upsert({ id, published, delivered_at: deliveredAt, data: { ...data, photos }, updated_at: new Date().toISOString() });
        fail(error, 'Não foi possível guardar o trabalho'); await refresh();
      },
      deleteProject: async (id) => {
        const { error } = await supabase.from('wj_projects').delete().eq('id', id);
        fail(error, 'Não foi possível apagar o trabalho'); await refresh();
      },
    };
  }, [uid, session, isAdmin, authReady, load, settings, profiles, orders, admins, projects, notifs, pays, expressEnabled, refresh]);

  return <C.Provider value={value}>{children}</C.Provider>;
}
