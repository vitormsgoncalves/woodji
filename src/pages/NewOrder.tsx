import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Banner } from '@astryxdesign/core/Banner';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { CATEGORIES, orderCode, uid, type ClientOrder, type FileRef, groupOf, GROUP_LABEL } from '../lib/model';
import { WoodSwatch } from '../brand/Plank';
import { go } from '../ui';

const MAX = 20 * 1024 * 1024;
type Field = 'title' | 'category' | 'description' | 'files' | 'wood' | 'other' | 'name' | 'phone';

/** Passo numerado: mostra se está feito ou o que falta, enquanto o cliente preenche. */
function Step({ n, title, done, missing, children }: { n: number; title: string; done: boolean; missing: string[]; children: React.ReactNode }) {
  return (
    <section className={'wj-step-card' + (done ? ' is-done' : '')} aria-labelledby={`step-${n}`}>
      <HStack gap={3} vAlign="center" wrap="wrap">
        <span className="wj-step-badge" aria-hidden="true">{done ? '✓' : n}</span>
        <VStack gap={0}>
          <Heading level={2} id={`step-${n}`}>{title}</Heading>
          <Text size="sm" color="secondary">{done ? 'Feito' : missing.length ? `Falta: ${missing.join(', ')}` : 'Opcional'}</Text>
        </VStack>
      </HStack>
      <VStack gap={4} paddingBlockStart={4}>{children}</VStack>
    </section>
  );
}

