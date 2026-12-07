// Modelo de dados da Woodji: pedidos, orçamentos, estados e cálculo de preço.

export interface FileRef { id: string; name: string; type: string; size: number }
export interface Dims { w: number; h: number; d: number } // centímetros
export type Shape = 'movel' | 'mesa' | 'painel' | 'prateleira';

export interface Address { id: string; label: string; line: string; city: string; notes: string; isDefault: boolean }
export interface Prefs { emailStatus: boolean }
export interface Profile {
  name: string; phone: string; email: string; nif: string;
  address: string; city: string; company: string; notes: string;
  addresses: Address[]; prefs: Prefs; deleteRequestedAt?: string | null;
}
export const emptyProfile: Profile = { name: '', phone: '', email: '', nif: '', address: '', city: 'Luanda', company: '', notes: '', addresses: [], prefs: { emailStatus: true } };

/** Notificação na plataforma (sino). */
export interface Notif { id: number; orderId: string | null; kind: string; title: string; body: string; readAt: string | null; createdAt: string }
/** Transação Multicaixa Express. */
export interface ExpressTx { id: string; orderId: string; amount: number; mobile: string; status: 'pending' | 'accepted' | 'rejected'; reason: string | null; createdAt: string }

/** O que o cliente escreve (clients/<uid>.orders[id]). */
export interface ClientOrder {
  id: string; code: string; title: string; description: string; category: string;
  dims?: Dims; budget?: number; deadline?: string; files: FileRef[]; createdAt: number;
  /** Madeira escolhida pelo cliente: uma do catálogo, outra descrita por ele, ou deixar a escolha à Woodji. */
  wood?: { materialId?: string; name: string; other?: string; advise?: boolean };
  acceptedAt?: number;
  payment?: { method: string; reference: string; proof?: FileRef; sentAt: number; tx?: string; automatic?: boolean };
  cancelledAt?: number;
}

export interface QuoteItem { [k: string]: unknown; id: string; desc: string; material: string; shape: Shape; w: number; h: number; d: number; qty: number; unit: number }
export interface Quote {
  items: QuoteItem[]; labor: number; finish: number; delivery: number; discount: number;
  vat: boolean; leadDays: number; validDays: number; notes: string; drawingFile?: FileRef; issuedAt?: number;
}

export type Status = 'recebido' | 'em_analise' | 'orcamentado' | 'pago' | 'em_producao' | 'pronto' | 'entregue' | 'cancelado';
export interface HistoryEntry { status: Status; at: number; note?: string }

/** O que a empresa escreve (quotes/<uid>.orders[id]). Só o admin escreve. */
export interface AdminOrder { status: Status; quote?: Quote; history: HistoryEntry[]; deliveryDate?: number; paidAt?: number; paidAmount?: number }

/** Material da oficina. A parte visual aparece na página inicial ("Escolha a madeira"). */
export interface Material {
  id: string; name: string; m2: number;
  /** Textura: uma das madeiras desenhadas, 'cores' (duas cores próprias) ou 'foto' (fotografia carregada). */
  texture?: string; light?: string; dark?: string; photo?: FileRef;
  note?: string; showHome?: boolean;
}
export interface Settings {
  company: string; phone: string; email: string; address: string;
  bank: string; iban: string; holder: string; express: string;
  /** Métodos que o cliente vê ao pagar. visaLink: link de pagamento por cartão do banco ou do prestador. */
  payExpress: boolean; payVisa: boolean; payTransfer: boolean; visaLink: string;
  laborPct: number; vatPct: number; leadDays: number; materials: Material[];
  /** Texturas da abertura e da faixa final da página inicial; títulos da secção de madeiras. */
  heroWood: string; ctaWood: string; woodsTitle: string; woodsText: string;
}

export const defaultSettings: Settings = {
  company: 'Woodji', phone: '', email: '', address: 'Luanda, Angola',
  bank: '', iban: 'AO06 0006 0000 8150 3502 3013 6', holder: 'Woodji', express: '',
  payExpress: true, payVisa: true, payTransfer: true, visaLink: '',
  laborPct: 60, vatPct: 14, leadDays: 21,
  heroWood: 'wenge', ctaWood: 'mukwa', woodsTitle: 'Escolha a madeira', woodsText: 'Cada orçamento diz qual foi usada e porquê. Estas são as que temos na oficina.',
  materials: [
    { id: 'mdf18', name: 'MDF 18 mm', m2: 9500 },
    { id: 'mdfh', name: 'MDF hidrófugo 18 mm', m2: 13500, texture: 'cores', light: '#B7C7A8', dark: '#7F9670', note: 'Verde por dentro, resiste à humidade. Cozinhas e casas de banho.' },
    { id: 'contra', name: 'Contraplacado marítimo 18 mm', m2: 16000 },
    { id: 'pinho', name: 'Pinho maciço', m2: 21000 },
    { id: 'mussivi', name: 'Mussivi maciço', m2: 48000 },
    { id: 'kambala', name: 'Kambala maciça', m2: 42000 },
  ],
};

