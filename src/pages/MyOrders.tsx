import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Banner } from '@astryxdesign/core/Banner';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { FileInput } from '@astryxdesign/core/FileInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Spinner } from '@astryxdesign/core/Spinner';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { date, kz, totals, FLOW, STATUS, type Order } from '../lib/model';
import { QuoteSheet } from '../brand/QuoteSheet';
import { Files, StatusBadge, go } from '../ui';
import { OrderTracker, Icon, STEP, longDay } from '../brand/Tracker';

const page = { paddingBlock: 6 as const, paddingInline: 4 as const, maxWidth: 1000, width: '100%', style: { marginInline: 'auto' } };

export function MyOrders() {
  const { myOrders, load, settings } = useStore();
  const isOpen = (o: Order) => !['entregue', 'cancelado'].includes(o.admin.status);
  const current = myOrders.filter(isOpen);
  const done = myOrders.filter((o) => !isOpen(o));
  const card = (o: Order) => {
    const s = o.admin.status;
    const idx = FLOW.indexOf(s);
    const toPay = s === 'orcamentado' && !o.payment;
    const total = o.admin.quote ? totals(o.admin.quote, settings).total : 0;
    const line = s === 'cancelado' ? 'Pedido cancelado'
      : toPay ? 'Orçamento pronto, falta pagar'
      : s === 'entregue' ? `Entregue${o.admin.history?.length ? ' a ' + date(o.admin.history[o.admin.history.length - 1].at) : ''}`
      : o.admin.deliveryDate ? `Entrega prevista ${longDay(o.admin.deliveryDate)}`
      : STATUS[s].client;
    return (
      <a key={o.id} href={'#pedido-' + o.id} className={'wj-oc' + (isOpen(o) ? ' is-open' : '') + (toPay ? ' is-pay' : '')}>
        <span className={'wj-oc-ico wj-trk-step ' + (isOpen(o) ? 'is-now' : 'is-done')} aria-hidden="true"><span className="wj-trk-ico"><Icon name={s === 'pronto' ? 'truck' : STEP[s].icon} /></span></span>
        <span className="wj-oc-main">
          <span className="wj-oc-status">{STATUS[s].label}</span>
          <strong className="wj-oc-title">{o.title}</strong>
          <span className="wj-oc-line">{line}</span>
          {s !== 'cancelado' && <span className="wj-oc-bar" aria-label={`Etapa ${idx + 1} de ${FLOW.length}`}>{FLOW.map((f, i) => <i key={f} className={i < idx ? 'd' : i === idx ? 'n' : ''} />)}</span>}
          <span className="wj-oc-meta">{o.code}, pedido a {date(o.createdAt)}{total ? `, ${kz(total)}` : ''}</span>
        </span>
        <span className="wj-oc-go">{toPay ? 'Pagar' : isOpen(o) ? 'Seguir' : 'Ver'}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span>
      </a>
    );
  };
  return (
    <VStack gap={5} {...page}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1}>Os meus pedidos</Heading>
          <Text color="secondary">Cada pedido mostra em que fase está. Atualiza sozinho quando a oficina avança.</Text>
        </VStack>
        <Button label="Novo pedido" variant="primary" href="#pedir" />
      </HStack>
      {load === 'loading' ? <Spinner label="A carregar pedidos" /> : myOrders.length === 0 ? (
        <EmptyState title="Ainda não fez nenhum pedido" description="Envie fotos ou um esboço da peça que quer. O orçamento aparece aqui." actions={<Button label="Pedir orçamento" variant="primary" href="#pedir" />} />
      ) : (
        <VStack gap={6}>
          {current.length > 0 && <VStack gap={3}><Heading level={2}>Em curso ({current.length})</Heading><span className="wj-oclist">{current.map(card)}</span></VStack>}
          {done.length > 0 && <VStack gap={3}><Heading level={2}>Concluídos ({done.length})</Heading><span className="wj-oclist">{done.map(card)}</span></VStack>}
        </VStack>
      )}
    </VStack>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const st = useStore();
  const toast = useToast();
  const o = st.myOrders.find((x) => x.id === id);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!o) {
    if (st.load === 'loading') return <VStack {...page}><Spinner label="A carregar pedido" /></VStack>;
    return <VStack {...page}><EmptyState title="Pedido não encontrado" description="O link pode estar errado, ou o pedido pertence a outra conta." actions={<Button label="Ver os meus pedidos" href="#pedidos" />} /></VStack>;
  }
  const a = o.admin;
  const q = a.status !== 'recebido' && a.status !== 'em_analise' ? a.quote : undefined;
  const canPay = a.status === 'orcamentado' && !o.payment;
  const canCancel = (a.status === 'recebido' || a.status === 'em_analise' || a.status === 'orcamentado') && !o.payment && !o.cancelledAt;
  const total = q ? totals(q, st.settings).total : 0;

  async function cancel() {
    setBusy(true);
    try { await st.patchMyOrder(o!.id, { cancelledAt: Date.now() }); toast({ body: `Pedido ${o!.code} cancelado.` }); setCancelOpen(false); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível cancelar.' }); }
    finally { setBusy(false); }
  }

  return (
    <VStack gap={6} {...page}>
      <VStack gap={3}>
        <HStack><Button label="Todos os pedidos" variant="ghost" href="#pedidos" /></HStack>
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
          <VStack gap={1}>
            <Text color="secondary">{o.code}, pedido a {date(o.createdAt)}</Text>
            <Heading level={1}>{o.title}</Heading>
          </VStack>
          <StatusBadge s={a.status} />
        </HStack>
      </VStack>

      <OrderTracker o={o} action={canPay ? (
        <HStack gap={3} vAlign="center" wrap="wrap">
          <Button label={`Aceitar e pagar ${kz(total)}`} variant="primary" size="lg" onClick={() => setPayOpen(true)} />
          <Button label="Ver orçamento" variant="ghost" href={`#pedido-${o.id}`} onClick={(e) => { e.preventDefault(); document.getElementById('folha')?.scrollIntoView({ behavior: 'smooth' }); }} />
        </HStack>
      ) : undefined} />

      {q ? <section id="folha"><QuoteSheet o={o} q={q} s={st.settings} /></section> : a.status !== 'cancelado' && (
        <Card variant="muted" padding={5}><Text>A folha de orçamento aparece aqui quando estiver pronta. Avisamos pelo telefone da sua ficha se faltar alguma informação.</Text></Card>
      )}

      <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
        <VStack gap={3}>
          <Heading level={2}>O que enviou</Heading>
          <MetadataList>
            <MetadataListItem label="Tipo">{o.category}</MetadataListItem>
            {o.wood && <MetadataListItem label="Madeira">{o.wood.other ? `${o.wood.name}: ${o.wood.other}` : o.wood.name}</MetadataListItem>}
            {o.dims && <MetadataListItem label="Medidas">{o.dims.w} × {o.dims.h} × {o.dims.d} cm</MetadataListItem>}
            {o.budget ? <MetadataListItem label="Valor previsto">{kz(o.budget)}</MetadataListItem> : null}
            {o.deadline && <MetadataListItem label="Para quando">{o.deadline}</MetadataListItem>}
          </MetadataList>
          <Text>{o.description}</Text>
          <Files files={o.files} />
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>Precisa de ajuda?</Heading>
          <Text>Ligue ou escreva para a oficina e diga o código {o.code}. Respondemos no mesmo dia útil.</Text>
          {canCancel && <HStack><Button label="Cancelar pedido" variant="ghost" onClick={() => setCancelOpen(true)} /></HStack>}
        </VStack>
      </Grid>

      {payOpen && q && <PayDialog o={o} total={total} onClose={() => setPayOpen(false)} />}
      <Dialog isOpen={cancelOpen} onOpenChange={setCancelOpen} width={440}>
        <DialogHeader title={`Cancelar o pedido ${o.code}?`} onOpenChange={setCancelOpen} />
        <VStack gap={4} padding={5}>
          <Text>A oficina deixa de trabalhar neste orçamento. Para retomar, terá de fazer um pedido novo.</Text>
          <HStack gap={2} hAlign="end" wrap="wrap">
            <Button label="Manter pedido" onClick={() => setCancelOpen(false)} />
            <Button label="Cancelar pedido" variant="destructive" isLoading={busy} onClick={cancel} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}

type Method = 'express' | 'visa' | 'transfer';
const METHOD_LABEL: Record<Method, string> = { express: 'Multicaixa Express', visa: 'Cartão Visa', transfer: 'Transferência' };

function PayDialog({ o, total, onClose }: { o: Order; total: number; onClose: () => void }) {
  const st = useStore();
  const toast = useToast();
  const s = st.settings;
  // O cartão só aparece quando há link de pagamento; sem ele o cliente não teria como pagar.
  const methods = (['express', 'transfer', 'visa'] as Method[]).filter((m) => (m === 'express' ? s.payExpress : m === 'visa' ? s.payVisa && !!s.visaLink : s.payTransfer));
  const [method, setMethod] = useState<Method>(methods[0] ?? 'transfer');
  const [file, setFile] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [mobile, setMobile] = useState(st.profile.phone);
  const [express, setExpress] = useState<{ state: 'idle' | 'sending' | 'waiting' | 'rejected'; id?: string; msg?: string }>({ state: 'idle' });
  const auto = method === 'express' && st.expressEnabled;

  const copy = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); setCopied(k); } catch { setCopied(''); } };

  // Pede o pagamento na app Multicaixa Express do cliente e espera pela confirmação.
  async function payAuto() {
    setExpress({ state: 'sending' });
    try {
      const { id } = await st.payExpress(o.id, mobile);
      setExpress({ state: 'waiting', id });
      const started = Date.now();
      while (Date.now() - started < 150000) {
        await new Promise((r) => setTimeout(r, 5000));
        const r = await st.payStatus(id);
        if (r.status === 'accepted') { toast({ body: 'Pagamento confirmado. Obrigado! A peça entra na fila da oficina.' }); onClose(); return; }
        if (r.status === 'rejected') { setExpress({ state: 'rejected', msg: r.reason ?? 'O pagamento foi recusado.' }); return; }
      }
      setExpress({ state: 'rejected', msg: 'Não recebemos a confirmação a tempo. Se já pagou, a página atualiza sozinha em breve; se não, tente de novo.' });
    } catch (e) { setExpress({ state: 'rejected', msg: e instanceof Error ? e.message : 'O pedido de pagamento falhou.' }); }
  }
  const CopyBtn = ({ k, v }: { k: string; v: string }) => <Button size="sm" variant="ghost" label={copied === k ? 'Copiado' : 'Copiar'} onClick={() => copy(k, v)} />;

  async function send() {
    setTried(true);
    if (!file) return;
    setBusy(true);
    try {
      const proof = await st.upload(file);
      await st.patchMyOrder(o.id, { acceptedAt: Date.now(), payment: { method: METHOD_LABEL[method], reference: o.code, proof, sentAt: Date.now() } });
      toast({ body: 'Comprovativo enviado. Avisamos quando o pagamento for confirmado.' });
      onClose();
      go('pedido-' + o.id);
    } catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'O envio falhou. Tente de novo.' }); }
    finally { setBusy(false); }
  }

  return (
    <Dialog isOpen onOpenChange={(v) => !v && onClose()} width={540} purpose="form" maxHeight="92dvh">
      <DialogHeader title="Aceitar e pagar" subtitle={`${o.code}, ${kz(total)}`} onOpenChange={(v) => !v && onClose()} />
      <VStack gap={4} padding={5}>
        {methods.length > 1 && (
          <SegmentedControl label="Como quer pagar" value={method} onChange={(v) => setMethod(v as Method)}>
            {methods.map((m) => <SegmentedControlItem key={m} value={m} label={METHOD_LABEL[m]} />)}
          </SegmentedControl>
        )}
        <MetadataList>
          <MetadataListItem label="Valor a pagar"><Text weight="semibold">{kz(total)}</Text></MetadataListItem>
          <MetadataListItem label="Descritivo"><HStack gap={2} vAlign="center"><Text>{o.code}</Text><CopyBtn k="ref" v={o.code} /></HStack></MetadataListItem>
          {method === 'express' && !auto && s.express && <MetadataListItem label="Número Multicaixa Express"><HStack gap={2} vAlign="center"><Text>{s.express}</Text><CopyBtn k="exp" v={s.express.replace(/\s/g, '')} /></HStack></MetadataListItem>}
          {(method === 'transfer' || (method === 'express' && !auto && !s.express)) && <>
            {s.bank && <MetadataListItem label="Banco">{s.bank}</MetadataListItem>}
            {s.iban && <MetadataListItem label="IBAN"><HStack gap={2} vAlign="center" wrap="wrap"><Text wordBreak="break-all">{s.iban}</Text><CopyBtn k="iban" v={s.iban} /></HStack></MetadataListItem>}
            {s.holder && <MetadataListItem label="Titular">{s.holder}</MetadataListItem>}
          </>}
        </MetadataList>

        {auto && (
          <VStack gap={3}>
            {express.state === 'waiting' ? (
              <Banner status="info" title="Confirme na app Multicaixa Express" description={`Enviámos o pedido de ${kz(total)} para o ${mobile}. Abra a app e aceite o pagamento (tem cerca de 90 segundos). Esta janela fecha sozinha quando for confirmado.`} collapsible={false} />
            ) : (
              <>
                <Text>Recebe o pedido de pagamento na app Multicaixa Express do seu telemóvel. Basta aceitar: não precisa de enviar comprovativo.</Text>
                <TextInput label="Telemóvel com Multicaixa Express" type="tel" autoComplete="tel" value={mobile} onChange={setMobile} placeholder="923 000 000" />
                {express.state === 'rejected' && <Banner status="error" title="O pagamento não foi concluído" description={express.msg} collapsible={false} />}
                <HStack><Button label={express.state === 'rejected' ? 'Tentar de novo' : `Pagar ${kz(total)}`} variant="primary" isLoading={express.state === 'sending'} onClick={payAuto} /></HStack>
              </>
            )}
          </VStack>
        )}
        {method === 'express' && !auto && (s.express
          ? <Text>Na app Multicaixa Express, escolha transferir para telemóvel, use este número, o valor exato e o código do pedido como descritivo. Depois junte a captura do ecrã de confirmação.</Text>
          : s.iban
            ? <VStack gap={1}>
                <Text weight="semibold">Como pagar com Multicaixa Express</Text>
                <Text>1. Na app, abra Transferências e escolha IBAN.</Text>
                <Text>2. Cole o IBAN acima, o valor exato e {o.code} no descritivo.</Text>
                <Text>3. Guarde a captura do ecrã de confirmação e junte-a aqui.</Text>
              </VStack>
            : <Banner status="warning" title="Dados de pagamento por configurar" description="Escolha outro método, ou contacte a Woodji." collapsible={false} />)}
        {method === 'visa' && (s.visaLink
          ? <VStack gap={2}>
              <Text>O pagamento com cartão abre numa página segura do banco. No fim, guarde o recibo e junte-o aqui.</Text>
              <HStack><Button label={`Pagar ${kz(total)} com cartão`} variant="primary" href={s.visaLink.replace('{codigo}', encodeURIComponent(o.code)).replace('{valor}', String(Math.round(total)))} target="_blank" /></HStack>
            </VStack>
          : <Banner status="info" title="Pagamento com cartão em breve" description="Por agora, pague por Multicaixa Express ou transferência." collapsible={false} />)}
        {method === 'transfer' && s.iban && (
          <VStack gap={1}>
            <Text weight="semibold">Como pagar por transferência</Text>
            <Text>1. No banco ou no Multicaixa Express, transfira o valor exato para o IBAN acima.</Text>
            <Text>2. Escreva {o.code} no descritivo, para sabermos de que pedido é.</Text>
            <Text>3. Junte aqui o comprovativo. Confirmamos assim que o dinheiro entrar na conta, normalmente no mesmo dia útil.</Text>
          </VStack>
        )}
        {method === 'transfer' && !s.iban && <Banner status="warning" title="IBAN por configurar" description="Contacte a Woodji para receber o IBAN antes de pagar." collapsible={false} />}

        {!auto && <FileInput label="Comprovativo" mode="dropzone" value={file} onChange={(f) => setFile(Array.isArray(f) ? f[0] ?? null : f)} accept="image/*,application/pdf" maxSize={20 * 1024 * 1024}
          isRequired description="Captura do ecrã, foto do talão ou PDF do recibo." status={tried && !file ? { type: 'error', message: 'Junte o comprovativo para enviar.' } : undefined} />}
        <HStack gap={2} hAlign="end" wrap="wrap">
          <Button label="Fechar" onClick={onClose} />
          {!auto && <Button label="Enviar comprovativo" variant="primary" isLoading={busy} onClick={send} />}
        </HStack>
      </VStack>
    </Dialog>
  );
}
