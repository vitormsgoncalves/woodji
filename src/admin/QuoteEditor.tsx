import { useEffect, useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Banner } from '@astryxdesign/core/Banner';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { List, ListItem } from '@astryxdesign/core/List';
import { Divider } from '@astryxdesign/core/Divider';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Spinner } from '@astryxdesign/core/Spinner';
import { Link } from '@astryxdesign/core/Link';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { blobUrl, useFileUrls } from '../lib/platform';
import {
  DAY, SHAPES, STATUS, date, dateTime, kz, newQuote, suggestUnit, totals, uid,
  type Order, type Quote, type QuoteItem, type Shape, type Status,
} from '../lib/model';
import { Drawing } from '../brand/Drawing';
import { QuoteSheet } from '../brand/QuoteSheet';
import { Files, StatusBadge, Track } from '../ui';
import { ProjectEditor, projectFromOrder } from './Projects';

export function QuoteEditor({ ref_ }: { ref_: string }) {
  const st = useStore();
  const o = st.allOrders.find((x) => x.id === ref_);
  if (!o) {
    if (st.load === 'loading') return <Spinner label="A carregar pedido" />;
    return <EmptyState title="Pedido não encontrado" description="Pode ter sido apagado, ou o link está incompleto." actions={<Button label="Voltar aos pedidos" href="#admin-pedidos" />} />;
  }
  return <Editor o={o} />;
}

