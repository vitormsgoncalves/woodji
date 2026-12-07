import { AppShell } from '@astryxdesign/core/AppShell';
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav';
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { VStack } from '@astryxdesign/core/VStack';
import { Center } from '@astryxdesign/core/Center';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Logo } from './brand/Logo';
import { useStore } from './lib/store';
import { NeedsAccount } from './pages/Auth';
import { IS_DEMO } from './lib/platform';
import { resetDemo } from './lib/demo';
import { useHash } from './ui';
import { Home } from './pages/Home';
import { Brand } from './pages/Brand';
import { NewOrder } from './pages/NewOrder';
import { MyOrders, OrderDetail } from './pages/MyOrders';
import { Account } from './pages/Account';
import { Dashboard } from './admin/Dashboard';
import { AdminOrders } from './admin/Orders';
import { QuoteEditor } from './admin/QuoteEditor';
import { Clients } from './admin/Clients';
import { SettingsPage } from './admin/Settings';
import { AdminProjects } from './admin/Projects';
import { WoodsPage } from './admin/Woods';
import { ProjectsPage } from './pages/Projects';

const BellIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
);

const PUBLIC = [
  { h: 'inicio', label: 'Início' },
  { h: 'projetos', label: 'Trabalhos' },
  { h: 'pedir', label: 'Pedir orçamento' },
  { h: 'pedidos', label: 'Os meus pedidos' },
  { h: 'conta', label: 'A minha conta' },
];
const ADMIN = [
  { h: 'admin', label: 'Painel', icon: 'home' },
  { h: 'admin-pedidos', label: 'Pedidos', icon: 'document' },
  { h: 'admin-clientes', label: 'Clientes', icon: 'users' },
  { h: 'admin-madeiras', label: 'Madeiras e página inicial', icon: 'image' },
  { h: 'admin-projetos', label: 'Trabalhos entregues', icon: 'image' },
  { h: 'admin-marca', label: 'Guia da marca', icon: 'star' },
  { h: 'admin-definicoes', label: 'Definições', icon: 'settings' },
];

function Notice() {
  const { load, p } = useStore();
  if (useStore().mode === 'supabase') return load === 'slow' ? <Banner status="info" title="Os dados estão a demorar a chegar" description="Verifique a ligação à internet." collapsible={false} container="section" /> : null;
  if (IS_DEMO) return <Banner status="info" title="Versão de demonstração" description="Os dados são fictícios e ficam só neste navegador. Pode fazer pedidos e entrar na gestão da loja para ver os dois lados." collapsible={false} container="section" endContent={<Button label="Repor dados" size="sm" onClick={resetDemo} />} />;
  if (load === 'offline') return <Banner status="warning" title="Os pedidos não podem ser guardados aqui" description="Abra esta página com sessão iniciada no Claude e com acesso de Contribuidor para enviar pedidos e guardar a ficha." collapsible={false} container="section" />;
  if (load === 'slow') return <Banner status="info" title="Os dados estão a demorar a chegar" description="A ligação continua a tentar. O que vê pode estar desatualizado." collapsible={false} container="section" />;
  if (p && p.db && !p.uid) return <Banner status="warning" title="Sessão sem identificação" description="Sem conta não é possível guardar pedidos nem a ficha de cliente." collapsible={false} container="section" />;
  return null;
}

