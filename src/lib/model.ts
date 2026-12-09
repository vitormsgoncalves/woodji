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
  /** Família: madeira maciça ou placa (MDF, aglomerado, contraplacado). */
  group?: 'macico' | 'placa';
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
  heroWood: 'wenge', ctaWood: 'mukwa', woodsTitle: 'Escolha a madeira', woodsText: 'Madeiras maciças e placas com que trabalhamos. Não encontra a sua? Diga-nos no pedido.',
  materials: [
    { id: 'kambala', group: 'macico', name: 'Iroko (kambala)', m2: 42000, texture: 'kambala', note: 'Dourada e resistente à água. Exterior, decks e tampos.' },
    { id: 'takula', group: 'macico', name: 'Takula (padauk)', m2: 52000, texture: 'takula', note: 'Vermelho vivo. Peças de destaque e tampos.' },
    { id: 'sapelli', group: 'macico', name: 'Sapelli', m2: 38000, texture: 'sapelli', note: 'Castanho-avermelhado com reflexo. Portas e móveis.' },
    { id: 'sipo', group: 'macico', name: 'Sipo', m2: 40000, texture: 'sipo', note: 'Avermelhada e estável. Mobiliário e caixilharia.' },
    { id: 'paupreto', group: 'macico', name: 'Pau-preto', m2: 65000, texture: 'paupreto', note: 'Quase preta e muito densa. Detalhes e peças únicas.' },
    { id: 'mussivi', group: 'macico', name: 'Pau-rosa (mussivi)', m2: 48000, texture: 'mussivi', note: 'Escura e muito dura. Mesas e portas para durar.' },
    { id: 'tolabranca', group: 'macico', name: 'Tola branca', m2: 26000, texture: 'tolabranca', note: 'Clara e leve. Estantes, forros e interiores.' },
    { id: 'tolachifuta', group: 'macico', name: 'Tola chifuta', m2: 30000, texture: 'tolachifuta', note: 'Rosada e fácil de trabalhar. Móveis do dia a dia.' },
    { id: 'pinho', group: 'macico', name: 'Casquinha', m2: 21000, texture: 'pinho', note: 'Pinho claro e leve. Ripados, camas, peças pintadas.' },
    { id: 'carvalho', group: 'macico', name: 'Carvalho americano', m2: 55000, texture: 'carvalho', note: 'Veio marcado e tom claro. Mesas e mobiliário.' },
    { id: 'folheado', group: 'placa', name: 'MDF / aglomerado folheado', m2: 18000, texture: 'folheado', note: 'Folha de madeira verdadeira por cima. Aspeto de maciço.' },
    { id: 'melaminico', group: 'placa', name: 'MDF / aglomerado melamínico', m2: 11000, texture: 'melaminico', note: 'Superfície já acabada, várias cores. Roupeiros e cozinhas.' },
    { id: 'termolaminado', group: 'placa', name: 'MDF / aglomerado termolaminado', m2: 14000, texture: 'termolaminado', note: 'Acabamento liso ou brilho, sem juntas. Frentes de cozinha.' },
    { id: 'contra', group: 'placa', name: 'Contraplacado', m2: 16000, texture: 'contra', note: 'Camadas cruzadas. Forte, leve e estável.' },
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
  // Preço da peça já com tudo: material (com 15% de desperdício de corte) + mão de obra e acabamento (laborPct).
  const raw = panelArea(it) * (m?.m2 ?? 0) * 1.15 * (1 + (s.laborPct || 0) / 100);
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
  return { items: [item], labor: 0, finish: 0, delivery: 0, discount: 0, vat: true, leadDays: s.leadDays, validDays: 15, notes: '' };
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

/** Família de um material: usa o campo guardado ou adivinha pelo nome. */
export function groupOf(m: Pick<Material, 'group' | 'name' | 'id'>): 'macico' | 'placa' {
  if (m.group) return m.group;
  return /mdf|aglomer|contraplac|melamin|laminad|folhead/i.test(m.name + ' ' + m.id) ? 'placa' : 'macico';
}
export const GROUP_LABEL = { macico: 'Madeiras maciças', placa: 'Placas: MDF, aglomerado e contraplacado' } as const;
