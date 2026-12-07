import { useEffect, useRef, useState } from 'react';
import { useToast } from '@astryxdesign/core/Toast';
import { FLOW, STATUS, DAY, date, dateTime, type Order, type Status } from '../lib/model';

// Seguimento do pedido ao estilo das grandes lojas: estado em destaque, data prevista,
// etapas com ícones animados e histórico com horas. Atualiza ao vivo.

export const STEP: Record<Status, { short: string; icon: string }> = {
  recebido: { short: 'Recebido', icon: 'inbox' },
  em_analise: { short: 'Em análise', icon: 'ruler' },
  orcamentado: { short: 'Orçamento', icon: 'doc' },
  pago: { short: 'Pago', icon: 'card' },
  em_producao: { short: 'Em produção', icon: 'saw' },
  pronto: { short: 'Pronto', icon: 'box' },
  entregue: { short: 'Entregue', icon: 'house' },
  cancelado: { short: 'Cancelado', icon: 'x' },
};

/** Ícones de traço, desenhados para cada etapa da oficina. */
export function Icon({ name }: { name: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'inbox': return <svg viewBox="0 0 24 24" {...p}><path d="M4 13l2.5-7h11L20 13v5H4z" /><path d="M4 13h5l1 2h4l1-2h5" /><path className="wj-i-drop" d="M12 3v6M9.5 6.5L12 9l2.5-2.5" /></svg>;
    case 'ruler': return <svg viewBox="0 0 24 24" {...p}><g className="wj-i-measure"><rect x="3" y="9" width="18" height="6" rx="1" /><path d="M7 9v3M11 9v2M15 9v3M19 9v2" /></g><path className="wj-i-pencil" d="M14 3l3 3-6 6H8V9z" /></svg>;
    case 'doc': return <svg viewBox="0 0 24 24" {...p}><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path className="wj-i-lines" d="M9 12h6M9 15h6M9 18h3" /></svg>;
    case 'card': return <svg viewBox="0 0 24 24" {...p}><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /><path className="wj-i-tick" d="M8 14.5l1.8 1.8L13.5 12.6" /></svg>;
    case 'saw': return <svg viewBox="0 0 24 24" {...p}><path d="M2 19h20" /><rect x="4" y="15" width="16" height="4" /><g className="wj-i-saw"><path d="M6 6h11l2 3H8z" /><path d="M8 9l1 2 1-2 1 2 1-2 1 2 1-2 1 2 1-2" /><path d="M17 6V4h3v5" /></g><circle className="wj-i-dust" cx="12" cy="14" r=".8" fill="currentColor" stroke="none" /></svg>;
    case 'box': return <svg viewBox="0 0 24 24" {...p}><path d="M3 8l9-4 9 4v9l-9 4-9-4z" /><path d="M3 8l9 4 9-4M12 12v9" /><path className="wj-i-spark" d="M19 2v3M17.5 3.5h3" /></svg>;
    case 'truck': return <svg viewBox="0 0 24 24" {...p}><g className="wj-i-truck"><path d="M2 7h11v9H2zM13 10h4l3 3v3h-7" /><circle cx="6" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></g></svg>;
    case 'house': return <svg viewBox="0 0 24 24" {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /><path className="wj-i-heart" d="M12 17.5s-3-1.8-3-3.6a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.8-3 3.6-3 3.6z" /></svg>;
    default: return <svg viewBox="0 0 24 24" {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>;
  }
}

/** "há 3 minutos", atualizado a cada 30 s. */
function useAgo(t?: number) {
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(i); }, []);
  if (!t) return '';
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

const WEEK = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const longDay = (t: number) => { const d = new Date(t); return `${WEEK[d.getDay()]}, ${d.getDate()} ${MES[d.getMonth()]}`; };

/** Mensagem principal, em linguagem de cliente. */
function headline(o: Order): { title: string; sub: string } {
  const a = o.admin;
  switch (a.status) {
    case 'recebido': return { title: 'Recebemos o seu pedido', sub: 'A equipa vai analisar as fotos e as medidas e preparar o orçamento.' };
    case 'em_analise': return { title: 'Estamos a preparar o orçamento', sub: 'A medir, a escolher o material e a desenhar a peça.' };
    case 'orcamentado': return o.payment
      ? { title: 'A confirmar o pagamento', sub: 'Recebemos o comprovativo. Confirmamos o valor e a peça entra na oficina.' }
      : { title: 'O orçamento está pronto', sub: 'Veja o valor, o desenho e o prazo, e aceite para começarmos.' };
    case 'pago': return { title: 'Pagamento confirmado', sub: 'A peça está na fila da oficina e começa em breve.' };
    case 'em_producao': return { title: 'A sua peça está a ser feita', sub: 'Corte, montagem, lixa e verniz na nossa oficina.' };
    case 'pronto': return { title: 'A sua peça está pronta', sub: 'Vamos ligar para combinar o dia e a hora da entrega.' };
    case 'entregue': return { title: 'Entregue', sub: 'Obrigado pela confiança. Gostávamos de ver a peça em sua casa.' };
    case 'cancelado': return { title: 'Pedido cancelado', sub: 'Se foi engano, faça um pedido novo.' };
  }
}

export function OrderTracker({ o, action }: { o: Order; action?: React.ReactNode }) {
  const toast = useToast();
  const a = o.admin;
  const cancelled = a.status === 'cancelado';
  const idx = cancelled ? -1 : FLOW.indexOf(a.status);
  const lastAt = Math.max(o.createdAt, ...(a.history ?? []).map((h) => h.at), o.payment?.sentAt ?? 0, o.cancelledAt ?? 0);
  const ago = useAgo(lastAt);
  const h = headline(o);

  // Quando o estado muda com a página aberta, avisa e anima a mudança.
  const prev = useRef(a.status);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (prev.current !== a.status) {
      toast({ body: `${o.title}: ${STATUS[a.status].label}` });
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 1600);
      prev.current = a.status;
      return () => clearTimeout(t);
    }
  }, [a.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Quando cada etapa aconteceu (última vez que o pedido passou por ela).
  const when: Partial<Record<Status, number>> = { recebido: o.createdAt };
  (a.history ?? []).forEach((e) => { when[e.status] = e.at; });

  // Data prevista e contagem.
  const eta = a.deliveryDate;
  const daysLeft = eta ? Math.ceil((eta - Date.now()) / DAY) : null;
  const etaLine = cancelled || a.status === 'entregue' ? null
    : eta ? { big: longDay(eta), small: daysLeft! > 1 ? `faltam ${daysLeft} dias` : daysLeft === 1 ? 'amanhã' : daysLeft === 0 ? 'hoje' : 'a combinar connosco' }
    : a.quote?.leadDays ? { big: `${a.quote.leadDays} dias`, small: 'depois do pagamento' }
    : { big: 'Em breve', small: 'a data aparece quando o orçamento for pago' };

  // Histórico com tudo o que aconteceu, do mais recente para o mais antigo.
  const events: { at: number; title: string; note?: string; s?: Status }[] = [
    { at: o.createdAt, title: 'Pedido enviado', note: o.code, s: 'recebido' as Status },
    ...(a.history ?? []).filter((e) => e.status !== 'recebido').map((e) => ({ at: e.at, title: STATUS[e.status].label, note: e.note, s: e.status })),
    ...(o.payment ? [{ at: o.payment.sentAt, title: o.payment.automatic ? 'Pago por Multicaixa Express' : 'Comprovativo enviado', note: o.payment.method }] : []),
    ...(o.cancelledAt ? [{ at: o.cancelledAt, title: 'Cancelado por si' }] : []),
  ].sort((x, y) => y.at - x.at);

  return (
    <section className={'wj-trk' + (flash ? ' is-flash' : '') + (cancelled ? ' is-cancel' : '')} aria-labelledby="trk-t">
      <header className="wj-trk-head">
        <span className="wj-trk-main">
          <span className="wj-trk-live" aria-label={`Atualizado ${ago}`}><span className="wj-trk-dot" />Atualizado {ago}</span>
          <h2 id="trk-t" className="wj-trk-title">{h.title}</h2>
          <p className="wj-trk-sub">{h.sub}</p>
        </span>
        {etaLine && (
          <span className="wj-trk-eta">
            <span className="wj-trk-eta-label">{eta ? 'Entrega prevista' : 'Prazo de entrega'}</span>
            <strong>{etaLine.big}</strong>
            <span>{etaLine.small}</span>
          </span>
        )}
      </header>
      {action && <span className="wj-trk-action">{action}</span>}

      <ol className="wj-trk-steps" aria-label="Etapas do pedido">
        {FLOW.map((s, i) => {
          const state = cancelled ? 'off' : i < idx ? 'done' : i === idx ? 'now' : 'next';
          const icon = s === 'pronto' && state !== 'next' && a.status === 'pronto' ? 'truck' : STEP[s].icon;
          return (
            <li key={s} className={'wj-trk-step is-' + state} aria-current={state === 'now' ? 'step' : undefined}>
              <span className="wj-trk-bar" aria-hidden="true"><span /></span>
              <span className="wj-trk-ico" aria-hidden="true"><Icon name={icon} /></span>
              <span className="wj-trk-label">
                <strong>{STEP[s].short}</strong>
                <span>{state === 'done' || state === 'now' ? (when[s] ? date(when[s]) : '') : state === 'next' ? 'a seguir' : ''}</span>
              </span>
              <span className="wj-sr">{state === 'done' ? 'feito' : state === 'now' ? 'etapa atual' : 'por fazer'}</span>
            </li>
          );
        })}
      </ol>

      <details className="wj-trk-log">
        <summary>Ver tudo o que aconteceu ({events.length})</summary>
        <ol>
          {events.map((e, i) => (
            <li key={i} className={i === 0 ? 'is-last' : ''}>
              <span className="wj-trk-logdot" aria-hidden="true" />
              <span className="wj-trk-logtxt">
                <strong>{e.title}</strong>
                {e.note && <span>{e.note}</span>}
              </span>
              <time dateTime={new Date(e.at).toISOString()}>{dateTime(e.at)}</time>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
