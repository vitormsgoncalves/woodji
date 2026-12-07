import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Badge } from '@astryxdesign/core/Badge';
import { Avatar } from '@astryxdesign/core/Avatar';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Banner } from '@astryxdesign/core/Banner';
import { Table } from '@astryxdesign/core/Table';
import { Switch } from '@astryxdesign/core/Switch';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { STATUS, date, dateTime, kz, totals, uid, type Address, type Order } from '../lib/model';
import { blobUrl, useFileUrls } from '../lib/platform';
import { StatusBadge, Track, go } from '../ui';
import { ProfilePage } from './Profile';

// A minha conta: o centro do cliente, ao estilo das grandes lojas online.
const SECTIONS = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'notificacoes', label: 'Notificações' },
  { id: 'moradas', label: 'Moradas' },
  { id: 'pagamentos', label: 'Pagamentos' },
  { id: 'dados', label: 'Dados pessoais' },
  { id: 'seguranca', label: 'Conta e segurança' },
] as const;
type Section = typeof SECTIONS[number]['id'];

const OPEN = (o: Order) => !['entregue', 'cancelado'].includes(o.admin.status);

export function Account({ section }: { section: string }) {
  const st = useStore();
  const sec: Section = (SECTIONS.find((x) => x.id === section)?.id ?? 'resumo');
  const unread = st.notifications.filter((n) => !n.readAt).length;
  const first = (st.profile.name || st.account?.name || '').split(' ')[0];

  return (
    <VStack gap={5} paddingBlock={6} paddingInline={4} maxWidth={1100} width="100%" style={{ marginInline: 'auto' }}>
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Avatar name={st.profile.name || st.account?.email || 'Cliente'} size="lg" tooltip={false} />
        <VStack gap={0.5}>
          <Heading level={1}>{first ? `Olá, ${first}` : 'A minha conta'}</Heading>
          <Text color="secondary">{st.account?.email}</Text>
        </VStack>
      </HStack>
      <span className="wj-scroll">
        <TabList value={sec} onChange={(v) => go(v === 'resumo' ? 'conta' : 'conta-' + v)} hasDivider>
          {SECTIONS.map((s) => <Tab key={s.id} value={s.id} label={s.id === 'notificacoes' && unread ? `${s.label} (${unread})` : s.label} />)}
        </TabList>
      </span>
      {sec === 'resumo' && <Summary />}
      {sec === 'pedidos' && <Orders />}
      {sec === 'notificacoes' && <Notifications />}
      {sec === 'moradas' && <Addresses />}
      {sec === 'pagamentos' && <Payments />}
      {sec === 'dados' && <ProfilePage embedded />}
      {sec === 'seguranca' && <Security />}
    </VStack>
  );
}