function Editor({ o }: { o: Order }) {
  useFileUrls();
  const st = useStore();
  const toast = useToast();
  const s = st.settings;
  const [q, setQ] = useState<Quote>(() => o.admin.quote ?? newQuote(o, s));
  const [sel, setSel] = useState(q.items[0]?.id);
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState<null | 'cancel' | 'pay'>(null);
  const [payMethod, setPayMethod] = useState<string>(o.payment?.method ?? 'Transferência bancária');
  const [payAmount, setPayAmount] = useState<number | null>(null);
  const [aiErr, setAiErr] = useState('');
  const [drawingUpload, setDrawingUpload] = useState<File | null>(null);
  const [proj, setProj] = useState<ReturnType<typeof projectFromOrder> | null>(null);
  const published = st.projects.find((x) => x.orderId === o.id);
  const saved = JSON.stringify(o.admin.quote ?? null);
  const dirty = JSON.stringify(q) !== saved;

  // Se outro admin gravar entretanto e não houver alterações locais, mostra a versão nova.
  useEffect(() => { if (o.admin.quote && !dirty) setQ(o.admin.quote); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = useMemo(() => totals(q, s), [q, s]);
  const item = q.items.find((i) => i.id === sel) ?? q.items[0];
  const a = o.admin;
  const locked = ['pago', 'em_producao', 'pronto', 'entregue', 'cancelado'].includes(a.status);
  const matOpts = s.materials.map((m) => ({ value: m.id, label: `${m.name} (${kz(m.m2)}/m²)` }));

  const setItem = (id: string, patch: Partial<QuoteItem>) => setQ((x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const recalc = (i: QuoteItem) => setItem(i.id, { unit: suggestUnit(i, s) });
  const addItem = () => {
    const n: QuoteItem = { id: uid(), desc: 'Peça nova', shape: 'movel', material: s.materials[0]?.id ?? '', w: 60, h: 60, d: 40, qty: 1, unit: 0 };
    n.unit = suggestUnit(n, s);
    setQ((x) => ({ ...x, items: [...x.items, n] })); setSel(n.id);
  };
  const laborFromPct = () => setQ((x) => ({ ...x, labor: Math.round(x.items.reduce((acc, i) => acc + i.unit * i.qty, 0) * s.laborPct / 100 / 500) * 500 }));

  async function run(label: string, fn: () => Promise<void>, ok: string) {
    setBusy(label);
    try { await fn(); toast({ body: ok }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'A ação falhou. Tente de novo.' }); }
    finally { setBusy(''); }
  }

  const saveDraft = () => run('draft', async () => {
    let quote = q;
    if (drawingUpload) { quote = { ...q, drawingFile: await st.upload(drawingUpload, { owner: o.uid }) }; setQ(quote); setDrawingUpload(null); }
    if (a.status === 'recebido') await st.setStatus(o, 'em_analise', 'Orçamento em preparação', { quote });
    else await st.patchAdmin(o.uid, o.id, { quote });
  }, 'Rascunho guardado. O cliente ainda não o vê.');

  const send = () => run('send', async () => {
    let quote: Quote = { ...q, issuedAt: Date.now() };
    if (drawingUpload) { quote = { ...quote, drawingFile: await st.upload(drawingUpload, { owner: o.uid }) }; setDrawingUpload(null); }
    setQ(quote);
    await st.setStatus(o, 'orcamentado', `Orçamento de ${kz(totals(quote, s).total)} enviado`, { quote });
  }, `Orçamento enviado a ${o.profile.name || 'cliente'}.`);

  const move = (to: Status, note: string, extra = {}) => run(to, () => st.setStatus(o, to, note, extra), `Pedido marcado como "${STATUS[to].label}".`);
  const confirmPay = () => {
    setConfirm(null); const now = Date.now(); const amount = payAmount ?? t.total;
    move('pago', `Pagamento de ${kz(amount)} confirmado (${payMethod}${o.payment ? '' : ', registado pela loja'})`, { paidAt: now, paidAmount: amount, deliveryDate: now + q.leadDays * DAY });
  };

  async function aiFill() {
    if (!st.p?.sample) return;
    setAiErr(''); setBusy('ai');
    try {
      const sample = st.p.sample;
      const lim = sample.limits ? await sample.limits() : {};
      const imgs = lim?.images
        ? await Promise.all(o.files.filter((f) => f.type.startsWith('image/')).slice(0, 4).map((f) => fetch(blobUrl(f.id)).then((r) => r.blob())))
        : [];
      const prompt = `És orçamentista numa carpintaria em Luanda. Lê o pedido do cliente${imgs.length ? ' e as imagens' : ''} e propõe as peças a fabricar.
Pedido: "${o.title}" (${o.category}). Descrição: ${o.description}
Medidas indicadas pelo cliente (cm): ${o.dims ? `${o.dims.w} x ${o.dims.h} x ${o.dims.d}` : 'não indicou'}.
Materiais disponíveis (usa o id): ${s.materials.map((m) => `${m.id} = ${m.name}`).join('; ')}.
Formas possíveis: movel (caixa com portas), mesa, painel (porta ou painel plano), prateleira.
Responde só com JSON: {"items":[{"desc":"texto curto","shape":"movel|mesa|painel|prateleira","material":"id","w":cm,"h":cm,"d":cm,"qty":n}],"notes":"2 frases para o cliente sobre acabamento e o que falta confirmar","leadDays":n}`;
      let out: { items?: Partial<QuoteItem>[]; notes?: string; leadDays?: number };
      if (sample.json) out = await sample.json(prompt, { images: imgs.length ? imgs : undefined, modelTier: 'default' });
      else { const r = await sample(prompt, { images: imgs.length ? imgs : undefined }); out = JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1)); }
      const shapes = SHAPES.map((x) => x.value);
      const items: QuoteItem[] = (out.items ?? []).slice(0, 8).map((i) => {
        const base = {
          id: uid(), desc: String(i.desc ?? 'Peça').slice(0, 80),
          shape: (shapes.includes(i.shape as Shape) ? i.shape : 'movel') as Shape,
          material: s.materials.some((m) => m.id === i.material) ? String(i.material) : s.materials[0]?.id ?? '',
          w: Math.max(1, Number(i.w) || 60), h: Math.max(1, Number(i.h) || 60), d: Math.max(1, Number(i.d) || 40), qty: Math.max(1, Math.round(Number(i.qty) || 1)), unit: 0,
        };
        return { ...base, unit: suggestUnit(base, s) };
      });
      if (!items.length) throw new Error('A análise não devolveu peças. Preencha à mão.');
      const mats = items.reduce((acc, i) => acc + i.unit * i.qty, 0);
      setQ((x) => ({ ...x, items, notes: out.notes ? String(out.notes) : x.notes, leadDays: Number(out.leadDays) > 0 ? Math.round(Number(out.leadDays)) : x.leadDays, labor: Math.round(mats * s.laborPct / 100 / 500) * 500 }));
      setSel(items[0].id);
      toast({ body: `Proposta preenchida com ${items.length} peça${items.length > 1 ? 's' : ''}. Reveja medidas e preços antes de enviar.` });
    } catch (e) {
      const code = (e as { code?: string })?.code;
      setAiErr(code === 'rate_limited' ? 'Muitos pedidos seguidos. Espere um minuto e tente de novo.' : code === 'not_granted' ? 'A análise automática não está autorizada nesta página.' : e instanceof Error ? e.message : 'A análise falhou. Preencha à mão.');
    } finally { setBusy(''); }
  }

  return (
    <VStack gap={6}>
      <VStack gap={2}>
        <HStack><Button label="Pedidos" variant="ghost" href="#admin-pedidos" /></HStack>
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
          <VStack gap={0.5}>
            <Text color="secondary">{o.code}, pedido a {dateTime(o.createdAt)}</Text>
            <Heading level={1}>{o.title}</Heading>
          </VStack>
          <HStack gap={2} wrap="wrap" vAlign="center">
            <StatusBadge s={a.status} />
            <Button label="Ver como o cliente" onClick={() => setPreview(true)} />
          </HStack>
        </HStack>
        <Track s={a.status} />
      </VStack>

      {o.payment && a.status === 'orcamentado' && (
        <Banner status="warning" title={`Comprovativo recebido a ${dateTime(o.payment.sentAt)}`} description={`${o.payment.method}. Confira o valor de ${kz(t.total)} no banco antes de confirmar.`} collapsible={false}
          endContent={<HStack gap={2}>{o.payment.proof && <Button label="Abrir comprovativo" href={blobUrl(o.payment.proof.id) || undefined} target="_blank" />}<Button label="Confirmar pagamento" variant="primary" onClick={() => setConfirm('pay')} /></HStack>} />
      )}
      {o.cancelledAt && <Banner status="error" title={`O cliente cancelou a ${dateTime(o.cancelledAt)}`} collapsible={false} />}

      <Grid columns={{ minWidth: 340, max: 2 }} gap={6}>
        <VStack gap={3}>
          <Heading level={2}>Pedido do cliente</Heading>
          <MetadataList>
            <MetadataListItem label="Cliente">{o.profile.name || 'Sem nome'}{o.profile.company ? `, ${o.profile.company}` : ''}</MetadataListItem>
            <MetadataListItem label="Telefone">{o.profile.phone || '—'}</MetadataListItem>
            {o.profile.email && <MetadataListItem label="Email">{o.profile.email}</MetadataListItem>}
            {(o.profile.address || o.profile.city) && <MetadataListItem label="Morada">{[o.profile.address, o.profile.city].filter(Boolean).join(', ')}</MetadataListItem>}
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
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
            <Heading level={2}>Desenho</Heading>
            {q.items.length > 1 && <Selector label="Peça desenhada" isLabelHidden options={q.items.map((i, k) => ({ value: i.id, label: `${k + 1}. ${i.desc}` }))} value={item?.id} onChange={(v) => v && setSel(v)} variant="secondary" />}
          </HStack>
          {item && <Drawing w={item.w} h={item.h} d={item.d} shape={item.shape} title={item.desc} />}
          <FileInput label="Substituir por um desenho próprio" value={drawingUpload} onChange={(f) => setDrawingUpload(Array.isArray(f) ? f[0] ?? null : f)} accept="image/*" isOptional isDisabled={locked}
            description={q.drawingFile ? `Em uso: ${q.drawingFile.name}` : 'Opcional. Sem ficheiro, o cliente vê o desenho gerado.'} />
          {q.drawingFile && !locked && <HStack><Button size="sm" variant="ghost" label="Voltar ao desenho gerado" onClick={() => setQ((x) => { const { drawingFile: _d, ...rest } = x; void _d; return rest; })} /></HStack>}
        </VStack>
      </Grid>

      <Divider />

      <VStack gap={4}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <VStack gap={0.5}>
            <Heading level={2}>Folha de orçamento</Heading>
            <Text color="secondary">O preço sugerido usa a área de chapa, o preço do material por m² e 15% de desperdício.</Text>
          </VStack>
          {st.p?.sample && !locked && <Button label="Propor peças a partir das fotos" onClick={aiFill} isLoading={busy === 'ai'} />}
        </HStack>
        {aiErr && <Banner status="error" title="A proposta automática falhou" description={aiErr} collapsible={false} />}
        {locked && <Banner status="info" title="Orçamento fechado" description="O pagamento já foi confirmado, por isso o orçamento não pode mudar." collapsible={false} />}

        {q.items.map((i, k) => (
          <Card key={i.id} padding={4} variant={i.id === item?.id ? 'default' : 'muted'}>
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center" gap={2} wrap="wrap">
                <Text weight="semibold">Peça {k + 1}</Text>
                <HStack gap={1}>
                  <Button size="sm" variant="ghost" label="Desenhar esta" onClick={() => setSel(i.id)} isDisabled={i.id === item?.id} />
                  {q.items.length > 1 && !locked && <Button size="sm" variant="ghost" label={`Remover peça ${k + 1}`} onClick={() => setQ((x) => ({ ...x, items: x.items.filter((y) => y.id !== i.id) }))} />}
                </HStack>
              </HStack>
              <Grid columns={{ minWidth: 200, max: 3 }} gap={3}>
                <TextInput label="Descrição" value={i.desc} onChange={(v) => setItem(i.id, { desc: v })} isReadOnly={locked} />
                <Selector label="Forma do desenho" options={SHAPES} value={i.shape} onChange={(v) => v && setItem(i.id, { shape: v as Shape })} isReadOnly={locked} width="100%" />
                <Selector label="Material" options={matOpts} value={i.material} onChange={(v) => v && setItem(i.id, { material: v })} isReadOnly={locked} width="100%" />
              </Grid>
              <Grid columns={{ minWidth: 120, max: 5 }} gap={3}>
                <NumberInput label="Largura" units="cm" value={i.w} onChange={(v) => setItem(i.id, { w: v })} min={1} isReadOnly={locked} />
                <NumberInput label="Altura" units="cm" value={i.h} onChange={(v) => setItem(i.id, { h: v })} min={1} isReadOnly={locked} />
                <NumberInput label="Profundidade" units="cm" value={i.d} onChange={(v) => setItem(i.id, { d: v })} min={1} isReadOnly={locked} />
                <NumberInput label="Quantidade" value={i.qty} onChange={(v) => setItem(i.id, { qty: v })} min={1} isIntegerOnly isReadOnly={locked} />
                <NumberInput label="Preço unitário" units="Kz" formatValue={fmtN} value={i.unit} onChange={(v) => setItem(i.id, { unit: v })} min={0} step={500} isReadOnly={locked} />
              </Grid>
              {!locked && suggestUnit(i, s) !== i.unit && (
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <Text color="secondary">Preço calculado: {kz(suggestUnit(i, s))}</Text>
                  <Button size="sm" label="Usar preço calculado" onClick={() => recalc(i)} />
                </HStack>
              )}
            </VStack>
          </Card>
        ))}
        {!locked && <HStack><Button label="Adicionar peça" onClick={addItem} /></HStack>}

        <Grid columns={{ minWidth: 300, max: 2 }} gap={6}>
          <VStack gap={3}>
            <Grid columns={{ minWidth: 150, max: 2 }} gap={3}>
              <NumberInput label="Mão de obra" units="Kz" formatValue={fmtN} value={q.labor} onChange={(v) => setQ({ ...q, labor: v })} min={0} step={500} isReadOnly={locked} />
              <NumberInput label="Acabamento" units="Kz" formatValue={fmtN} value={q.finish} onChange={(v) => setQ({ ...q, finish: v })} min={0} step={500} isReadOnly={locked} />
              <NumberInput label="Transporte e montagem" units="Kz" formatValue={fmtN} value={q.delivery} onChange={(v) => setQ({ ...q, delivery: v })} min={0} step={500} isReadOnly={locked} />
              <NumberInput label="Desconto" units="Kz" formatValue={fmtN} value={q.discount} onChange={(v) => setQ({ ...q, discount: v })} min={0} step={500} isReadOnly={locked} />
              <NumberInput label="Prazo de entrega" units="dias" value={q.leadDays} onChange={(v) => setQ({ ...q, leadDays: v })} min={1} isIntegerOnly isReadOnly={locked} />
              <NumberInput label="Validade" units="dias" value={q.validDays} onChange={(v) => setQ({ ...q, validDays: v })} min={1} isIntegerOnly isReadOnly={locked} />
            </Grid>
            {!locked && <HStack><Button size="sm" variant="ghost" label={`Mão de obra a ${s.laborPct}% das peças`} onClick={laborFromPct} /></HStack>}
            <Switch label={`Cobrar IVA (${s.vatPct}%)`} value={q.vat} onChange={(v) => setQ({ ...q, vat: v })} isDisabled={locked} />
            <TextArea label="Notas para o cliente" value={q.notes} onChange={(v) => setQ({ ...q, notes: v })} rows={3} isOptional isReadOnly={locked} placeholder="Acabamento em verniz mate. Puxadores incluídos. Confirmamos as medidas no local antes de cortar." />
          </VStack>
          <Card padding={5} variant="muted">
            <VStack gap={1.5}>
              <Row l="Peças e materiais" v={kz(t.materials)} />
              <Row l="Mão de obra" v={kz(q.labor)} />
              <Row l="Acabamento" v={kz(q.finish)} />
              <Row l="Transporte e montagem" v={kz(q.delivery)} />
              <Row l="Desconto" v={q.discount ? '− ' + kz(q.discount) : kz(0)} />
              <Row l={q.vat ? `IVA ${s.vatPct}%` : 'Sem IVA'} v={kz(t.vat)} />
              <Divider />
              <HStack hAlign="between" vAlign="end"><Text weight="semibold">Total</Text><span className="wj-num" style={{ fontSize: 44, lineHeight: 1 }} aria-live="polite">{kz(t.total)}</span></HStack>
              <Text color="secondary">Entrega {q.leadDays} dias depois do pagamento{a.deliveryDate ? `: ${date(a.deliveryDate)}` : ''}.</Text>
              {o.budget ? <Text color="secondary">O cliente previa {kz(o.budget)} ({t.total > o.budget ? 'acima' : 'dentro'} do previsto).</Text> : null}
            </VStack>
          </Card>
        </Grid>

        <HStack gap={2} wrap="wrap">
          {!locked && <>
            <Button label={a.status === 'orcamentado' ? 'Reenviar orçamento atualizado' : 'Enviar orçamento ao cliente'} variant="primary" size="lg" onClick={send} isLoading={busy === 'send'} isDisabled={!q.items.length || t.total <= 0} />
            <Button label="Guardar rascunho" size="lg" onClick={saveDraft} isLoading={busy === 'draft'} isDisabled={!dirty && !drawingUpload} />
          </>}
          {a.status === 'orcamentado' && <Button label="Marcar como pago" size="lg" onClick={() => setConfirm('pay')} />}
          {a.status === 'pago' && <Button label="Iniciar produção" variant="primary" size="lg" onClick={() => move('em_producao', 'Entrou na oficina')} isLoading={busy === 'em_producao'} />}
          {a.status === 'em_producao' && <Button label="Marcar como pronto" variant="primary" size="lg" onClick={() => move('pronto', 'Pronto para entrega')} isLoading={busy === 'pronto'} />}
          {a.status === 'pronto' && <Button label="Marcar como entregue" variant="primary" size="lg" onClick={() => move('entregue', 'Entregue ao cliente')} isLoading={busy === 'entregue'} />}
          {a.status === 'entregue' && <Button label={published ? 'Editar nos trabalhos entregues' : 'Publicar nos trabalhos entregues'} variant="primary" size="lg" onClick={() => setProj(published ?? projectFromOrder(o))} />}
          {!['entregue', 'cancelado'].includes(a.status) && <Button label="Cancelar pedido" variant="ghost" size="lg" onClick={() => setConfirm('cancel')} />}
        </HStack>
        {dirty && !locked && <Text color="secondary">Tem alterações por guardar. O cliente só vê o orçamento depois de o enviar.</Text>}
      </VStack>

      <Divider />
      <VStack gap={2}>
        <Heading level={2}>Histórico</Heading>
        <List density="compact">
          {[...a.history].reverse().map((h, i) => <ListItem key={i} label={STATUS[h.status].label} description={h.note ? <Text color="secondary">{h.note}</Text> : undefined} endContent={<Text color="secondary" textWrap="nowrap">{dateTime(h.at)}</Text>} />)}
          {o.payment && <ListItem label="Cliente enviou comprovativo" description={o.payment.proof ? <Link href={blobUrl(o.payment.proof.id) || undefined} target="_blank" label={o.payment.proof.name}>{o.payment.proof.name}</Link> : undefined} endContent={<Text color="secondary" textWrap="nowrap">{dateTime(o.payment.sentAt)}</Text>} />}
        </List>
      </VStack>

      {proj && <ProjectEditor key={proj.id} initial={proj} onClose={() => setProj(null)} />}
      <Dialog isOpen={preview} onOpenChange={setPreview} width={900} maxHeight="90dvh">
        <DialogHeader title="Assim o cliente vê o orçamento" subtitle={dirty ? 'Inclui alterações ainda não enviadas.' : undefined} onOpenChange={setPreview} />
        <VStack padding={4}><QuoteSheet o={o} q={q} s={s} /></VStack>
      </Dialog>

      <Dialog isOpen={confirm === 'pay'} onOpenChange={(v) => !v && setConfirm(null)} width={460}>
        <DialogHeader title="Marcar como pago" onOpenChange={(v) => !v && setConfirm(null)} />
        <VStack gap={4} padding={5}>
          <Text>O pedido passa a "Pagamento confirmado" e a entrega fica marcada para {date(Date.now() + q.leadDays * DAY)}. O orçamento deixa de poder ser alterado.{o.payment ? '' : ' O cliente não enviou comprovativo: confirme que o dinheiro entrou.'}</Text>
          <Selector label="Como pagou" options={['Multicaixa Express', 'Cartão Visa', 'Transferência bancária', 'Numerário', 'Outro']} value={payMethod} onChange={(v) => v && setPayMethod(v)} width="100%" />
          <NumberInput label="Valor recebido" units="Kz" formatValue={fmtN} value={payAmount ?? t.total} onChange={setPayAmount} min={0} step={500} description={payAmount !== null && payAmount !== t.total ? `O orçamento é de ${kz(t.total)}.` : undefined} />
          <HStack gap={2} hAlign="end" wrap="wrap">
            <Button label="Ainda não" onClick={() => setConfirm(null)} />
            <Button label="Marcar como pago" variant="primary" onClick={confirmPay} isLoading={busy === 'pago'} />
          </HStack>
        </VStack>
      </Dialog>
      <Dialog isOpen={confirm === 'cancel'} onOpenChange={(v) => !v && setConfirm(null)} width={460}>
        <DialogHeader title={`Cancelar o pedido ${o.code}?`} onOpenChange={(v) => !v && setConfirm(null)} />
        <VStack gap={4} padding={5}>
          <Text>O cliente vê o pedido como cancelado. O histórico fica guardado.</Text>
          <HStack gap={2} hAlign="end" wrap="wrap">
            <Button label="Manter pedido" onClick={() => setConfirm(null)} />
            <Button label="Cancelar pedido" variant="destructive" onClick={() => { setConfirm(null); move('cancelado', 'Cancelado pela Woodji'); }} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}

const fmtN = (v: number) => new Intl.NumberFormat('pt-PT').format(v);

function Row({ l, v }: { l: string; v: string }) {
  return <HStack hAlign="between" gap={2}><Text color="secondary">{l}</Text><Text hasTabularNumbers textWrap="nowrap">{v}</Text></HStack>;
}