export const STATUS: Record<Status, { label: string; client: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'error' | 'yellow' | 'green' | 'teal' }> = {
  recebido: { label: 'Recebido', client: 'Recebemos o pedido. Vamos analisá-lo.', tone: 'neutral' },
  em_analise: { label: 'Em análise', client: 'Estamos a medir e a preparar o orçamento.', tone: 'info' },
  orcamentado: { label: 'Orçamento enviado', client: 'O orçamento está pronto. Aceite e pague para começarmos.', tone: 'yellow' },
  pago: { label: 'Pagamento confirmado', client: 'Pagamento confirmado. O trabalho entra na fila da oficina.', tone: 'teal' },
  em_producao: { label: 'Em produção', client: 'A peça está a ser feita na oficina.', tone: 'warning' },
  pronto: { label: 'Pronto', client: 'A peça está pronta para entrega ou levantamento.', tone: 'green' },
  entregue: { label: 'Entregue', client: 'Entregue. Obrigado pela confiança.', tone: 'success' },
  cancelado: { label: 'Cancelado', client: 'Este pedido foi cancelado.', tone: 'error' },
};
export const FLOW: Status[] = ['recebido', 'em_analise', 'orcamentado', 'pago', 'em_producao', 'pronto', 'entregue'];

export const CATEGORIES = ['Móvel de cozinha', 'Roupeiro / closet', 'Mesa', 'Cadeira / banco', 'Estante / prateleira', 'Porta / janela', 'Cama', 'Móvel de escritório', 'Decoração', 'Outro'];

export const SHAPES: { value: Shape; label: string }[] = [
  { value: 'movel', label: 'Móvel (caixa)' },
  { value: 'mesa', label: 'Mesa' },
  { value: 'painel', label: 'Painel / porta' },
  { value: 'prateleira', label: 'Prateleira' },
];

/** Área de chapa aproximada (m²) para uma peça, conforme a forma. */
export function panelArea(it: Pick<QuoteItem, 'shape' | 'w' | 'h' | 'd'>): number {
  const w = it.w / 100, h = it.h / 100, d = it.d / 100;
  switch (it.shape) {
    case 'movel': return 2 * (w * h + w * d + h * d) + w * d; // caixa + uma prateleira
    case 'mesa': return w * d + 4 * (h * 0.08) + 2 * (w + d) * 0.1; // tampo, pernas, saia
    case 'painel': return w * h;
    case 'prateleira': return w * d;
  }
}

export function suggestUnit(it: Pick<QuoteItem, 'shape' | 'w' | 'h' | 'd' | 'material'>, s: Settings): number {
  const m = s.materials.find((x) => x.id === it.material) ?? s.materials[0];
  const raw = panelArea(it) * (m?.m2 ?? 0) * 1.15; // 15% de desperdício de corte
  return Math.round(raw / 500) * 500;
}

export function totals(q: Quote, s: Settings) {
  const materials = q.items.reduce((a, it) => a + it.unit * it.qty, 0);
  const sub = materials + q.labor + q.finish + q.delivery - q.discount;
  const vat = q.vat ? Math.round(sub * s.vatPct / 100) : 0;
  return { materials, sub, vat, total: sub + vat };
}

export function newQuote(o: ClientOrder, s: Settings): Quote {
  const dims = o.dims && o.dims.w ? o.dims : { w: 120, h: 80, d: 45 };
  const shape: Shape = /mesa/i.test(o.category) ? 'mesa' : /porta|janela/i.test(o.category) ? 'painel' : o.category === 'Prateleira' ? 'prateleira' : 'movel';
  const chosen = o.wood?.materialId && s.materials.some((m) => m.id === o.wood!.materialId) ? o.wood.materialId : undefined;
  const base = { shape, material: chosen ?? s.materials[0]?.id ?? 'mdf18', ...dims };
  const item: QuoteItem = { id: uid(), desc: o.title || o.category, qty: 1, unit: suggestUnit(base, s), ...base };
  return { items: [item], labor: Math.round(item.unit * s.laborPct / 100 / 500) * 500, finish: 0, delivery: 0, discount: 0, vat: true, leadDays: s.leadDays, validDays: 15, notes: '' };
}

export const kz = (n: number) => new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 0 }).format(Math.round(n || 0)) + ' Kz';
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const date = (t?: number) => { if (!t) return '—'; const d = new Date(t); return `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}`; };
export const dateTime = (t?: number) => { if (!t) return '—'; const d = new Date(t); return `${d.getDate()} ${MES[d.getMonth()]}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const fileSize = (b: number) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
export const DAY = 86400000;

export function uid() { return Math.random().toString(36).slice(2, 10); }
export function orderCode(t = Date.now()) {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, '0');
  return `WJ-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

/** Junta o que o cliente escreveu com o que a empresa escreveu. */
export interface Order extends ClientOrder { [k: string]: unknown; uid: string; admin: AdminOrder; profile: Profile }
export function effectiveStatus(o: ClientOrder, a?: AdminOrder): Status {
  if (o.cancelledAt && (!a || a.status === 'recebido' || a.status === 'em_analise' || a.status === 'orcamentado')) return 'cancelado';
  return a?.status ?? 'recebido';
}
export function awaitingPaymentCheck(o: Order) { return o.admin.status === 'orcamentado' && !!o.payment; }

/** Trabalho entregue mostrado na página pública (portfolio/<id>). Só o admin escreve. */
export interface Project {
  [k: string]: unknown;
  id: string; title: string; category: string; description: string; material: string;
  dims?: Dims; place: string; photos: FileRef[]; published: boolean; deliveredAt: number; orderId?: string;
}