export default function App() {
  const hash = useHash('inicio');
  const st = useStore();
  const { p, load } = st;
  const isAdminRoute = hash.startsWith('admin');
  const isAdmin = !!p?.isAdmin;

  if (isAdminRoute) {
    if (!p || load === 'loading') return <Center height="100dvh"><Spinner label="A carregar" /></Center>;
    const section = hash.startsWith('admin-pedido-') ? 'admin-pedidos' : hash;
    return (
      <AppShell
        sideNav={
          <SideNav aria-label="Gestão" header={<a href="#admin" aria-label="Painel Woodji" style={{ display: 'block', padding: 'var(--spacing-2)' }}><Logo size={30} /></a>}
            footer={<>{st.mode === 'supabase' && st.signedIn && <Button label="Sair" variant="ghost" onClick={() => st.signOut()} />}<Button label="Ver a loja" variant="ghost" href="#inicio" /></>}>
            <SideNavSection title="Gestão">
              {ADMIN.map((n) => <SideNavItem key={n.h} label={n.label} href={'#' + n.h} icon={n.icon as never} isSelected={section === n.h} />)}
            </SideNavSection>
          </SideNav>
        }
        contentPadding={6}
      >
        <Notice />
        {st.mode === 'supabase' && !st.signedIn ? <NeedsAccount title="Entrar na gestão da Woodji" description="Use a conta da equipa."><span /></NeedsAccount> : !isAdmin ? (
          <Banner status="error" title="Área reservada à equipa Woodji" description="Só o dono da loja e os editores podem gerir pedidos." collapsible={false} endContent={<Button label="Voltar à loja" href="#inicio" />} />
        ) : hash === 'admin' ? <Dashboard />
          : hash === 'admin-pedidos' ? <AdminOrders />
          : hash.startsWith('admin-pedido-') ? <QuoteEditor key={hash} ref_={hash.slice(13)} />
          : hash === 'admin-clientes' ? <Clients />
          : hash === 'admin-definicoes' ? <SettingsPage />
          : hash === 'admin-projetos' ? <AdminProjects />
          : hash === 'admin-madeiras' ? <WoodsPage />
          : hash === 'admin-marca' ? <Brand />
          : <Dashboard />}
      </AppShell>
    );
  }

  const page = hash.startsWith('pedido-') ? 'pedidos' : hash.startsWith('conta') || hash === 'ficha' ? 'conta' : hash;
  const unread = st.notifications.filter((n) => !n.readAt).length;
  return (
    <AppShell
      height="auto"
      variant="wash"
      topNav={
        <TopNav label="Navegação principal" heading={<a href="#inicio" aria-label="Woodji, início" style={{ display: 'flex' }}><Logo size={32} /></a>}
          endContent={<>
            {isAdmin && <Button label="Gestão da loja" variant="primary" href="#admin" />}
            {st.signedIn && st.mode === 'supabase' && <Button label={unread ? `Notificações (${unread})` : 'Notificações'} variant={unread ? 'secondary' : 'ghost'} href="#conta-notificacoes" icon={<BellIcon />} isIconOnly={!unread} />}
            {st.mode === 'supabase' && (st.signedIn
              ? <Button label="Sair" variant="ghost" onClick={() => st.signOut()} />
              : <Button label="Entrar" variant="secondary" href="#pedidos" />)}
          </>}>
          {PUBLIC.filter((n) => n.h !== 'conta' || st.signedIn).map((n) => <TopNavItem key={n.h} label={n.label} href={'#' + n.h} isSelected={page === n.h} />)}
        </TopNav>
      }
      contentPadding={0}
    >
      <Notice />
      <VStack padding={0}>
        {hash === 'pedir' ? <NeedsAccount title="Crie a sua conta para pedir o orçamento" description="Com a conta recebe o orçamento, paga e vê o estado de cada pedido até à entrega. Leva poucos segundos."><NewOrder /></NeedsAccount>
          : hash === 'pedidos' ? <NeedsAccount title="Entre para ver os seus pedidos" description="Use a mesma conta com que fez o pedido."><MyOrders /></NeedsAccount>
          : hash.startsWith('pedido-') ? <NeedsAccount title="Entre para ver este pedido" description="Use a mesma conta com que fez o pedido."><OrderDetail key={hash} id={hash.slice(7)} /></NeedsAccount>
          : hash === 'ficha' || hash.startsWith('conta') ? <NeedsAccount title="Entre na sua conta" description="Veja os seus pedidos, orçamentos, pagamentos e moradas."><Account section={hash === 'ficha' ? 'dados' : hash.replace(/^conta-?/, '')} /></NeedsAccount>
          : hash === 'projetos' ? <ProjectsPage />
          : <Home />}
      </VStack>
    </AppShell>
  );
}