function Summary() {
  const st = useStore();
  const open = st.myOrders.filter(OPEN);
  const toPay = st.myOrders.filter((o) => o.admin.status === 'orcamentado' && !o.payment);
  const next = st.myOrders.filter((o) => o.admin.deliveryDate && OPEN(o)).sort((a, b) => a.admin.deliveryDate! - b.admin.deliveryDate!)[0];
  const unread = st.notifications.filter((n) => !n.readAt);
  const tiles: { h: string; t: string; d: string }[] = [
    { h: 'conta-pedidos', t: 'Pedidos', d: `${open.length} em curso, ${st.myOrders.length - open.length} terminados` },
    { h: 'conta-notificacoes', t: 'Notificações', d: unread.length ? `${unread.length} por ler` : 'Tudo lido' },
    { h: 'conta-moradas', t: 'Moradas', d: st.profile.addresses.length ? `${st.profile.addresses.length} guardadas` : 'Adicione onde entregamos' },
    { h: 'conta-pagamentos', t: 'Pagamentos', d: 'Recibos e métodos usados' },
    { h: 'conta-dados', t: 'Dados pessoais', d: 'Nome, telefone, NIF' },
    { h: 'conta-seguranca', t: 'Conta e segurança', d: 'Sessões e a sua conta Google' },
  ];
  return (
    <VStack gap={5}>
      {toPay.map((o) => (
        <Card key={o.id} variant="yellow" padding={4}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <VStack gap={0.5}><Text weight="semibold">Orçamento por pagar: {o.title}</Text><Text>{o.admin.quote ? kz(totals(o.admin.quote, st.settings).total) : ''}, entrega {o.admin.quote?.leadDays} dias depois do pagamento</Text></VStack>
            <Button label="Ver e pagar" variant="primary" href={'#pedido-' + o.id} />
          </HStack>
        </Card>
      ))}
      <Grid columns={{ minWidth: 220, max: 3 }} gap={4}>
        <Card padding={5}><VStack gap={1}><Text color="secondary">Em curso</Text><span className="wj-num" style={{ fontSize: 40, lineHeight: 1 }}>{open.length}</span></VStack></Card>
        <Card padding={5}><VStack gap={1}><Text color="secondary">Próxima entrega</Text><span className="wj-num" style={{ fontSize: 32, lineHeight: 1.1 }}>{next ? date(next.admin.deliveryDate) : '—'}</span>{next && <Text color="secondary">{next.title}</Text>}</VStack></Card>
        <Card padding={5}><VStack gap={1}><Text color="secondary">Pedidos feitos</Text><span className="wj-num" style={{ fontSize: 40, lineHeight: 1 }}>{st.myOrders.length}</span></VStack></Card>
      </Grid>
      {open.length > 0 && (
        <VStack gap={2}>
          <Heading level={2}>A acontecer agora</Heading>
          <List hasDividers edge="flush">
            {open.slice(0, 4).map((o) => (
              <ListItem key={o.id} href={'#pedido-' + o.id} label={<Text weight="semibold">{o.title}</Text>}
                description={<VStack gap={1} paddingBlockStart={1}><Text color="secondary">{STATUS[o.admin.status].client}</Text><Track s={o.admin.status} /></VStack>}
                endContent={<StatusBadge s={o.admin.status} />} />
            ))}
          </List>
        </VStack>
      )}
      <Grid columns={{ minWidth: 220, max: 3 }} gap={3}>
        {tiles.map((t) => (
          <a key={t.h} href={'#' + t.h} className="wj-tile">
            <strong>{t.t}</strong>
            <span>{t.d}</span>
          </a>
        ))}
      </Grid>
      <HStack><Button label="Fazer um pedido novo" variant="primary" href="#pedir" /></HStack>
    </VStack>
  );
}

function Orders() {
  const st = useStore();
  const [tab, setTab] = useState<'curso' | 'feitos' | 'cancelados'>('curso');
  const groups = {
    curso: st.myOrders.filter(OPEN),
    feitos: st.myOrders.filter((o) => o.admin.status === 'entregue'),
    cancelados: st.myOrders.filter((o) => o.admin.status === 'cancelado'),
  };
  const rows = groups[tab];
  return (
    <VStack gap={4}>
      <TabList value={tab} onChange={(v) => setTab(v as typeof tab)} size="sm">
        <Tab value="curso" label={`Em curso (${groups.curso.length})`} />
        <Tab value="feitos" label={`Entregues (${groups.feitos.length})`} />
        <Tab value="cancelados" label={`Cancelados (${groups.cancelados.length})`} />
      </TabList>
      {rows.length === 0 ? (
        <EmptyState isCompact title={tab === 'curso' ? 'Nenhum pedido em curso' : tab === 'feitos' ? 'Ainda não recebeu nenhum pedido' : 'Nenhum pedido cancelado'}
          description="Os pedidos aparecem aqui assim que os envia." actions={<Button label="Pedir orçamento" variant="primary" href="#pedir" />} />
      ) : (
        <List hasDividers edge="flush">
          {rows.map((o) => (
            <ListItem key={o.id} href={'#pedido-' + o.id} label={<Text weight="semibold">{o.title}</Text>}
              description={<VStack gap={1} paddingBlockStart={1}><Text color="secondary">{o.code}, pedido a {date(o.createdAt)}{o.admin.deliveryDate ? `, entrega ${date(o.admin.deliveryDate)}` : ''}</Text>{OPEN(o) && <Track s={o.admin.status} />}</VStack>}
              endContent={<VStack gap={1} hAlign="end"><StatusBadge s={o.admin.status} />{o.admin.quote && <Text hasTabularNumbers textWrap="nowrap">{kz(totals(o.admin.quote, st.settings).total)}</Text>}</VStack>} />
          ))}
        </List>
      )}
      {tab === 'feitos' && rows.length > 0 && <Text color="secondary">Gostou? Faça um pedido parecido a partir de "Pedir orçamento" e diga que é como o {rows[0].code}.</Text>}
    </VStack>
  );
}