export function NewOrder() {
  const st = useStore();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [wood, setWood] = useState<string>(''); // id do material, 'outra' ou 'aconselhem'
  const [other, setOther] = useState('');
  const [w, setW] = useState<number | null>(null);
  const [h, setH] = useState<number | null>(null);
  const [d, setD] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [deadline, setDeadline] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState(st.profile.name);
  const [phone, setPhone] = useState(st.profile.phone);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<null | { done: number; total: number }>(null);
  const [error, setError] = useState('');

  const needContact = !st.hasProfile;
  const woods = st.settings.materials;
  const touch = (f: Field) => () => setTouched((t) => (t[f] ? t : { ...t, [f]: true }));

  // O que falta, com o nome que o cliente reconhece. Atualiza a cada tecla.
  const phoneDigits = phone.replace(/\D/g, '').length;
  const errs: Record<Field, string> = {
    title: !title.trim() ? 'Dê um nome curto ao pedido, por exemplo "Roupeiro do quarto".' : '',
    category: !category ? 'Escolha o tipo de peça.' : '',
    description: description.trim().length < 10 ? `Escreva pelo menos uma frase (faltam ${Math.max(1, 10 - description.trim().length)} letras).` : '',
    files: files.length === 0 ? 'Junte pelo menos uma foto, esboço ou documento.' : '',
    wood: !wood ? 'Escolha uma madeira, "Outra" ou "Aconselhem-me".' : '',
    other: wood === 'outra' && other.trim().length < 3 ? 'Diga que madeira quer ou descreva-a.' : '',
    name: needContact && !name.trim() ? 'Indique o seu nome.' : '',
    phone: needContact && phoneDigits < 9 ? `Indique um telefone com 9 dígitos (tem ${phoneDigits}).` : '',
  };
  const LABEL: Record<Field, string> = { title: 'nome do pedido', category: 'tipo de peça', description: 'descrição', files: 'fotos', wood: 'madeira', other: 'qual a madeira', name: 'o seu nome', phone: 'telefone' };
  const missingOf = (fs: Field[]) => fs.filter((f) => errs[f]).map((f) => LABEL[f]);
  const step1 = missingOf(['title', 'category', 'description', 'files']);
  const step2 = missingOf(['wood', 'other']);
  const step4 = missingOf(['name', 'phone']);
  const allMissing = [...step1, ...step2, ...(needContact ? step4 : [])];
  const ok = allMissing.length === 0;

  /** Erro só depois de o campo ser deixado ou de tentar enviar; marca como certo assim que fica válido. */
  const status = (f: Field) => {
    if (errs[f]) return (tried || touched[f]) ? { type: 'error' as const, message: errs[f] } : undefined;
    return touched[f] ? { type: 'success' as const } : undefined;
  };
  const canSave = !!st.p?.db && !!st.p?.uid;

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setTried(true); setError('');
    if (!ok) {
      const first = (Object.keys(errs) as Field[]).find((f) => errs[f]);
      document.getElementById('f-' + first)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    try {
      setBusy({ done: 0, total: files.length });
      if (needContact) await st.saveProfile({ ...st.profile, name: name.trim(), phone: phone.trim() });
      const refs: FileRef[] = [];
      for (const f of files) { refs.push(await st.upload(f)); setBusy((b) => b && { ...b, done: b.done + 1 }); }
      const id = uid();
      const m = woods.find((x) => x.id === wood);
      const o: ClientOrder = {
        id, code: orderCode(), title: title.trim(), category: category!, description: description.trim(),
        files: refs, createdAt: Date.now(),
        wood: m ? { materialId: m.id, name: m.name } : wood === 'outra' ? { name: 'Outra', other: other.trim() } : { name: 'A Woodji aconselha', advise: true },
        ...(w && h && d ? { dims: { w, h, d } } : {}),
        ...(budget ? { budget } : {}), ...(deadline ? { deadline } : {}),
      };
      await st.createOrder(o);
      toast({ body: `Pedido ${o.code} enviado. Enviámos a confirmação para o seu email.` });
      go('pedido-' + id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O envio falhou. Verifique a ligação e tente de novo.');
    } finally { setBusy(null); }
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
      <VStack gap={5} paddingBlock={6} paddingInline={4} maxWidth={760} width="100%" style={{ marginInline: 'auto' }}>
        <VStack gap={1}>
          <Heading level={1}>Pedir orçamento</Heading>
          <Text color="secondary">Quatro passos curtos. Respondemos com uma folha de orçamento: valor, medidas, desenho e prazo.</Text>
        </VStack>

        {!canSave && <Banner status="warning" title="Este pedido não pode ser enviado nesta sessão" description="Entre na sua conta para enviar pedidos." collapsible={false} />}

        <Step n={1} title="A peça" done={step1.length === 0} missing={step1}>
          <span id="f-title"><TextInput label="Nome do pedido" value={title} onChange={setTitle} onBlur={touch('title')} placeholder="Ex.: Roupeiro do quarto" isRequired status={status('title')} /></span>
          <span id="f-category"><Selector label="Tipo de peça" options={CATEGORIES} value={category ?? undefined} onChange={(v) => { setCategory(v); touch('category')(); }} placeholder="Escolha" isRequired status={status('category')} width="100%" /></span>
          <span id="f-description"><TextArea label="Descrição" value={description} onChange={setDescription} onBlur={touch('description')} rows={4} isRequired status={status('description')}
            description="Para que serve, onde vai ficar, cor ou acabamento, gavetas, portas, puxadores."
            placeholder="Ex.: roupeiro de 3 portas para um nicho, com 2 gavetas e varão. Branco mate." /></span>
          <span id="f-files"><FileInput label="Fotos, esboços e documentos" mode="dropzone" isMultiple value={files} onChange={(f) => { setFiles(Array.isArray(f) ? f : f ? [f] : []); touch('files')(); }}
            accept="image/*,application/pdf" maxSize={MAX} maxFiles={10} isRequired
            description={files.length ? `${files.length} ficheiro${files.length > 1 ? 's' : ''} pronto${files.length > 1 ? 's' : ''} a enviar.` : 'Imagens ou PDF, até 10 ficheiros de 20 MB cada.'} status={status('files')} /></span>
        </Step>

        <Step n={2} title="A madeira" done={step2.length === 0} missing={step2}>
          <fieldset id="f-wood" className="wj-woodpick">
            <legend className="wj-sr">Escolha a madeira</legend>
            {(['macico', 'placa'] as const).map((g) => {
              const list = woods.filter((m) => groupOf(m) === g);
              if (!list.length) return null;
              return (
                <span key={g} className="wj-woodgroup" role="group" aria-label={GROUP_LABEL[g]}>
                  <span className="wj-woodgroup-t" aria-hidden="true">{g === 'macico' ? 'Maciças' : 'MDF e placas'}</span>
                  {list.map((m) => (
                    <label key={m.id} className={'wj-woodopt' + (wood === m.id ? ' is-on' : '')}>
                      <input type="radio" name="wood" value={m.id} checked={wood === m.id} onChange={() => { setWood(m.id); touch('wood')(); }} />
                      <WoodSwatch m={m} />
                      <span className="wj-woodopt-name">{m.name}</span>
                    </label>
                  ))}
                </span>
              );
            })}
            <span className="wj-woodgroup-t" aria-hidden="true">Não está na lista</span>
            <label className={'wj-woodopt is-text' + (wood === 'outra' ? ' is-on' : '')}>
              <input type="radio" name="wood" value="outra" checked={wood === 'outra'} onChange={() => { setWood('outra'); touch('wood')(); }} />
              <span className="wj-woodopt-name">Outra</span>
              <span className="wj-woodopt-sub">Descreva qual quer</span>
            </label>
            <label className={'wj-woodopt is-text' + (wood === 'aconselhem' ? ' is-on' : '')}>
              <input type="radio" name="wood" value="aconselhem" checked={wood === 'aconselhem'} onChange={() => { setWood('aconselhem'); touch('wood')(); }} />
              <span className="wj-woodopt-name">Aconselhem-me</span>
              <span className="wj-woodopt-sub">A Woodji escolhe</span>
            </label>
          </fieldset>
          {tried && errs.wood && <Text role="alert">{errs.wood}</Text>}
          {wood === 'outra' && (
            <span id="f-other"><TextArea label="Descreva a madeira que quer" value={other} onChange={setOther} onBlur={touch('other')} rows={2} isRequired status={status('other')}
              placeholder="Ex.: nogueira, ou uma madeira escura e lisa como a da foto que enviei." description="Se não souber o nome, descreva a cor e o aspeto." /></span>
          )}
        </Step>

        <Step n={3} title="Medidas e prazo" done={false} missing={[]}>
          <Text color="secondary">Se não souber, deixe em branco: confirmamos as medidas antes de fechar o preço.</Text>
          <Grid columns={{ minWidth: 150, max: 3 }} gap={3}>
            <NumberInput label="Largura" value={w} onChange={setW} units="cm" min={1} max={2000} isOptional />
            <NumberInput label="Altura" value={h} onChange={setH} units="cm" min={1} max={2000} isOptional />
            <NumberInput label="Profundidade" value={d} onChange={setD} units="cm" min={1} max={2000} isOptional />
          </Grid>
          <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
            <NumberInput label="Valor que pensa gastar" value={budget} onChange={setBudget} units="Kz" min={0} step={1000} isOptional formatValue={(v) => new Intl.NumberFormat('pt-PT').format(v)} />
            <TextInput label="Para quando precisa" value={deadline} onChange={setDeadline} placeholder="Ex.: fim de janeiro" isOptional />
          </Grid>
        </Step>

        {needContact && (
          <Step n={4} title="Contacto" done={step4.length === 0} missing={step4}>
            <Text color="secondary">Fica guardado na sua conta. Usamos para combinar medições e entrega.</Text>
            <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
              <span id="f-name"><TextInput label="Nome" value={name} onChange={setName} onBlur={touch('name')} autoComplete="name" isRequired status={status('name')} /></span>
              <span id="f-phone"><TextInput label="Telefone" type="tel" value={phone} onChange={setPhone} onBlur={touch('phone')} autoComplete="tel" placeholder="923 000 000" isRequired status={status('phone')} /></span>
            </Grid>
          </Step>
        )}

        {error && <Banner status="error" title="O pedido não foi enviado" description={error} collapsible={false} />}
        {busy && busy.total > 0 && <ProgressBar label="A enviar ficheiros" value={busy.done} max={busy.total} hasValueLabel formatValueLabel={(v, m) => `${v} de ${m}`} />}
      </VStack>

      <section className="wj-submitbar" aria-label="Enviar pedido">
        <span className="wj-submitbar-in">
          <span className="wj-submitbar-msg" aria-live="polite">
            {ok ? <strong>Pronto a enviar.</strong> : <><strong>Falta:</strong> {allMissing.join(', ')}</>}
          </span>
          <Button type="submit" label="Enviar pedido" variant="primary" size="lg" isLoading={!!busy} isDisabled={!canSave} />
        </span>
      </section>
    </form>
  );
}
