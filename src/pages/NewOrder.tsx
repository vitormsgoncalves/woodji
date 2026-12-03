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
import { CATEGORIES, orderCode, uid, type ClientOrder, type FileRef } from '../lib/model';
import { go } from '../ui';

const MAX = 20 * 1024 * 1024;

export function NewOrder() {
  const st = useStore();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [w, setW] = useState<number | null>(null);
  const [h, setH] = useState<number | null>(null);
  const [d, setD] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [deadline, setDeadline] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState(st.profile.name);
  const [phone, setPhone] = useState(st.profile.phone);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<null | { done: number; total: number }>(null);
  const [error, setError] = useState('');

  const needContact = !st.hasProfile;
  const errs = {
    title: !title.trim() ? 'Dê um nome curto ao pedido, por exemplo "Roupeiro do quarto".' : '',
    category: !category ? 'Escolha o tipo de peça.' : '',
    description: description.trim().length < 10 ? 'Descreva a peça em pelo menos uma frase.' : '',
    files: files.length === 0 ? 'Junte pelo menos uma foto, esboço ou documento.' : '',
    name: needContact && !name.trim() ? 'Indique o seu nome.' : '',
    phone: needContact && phone.replace(/\D/g, '').length < 9 ? 'Indique um telefone com pelo menos 9 dígitos.' : '',
  };
  const ok = Object.values(errs).every((e) => !e);
  const status = (k: keyof typeof errs) => (tried && errs[k] ? { type: 'error' as const, message: errs[k] } : undefined);
  const canSave = !!st.p?.db && !!st.p?.uid;

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    setTried(true); setError('');
    if (!ok) return;
    try {
      setBusy({ done: 0, total: files.length });
      if (needContact) await st.saveProfile({ ...st.profile, name: name.trim(), phone: phone.trim() });
      const refs: FileRef[] = [];
      for (const f of files) { refs.push(await st.upload(f)); setBusy((b) => b && { ...b, done: b.done + 1 }); }
      const id = uid();
      const o: ClientOrder = {
        id, code: orderCode(), title: title.trim(), category: category!, description: description.trim(),
        files: refs, createdAt: Date.now(),
        ...(w && h && d ? { dims: { w, h, d } } : {}),
        ...(budget ? { budget } : {}), ...(deadline ? { deadline } : {}),
      };
      await st.createOrder(o);
      toast({ body: `Pedido ${o.code} enviado. Vai receber o orçamento nesta página.` });
      go('pedido-' + id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O envio falhou. Verifique a ligação e tente de novo.');
    } finally { setBusy(null); }
  }

  return (
    <form onSubmit={submit} noValidate style={{ display: "contents" }}>
    <VStack gap={6} paddingBlock={6} paddingInline={4} maxWidth={720} width="100%" style={{ marginInline: 'auto' }}>
      <VStack gap={1}>
        <Heading level={1}>Pedir orçamento</Heading>
        <Text color="secondary">Quanto mais nos mostrar, mais certo sai o preço. Respondemos com uma folha de orçamento: valor, medidas, desenho e prazo.</Text>
      </VStack>

      {!canSave && <Banner status="warning" title="Este pedido não pode ser enviado nesta sessão" description="Entre no Claude com acesso de Contribuidor a esta página para enviar pedidos." collapsible={false} />}

      <VStack gap={4} as="fieldset" style={{ border: 0, padding: 0, margin: 0 }}>
        <Heading level={2}>A peça</Heading>
        <TextInput label="Nome do pedido" value={title} onChange={setTitle} placeholder="Roupeiro do quarto" isRequired status={status('title')} />
        <Selector label="Tipo de peça" options={CATEGORIES} value={category ?? undefined} onChange={setCategory} placeholder="Escolha" isRequired status={status('category')} width="100%" />
        <TextArea label="Descrição" value={description} onChange={setDescription} rows={5} isRequired status={status('description')}
          description="Para que serve, onde vai ficar, cor ou acabamento, gavetas, portas, puxadores."
          placeholder="Por exemplo: roupeiro de 3 portas para um nicho, com 2 gavetas e varão. Branco mate." />
        <FileInput label="Fotos, esboços e documentos" mode="dropzone" isMultiple value={files} onChange={(f) => setFiles(Array.isArray(f) ? f : f ? [f] : [])}
          accept="image/*,application/pdf" maxSize={MAX} maxFiles={10} isRequired
          description="Imagens ou PDF, até 10 ficheiros de 20 MB cada." status={status('files')} />
      </VStack>

      <VStack gap={3} as="fieldset" style={{ border: 0, padding: 0, margin: 0 }}>
        <Heading level={2}>Medidas aproximadas</Heading>
        <Text color="secondary">Opcional. Se não souber, deixe em branco: confirmamos as medidas antes de fechar o preço.</Text>
        <Grid columns={{ minWidth: 150, max: 3 }} gap={3}>
          <NumberInput label="Largura" value={w} onChange={setW} units="cm" min={1} max={2000} isOptional />
          <NumberInput label="Altura" value={h} onChange={setH} units="cm" min={1} max={2000} isOptional />
          <NumberInput label="Profundidade" value={d} onChange={setD} units="cm" min={1} max={2000} isOptional />
        </Grid>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
          <NumberInput label="Valor que pensa gastar" value={budget} onChange={setBudget} units="Kz" min={0} step={1000} isOptional />
          <TextInput label="Para quando precisa" value={deadline} onChange={setDeadline} placeholder="Fim de janeiro" isOptional />
        </Grid>
      </VStack>

      {needContact && (
        <VStack gap={3} as="fieldset" style={{ border: 0, padding: 0, margin: 0 }}>
          <Heading level={2}>Contacto</Heading>
          <Text color="secondary">Fica guardado na sua ficha de cliente. Pode completá-la depois.</Text>
          <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
            <TextInput label="Nome" value={name} onChange={setName} autoComplete="name" isRequired status={status('name')} />
            <TextInput label="Telefone" type="tel" value={phone} onChange={setPhone} autoComplete="tel" placeholder="923 000 000" isRequired status={status('phone')} />
          </Grid>
        </VStack>
      )}

      {error && <Banner status="error" title="O pedido não foi enviado" description={error} collapsible={false} />}
      {tried && !ok && <Text color="secondary" role="alert">Corrija os campos assinalados para enviar.</Text>}
      {busy && busy.total > 0 && <ProgressBar label="A enviar ficheiros" value={busy.done} max={busy.total} hasValueLabel formatValueLabel={(v, m) => `${v} de ${m}`} />}
      <HStack gap={2} wrap="wrap">
        <Button type="submit" label="Enviar pedido" variant="primary" size="lg" isLoading={!!busy} isDisabled={!canSave} />
        <Button label="Cancelar" variant="ghost" size="lg" href="#inicio" />
      </HStack>
    </VStack>
    </form>
  );
}
