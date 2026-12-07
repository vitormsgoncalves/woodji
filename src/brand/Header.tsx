import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { Button } from '@astryxdesign/core/Button';
import { Avatar } from '@astryxdesign/core/Avatar';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { Logo } from './Logo';
import { Icon, STEP, longDay } from './Tracker';
import { useStore } from '../lib/store';
import { STATUS, type Order } from '../lib/model';

// Cabeçalho e navegação da loja, ao estilo das grandes apps (Amazon, Glovo, Uber):
// ícones com movimento, contadores, menu da conta, faixa do pedido em curso e barra de separadores no telemóvel.

const mi = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: d }} />;
const MI = {
  orders: mi('<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/>'),
  bell: mi('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
  home: mi('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  card: mi('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>'),
  user: mi('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  exit: mi('<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>'),
};

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export function NavIcon({ name }: { name: 'home' | 'works' | 'plus' | 'orders' | 'user' | 'bell' | 'shop' }) {
  switch (name) {
    case 'home': return <svg className="wj-ni wj-ni-home" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M3 11l9-7 9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /><path className="wj-ni-smoke" d="M17 3v3" /></svg>;
    case 'works': return <svg className="wj-ni wj-ni-works" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" /><rect className="wj-ni-tile" x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></svg>;
    case 'plus': return <svg className="wj-ni wj-ni-plus" viewBox="0 0 24 24" {...stroke} strokeWidth={2.4} aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
    case 'orders': return <svg className="wj-ni wj-ni-orders" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M3 8l9-4 9 4v9l-9 4-9-4z" /><path d="M3 8l9 4 9-4M12 12v9" /><path d="M7.5 6l9 4" /></svg>;
    case 'user': return <svg className="wj-ni wj-ni-user" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
    case 'bell': return <svg className="wj-ni wj-ni-bell" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>;
    case 'shop': return <svg className="wj-ni" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M4 9h16l-1 11H5z" /><path d="M8 9V6a4 4 0 0 1 8 0v3" /></svg>;
  }
}

const open = (o: Order) => !['entregue', 'cancelado'].includes(o.admin.status);
/** O pedido mais urgente primeiro: por pagar, depois o que mudou há menos tempo. */
function activeOrders(list: Order[]) {
  const last = (o: Order) => Math.max(o.createdAt, ...(o.admin.history ?? []).map((h) => h.at));
  return list.filter(open).sort((a, b) => {
    const pa = a.admin.status === 'orcamentado' && !a.payment ? 1 : 0;
    const pb = b.admin.status === 'orcamentado' && !b.payment ? 1 : 0;
    return pb - pa || last(b) - last(a);
  });
}

function Count({ n, label }: { n: number; label: string }) {
  if (!n) return null;
  return <span className="wj-count" aria-label={label}>{n > 9 ? '9+' : n}</span>;
}

export function SiteHeader({ page }: { page: string }) {
  const st = useStore();
  const signed = st.signedIn;
  const unread = st.notifications.filter((n) => !n.readAt).length;
  const active = activeOrders(st.myOrders).length;
  const name = st.profile.name || st.account?.name || st.account?.email || 'Cliente';
  const first = name.split(/[ @]/)[0];
  const canSignOut = st.mode === 'supabase';

  return (
    <TopNav label="Navegação principal"
      heading={<a href="#inicio" aria-label="Woodji, início" className="wj-brandlink"><Logo size={32} /></a>}
      endContent={<span className="wj-hd-end">
        {st.p?.isAdmin && <Button label="Gestão da loja" variant="ghost" href="#admin" icon={<NavIcon name="shop" />} />}
        <a href="#pedir" className={'wj-hcta' + (page === 'pedir' ? ' is-on' : '')}><NavIcon name="plus" /><span>Pedir orçamento</span></a>
        {signed && (
          <a href="#conta-notificacoes" className={'wj-iconbtn' + (unread ? ' has-new' : '')} aria-label={unread ? `Notificações, ${unread} por ler` : 'Notificações'}>
            <NavIcon name="bell" /><Count n={unread} label={`${unread} por ler`} />
          </a>
        )}
        {signed ? (
          <DropdownMenu alignment="end" menuWidth={260} hasChevron={false}
            renderTrigger={(props) => (
              <button {...props} type="button" className="wj-me" aria-label={`Conta de ${first}`}>
                <Avatar name={name} size="sm" tooltip={false} />
                <span className="wj-me-txt"><small>Olá, {first}</small><b>A minha conta</b></span>
              </button>
            )}
            items={[
              { type: 'section', title: name, items: [
                { label: 'Os meus pedidos', href: '#pedidos', icon: MI.orders, description: active ? `${active} em curso` : undefined },
                { label: 'Notificações', href: '#conta-notificacoes', icon: MI.bell, description: unread ? `${unread} por ler` : undefined },
                { label: 'Moradas', href: '#conta-moradas', icon: MI.home },
                { label: 'Pagamentos', href: '#conta-pagamentos', icon: MI.card },
                { label: 'Dados pessoais', href: '#conta-dados', icon: MI.user },
              ] },
              ...(canSignOut ? [{ type: 'divider' as const }, { label: 'Sair', onClick: () => st.signOut(), icon: MI.exit }] : []),
            ]} />
        ) : canSignOut && (
          <a href="#conta" className="wj-me is-out"><NavIcon name="user" /><span className="wj-me-txt"><small>Olá</small><b>Entrar</b></span></a>
        )}
      </span>}>
      <TopNavItem label="Início" href="#inicio" isSelected={page === 'inicio'} icon={<NavIcon name="home" />} />
      <TopNavItem label="Trabalhos" href="#projetos" isSelected={page === 'projetos'} icon={<NavIcon name="works" />} />
      {signed && <TopNavItem label="Os meus pedidos" href="#pedidos" isSelected={page === 'pedidos'} icon={<span className={'wj-ni-wrap' + (active ? ' has-active' : '')}><NavIcon name="orders" /><Count n={active} label={`${active} em curso`} /></span>} />}
    </TopNav>
  );
}

/** Faixa do pedido em curso, como a da Glovo ou da Uber: aparece em todas as páginas até à entrega. */
export function LiveOrderBar({ page }: { page: string }) {
  const st = useStore();
  if (!st.signedIn || page === 'pedidos') return null;
  const list = activeOrders(st.myOrders);
  const o = list[0];
  if (!o) return null;
  const s = o.admin.status;
  const toPay = s === 'orcamentado' && !o.payment;
  const icon = s === 'pronto' ? 'truck' : STEP[s].icon;
  const line = toPay ? 'Orçamento pronto, falta pagar'
    : o.admin.deliveryDate ? `${STATUS[s].label}. Entrega prevista ${longDay(o.admin.deliveryDate)}`
    : STATUS[s].label;
  return (
    <a href={'#pedido-' + o.id} className={'wj-live' + (toPay ? ' is-pay' : '')}>
      <span className="wj-live-ico wj-trk-step is-now" aria-hidden="true"><span className="wj-trk-ico"><Icon name={icon} /></span></span>
      <span className="wj-live-txt"><b>{o.title}</b><span>{line}</span></span>
      {list.length > 1 && <span className="wj-live-more">+{list.length - 1}</span>}
      <span className="wj-live-go">{toPay ? 'Pagar' : 'Seguir'}<svg viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span>
    </a>
  );
}

/** Barra de separadores no fundo do ecrã do telemóvel. */
export function TabBar({ page }: { page: string }) {
  const st = useStore();
  const signed = st.signedIn;
  const active = activeOrders(st.myOrders).length;
  const unread = st.notifications.filter((n) => !n.readAt).length;
  const tab = (h: string, label: string, icon: React.ReactNode, on: boolean) => (
    <a href={'#' + h} className={'wj-tab' + (on ? ' is-on' : '')} aria-current={on ? 'page' : undefined}>{icon}<span>{label}</span></a>
  );
  return (
    <nav className="wj-tabbar" aria-label="Navegação rápida">
      {tab('inicio', 'Início', <NavIcon name="home" />, page === 'inicio')}
      {tab('projetos', 'Trabalhos', <NavIcon name="works" />, page === 'projetos')}
      <a href="#pedir" className={'wj-tab wj-tab-main' + (page === 'pedir' ? ' is-on' : '')} aria-label="Pedir orçamento"><span className="wj-tab-plus"><NavIcon name="plus" /></span><span>Pedir</span></a>
      {signed
        ? tab('pedidos', 'Pedidos', <span className={'wj-ni-wrap' + (active ? ' has-active' : '')}><NavIcon name="orders" /><Count n={active} label={`${active} em curso`} /></span>, page === 'pedidos')
        : tab('conta', 'Entrar', <NavIcon name="user" />, page === 'conta')}
      {signed && tab('conta', 'Conta', <span className="wj-ni-wrap"><NavIcon name="user" /><Count n={unread} label={`${unread} notificações`} /></span>, page === 'conta')}
    </nav>
  );
}