function Notifications() {
  const st = useStore();
  const toast = useToast();
  const unread = st.notifications.filter((n) => !n.readAt);
  const open = async (id: number, orderId: string | null) => {
    try { await st.markRead([id]); } catch { /* segue na mesma */ }
    if (orderId) go('pedido-' + orderId);
  };
  const setEmail = async (v: boolean) => {
    try { await st.saveProfile({ ...st.profile, prefs: { ...st.profile.prefs, emailStatus: v } }); toast({ body: v ? 'Vai receber emails quando o pedido mudar.' : 'Deixa de receber emails sobre os pedidos.' }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
  };
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Text color="secondary">{unread.length ? `${unread.length} por ler` : 'Está tudo lido.'}</Text>
        {unread.length > 0 && <Button label="Marcar todas como lidas" variant="ghost" onClick={() => st.markRead('all')} />}
      </HStack>
      {st.notifications.length === 0 ? (
        <EmptyState isCompact title="Sem notificações" description="Avisamos aqui quando o orçamento estiver pronto e em cada passo do pedido." />
      ) : (
        <List hasDividers edge="flush">
          {st.notifications.map((n) => (
            <ListItem key={n.id} onClick={() => open(n.id, n.orderId)}
              label={<HStack gap={2} vAlign="center">{!n.readAt && <Badge variant="yellow" label="Nova" />}<Text weight={n.readAt ? 'normal' : 'semibold'}>{n.title}</Text></HStack>}
              description={<Text color="secondary">{n.body}</Text>}
              endContent={<Text color="secondary" textWrap="nowrap">{dateTime(new Date(n.createdAt).getTime())}</Text>} />
          ))}
        </List>
      )}
      <Card padding={4} variant="muted">
        <Switch label="Receber também por email" description="Quando o orçamento fica pronto e sempre que o pedido muda de estado." value={st.profile.prefs.emailStatus} onChange={setEmail} />
      </Card>
    </VStack>
  );
}

function Addresses() {
  const st = useStore();
  const toast = useToast();
  const list = st.profile.addresses;
  const [edit, setEdit] = useState<Address | null>(null);
  const [del, setDel] = useState<Address | null>(null);
  const save = async (next: Address[], msg: string) => {
    try { await st.saveProfile({ ...st.profile, addresses: next }); toast({ body: msg }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
  };
  const makeDefault = (a: Address) => save(list.map((x) => ({ ...x, isDefault: x.id === a.id })), `"${a.label}" passa a ser a morada predefinida.`);
  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
        <Text color="secondary">A morada predefinida é a que usamos para combinar a entrega.</Text>
        <Button label="Adicionar morada" variant="primary" onClick={() => setEdit({ id: uid(), label: list.length ? '' : 'Casa', line: '', city: 'Luanda', notes: '', isDefault: list.length === 0 })} />
      </HStack>
      {list.length === 0 ? <EmptyState isCompact title="Ainda não tem moradas" description="Guarde a morada de casa ou do escritório para não a escrever em cada pedido." /> : (
        <Grid columns={{ minWidth: 260, max: 3 }} gap={3}>
          {list.map((a) => (
            <Card key={a.id} padding={4}>
              <VStack gap={1.5}>
                <HStack gap={2} vAlign="center"><Text weight="semibold">{a.label || 'Morada'}</Text>{a.isDefault && <Badge variant="green" label="Predefinida" />}</HStack>
                <Text>{a.line}</Text>
                <Text>{a.city}</Text>
                {a.notes && <Text color="secondary" size="sm">{a.notes}</Text>}
                <HStack gap={1} wrap="wrap" paddingBlockStart={1}>
                  <Button size="sm" label="Editar" onClick={() => setEdit(a)} />
                  {!a.isDefault && <Button size="sm" variant="ghost" label="Tornar predefinida" onClick={() => makeDefault(a)} />}
                  <Button size="sm" variant="ghost" label="Apagar" onClick={() => setDel(a)} />
                </HStack>
              </VStack>
            </Card>
          ))}
        </Grid>
      )}
      {edit && <AddressDialog a={edit} onClose={() => setEdit(null)} onSave={async (a) => {
        const exists = list.some((x) => x.id === a.id);
        let next = exists ? list.map((x) => (x.id === a.id ? a : x)) : [...list, a];
        if (a.isDefault) next = next.map((x) => ({ ...x, isDefault: x.id === a.id }));
        if (!next.some((x) => x.isDefault) && next[0]) next[0] = { ...next[0], isDefault: true };
        await save(next, exists ? 'Morada atualizada.' : 'Morada guardada.'); setEdit(null);
      }} />}
      <Dialog isOpen={!!del} onOpenChange={(v) => !v && setDel(null)} width={420}>
        <DialogHeader title={`Apagar "${del?.label || 'morada'}"?`} onOpenChange={(v) => !v && setDel(null)} />
        <VStack gap={4} padding={5}>
          <Text>Os pedidos já feitos não mudam.</Text>
          <HStack gap={2} hAlign="end"><Button label="Manter" onClick={() => setDel(null)} />
            <Button label="Apagar morada" variant="destructive" onClick={async () => { const d = del!; setDel(null); let next = list.filter((x) => x.id !== d.id); if (d.isDefault && next[0]) next = next.map((x, i) => ({ ...x, isDefault: i === 0 })); await save(next, 'Morada apagada.'); }} /></HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}

function AddressDialog({ a, onClose, onSave }: { a: Address; onClose: () => void; onSave: (a: Address) => Promise<void> }) {
  const [f, setF] = useState(a);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const err = !f.line.trim() ? 'Escreva a rua, o número e o bairro.' : '';
  return (
    <Dialog isOpen onOpenChange={(v) => !v && onClose()} width={520} purpose="form">
      <DialogHeader title={a.line ? 'Editar morada' : 'Nova morada'} onOpenChange={(v) => !v && onClose()} />
      <VStack gap={3} padding={5}>
        <TextInput label="Nome" value={f.label} onChange={(v) => setF({ ...f, label: v })} placeholder="Casa, Escritório" isOptional />
        <TextInput label="Rua, número, bairro" value={f.line} onChange={(v) => setF({ ...f, line: v })} autoComplete="street-address" isRequired status={tried && err ? { type: 'error', message: err } : undefined} />
        <TextInput label="Cidade" value={f.city} onChange={(v) => setF({ ...f, city: v })} autoComplete="address-level2" />
        <TextArea label="Indicações para a entrega" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} rows={2} isOptional placeholder="Prédio sem elevador, 3.º andar. Portão azul." />
        <Switch label="Usar como morada predefinida" value={f.isDefault} onChange={(v) => setF({ ...f, isDefault: v })} />
        <HStack gap={2} hAlign="end"><Button label="Cancelar" onClick={onClose} />
          <Button label="Guardar morada" variant="primary" isLoading={busy} onClick={async () => { setTried(true); if (err) return; setBusy(true); try { await onSave({ ...f, line: f.line.trim(), label: f.label.trim() }); } finally { setBusy(false); } }} /></HStack>
      </VStack>
    </Dialog>
  );
}

interface PayRow { [k: string]: unknown; id: string; when: number; order: Order; method: string; amount: number; state: 'Pago' | 'A confirmar' | 'Recusado'; proofId?: string; reason?: string | null }

function Payments() {
  const st = useStore();
  useFileUrls();
  const rows: PayRow[] = useMemo(() => {
    const out: PayRow[] = [];
    st.myOrders.forEach((o) => {
      if (o.admin.paidAt) out.push({ id: 'p' + o.id, when: o.admin.paidAt, order: o, method: o.payment?.method ?? 'Registado pela loja', amount: o.admin.paidAmount ?? (o.admin.quote ? totals(o.admin.quote, st.settings).total : 0), state: 'Pago', proofId: o.payment?.proof?.id });
      else if (o.payment && o.admin.status === 'orcamentado') out.push({ id: 'c' + o.id, when: o.payment.sentAt, order: o, method: o.payment.method, amount: o.admin.quote ? totals(o.admin.quote, st.settings).total : 0, state: 'A confirmar', proofId: o.payment.proof?.id });
    });
    st.payments.filter((p) => p.status === 'rejected').forEach((p) => {
      const o = st.myOrders.find((x) => x.id === p.orderId);
      if (o) out.push({ id: 'x' + p.id, when: new Date(p.createdAt).getTime(), order: o, method: 'Multicaixa Express', amount: p.amount, state: 'Recusado', reason: p.reason });
    });
    return out.sort((a, b) => b.when - a.when);
  }, [st.myOrders, st.payments, st.settings]);
  const paid = rows.filter((r) => r.state === 'Pago').reduce((a, r) => a + r.amount, 0);
  return (
    <VStack gap={4}>
      <Text color="secondary">Total pago: <Text as="span" weight="semibold" hasTabularNumbers>{kz(paid)}</Text></Text>
      {rows.length === 0 ? <EmptyState isCompact title="Ainda não há pagamentos" description="Quando aceitar um orçamento e pagar, o recibo fica aqui." /> : (
        <span className="wj-scroll">
          <Table<PayRow> data={rows} idKey="id" columns={[
            { key: 'when', header: 'Data', renderCell: (r) => <Text textWrap="nowrap">{date(r.when)}</Text> },
            { key: 'order', header: 'Pedido', renderCell: (r) => <VStack gap={0}><a href={'#pedido-' + r.order.id}>{r.order.title}</a><Text color="secondary" size="sm">{r.order.code}</Text></VStack> },
            { key: 'method', header: 'Método', renderCell: (r) => <VStack gap={0}><Text>{r.method}</Text>{r.reason && <Text color="secondary" size="sm">{r.reason}</Text>}</VStack> },
            { key: 'state', header: 'Estado', renderCell: (r) => <Badge variant={r.state === 'Pago' ? 'green' : r.state === 'Recusado' ? 'error' : 'yellow'} label={r.state} /> },
            { key: 'amount', header: 'Valor', align: 'end', renderCell: (r) => <Text hasTabularNumbers textWrap="nowrap">{kz(r.amount)}</Text> },
            { key: 'proof', header: 'Comprovativo', renderCell: (r) => (r.proofId && blobUrl(r.proofId) ? <a href={blobUrl(r.proofId)} target="_blank" rel="noreferrer">Abrir</a> : <Text color="secondary">—</Text>) },
          ]} />
        </span>
      )}
    </VStack>
  );
}

function Security() {
  const st = useStore();
  const toast = useToast();
  const [ask, setAsk] = useState(false);
  const requested = !!st.profile.deleteRequestedAt;
  const setReq = async (v: boolean) => {
    try { await st.saveProfile({ ...st.profile, deleteRequestedAt: v ? new Date().toISOString() : null }); toast({ body: v ? 'Pedido enviado. A Woodji confirma consigo antes de apagar.' : 'Pedido de eliminação cancelado.' }); setAsk(false); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
  };
  return (
    <VStack gap={4} maxWidth={720}>
      <Card padding={5}>
        <VStack gap={1}>
          <Text color="secondary">Entra com</Text>
          <Text weight="semibold">{st.account?.email}</Text>
          <Text color="secondary" size="sm">A palavra-passe é a da sua conta Google ou o link enviado por email. A Woodji não guarda palavras-passe.</Text>
        </VStack>
      </Card>
      <HStack gap={2} wrap="wrap">
        <Button label="Sair" onClick={() => st.signOut()} />
        <Button label="Sair em todos os dispositivos" variant="ghost" onClick={() => st.signOutEverywhere()} />
      </HStack>
      {requested
        ? <Banner status="warning" title="Pediu para apagar a conta" description={`Pedido feito a ${date(new Date(st.profile.deleteRequestedAt!).getTime())}. A Woodji vai contactá-lo antes de apagar.`} collapsible={false} endContent={<Button label="Cancelar pedido" onClick={() => setReq(false)} />} />
        : <HStack><Button label="Pedir para apagar a conta" variant="ghost" onClick={() => setAsk(true)} /></HStack>}
      <Dialog isOpen={ask} onOpenChange={setAsk} width={460}>
        <DialogHeader title="Pedir para apagar a conta?" onOpenChange={setAsk} />
        <VStack gap={4} padding={5}>
          <Text>A Woodji apaga a sua ficha, moradas e notificações. As faturas e os pedidos pagos ficam guardados o tempo que a lei exigir.</Text>
          <HStack gap={2} hAlign="end"><Button label="Manter a conta" onClick={() => setAsk(false)} /><Button label="Pedir eliminação" variant="destructive" onClick={() => setReq(true)} /></HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}
