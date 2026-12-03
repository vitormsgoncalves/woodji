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
import { Switch } from '@astryxdesign/core/Switch';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Thumbnail } from '@astryxdesign/core/Thumbnail';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { blobUrl, useFileUrls } from '../lib/platform';
import { CATEGORIES, uid, type FileRef, type Order, type Project } from '../lib/model';
import { ProjectCard } from '../pages/Projects';

export function projectFromOrder(o: Order): Project {
  const it = o.admin.quote?.items[0];
  return {
    id: uid(), title: o.title, category: o.category, description: o.description,
    material: it?.material ?? '', ...(it ? { dims: { w: it.w, h: it.h, d: it.d } } : o.dims ? { dims: o.dims } : {}),
    place: o.profile.city || '', photos: o.files.filter((f) => f.type.startsWith('image/')),
    published: false, deliveredAt: Date.now(), orderId: o.id,
  };
}

export function AdminProjects() {
  const { projects } = useStore();
  const [edit, setEdit] = useState<Project | null>(null);
  const blank = (): Project => ({ id: uid(), title: '', category: CATEGORIES[0], description: '', material: '', place: 'Luanda', photos: [], published: false, deliveredAt: Date.now() });
  return (
    <VStack gap={5}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={0.5}>
          <Heading level={1}>Trabalhos entregues</Heading>
          <Text color="secondary">O que publicar aqui aparece na página inicial e em Trabalhos. Os rascunhos só a equipa vê.</Text>
        </VStack>
        <Button label="Adicionar trabalho" variant="primary" onClick={() => setEdit(blank())} />
      </HStack>
      {projects.length === 0
        ? <EmptyState title="Ainda não há trabalhos" description="Adicione fotos de peças já feitas, ou abra um pedido entregue e escolha Publicar nos trabalhos." actions={<Button label="Adicionar trabalho" variant="primary" onClick={() => setEdit(blank())} />} />
        : <Grid columns={{ minWidth: 240, max: 4 }} gap={5}>{projects.map((p) => <ProjectCard key={p.id} p={p} onOpen={() => setEdit(p)} />)}</Grid>}
      {edit && <ProjectEditor key={edit.id} initial={edit} onClose={() => setEdit(null)} />}
    </VStack>
  );
}

export function ProjectEditor({ initial, onClose }: { initial: Project; onClose: () => void }) {
  useFileUrls();
  const st = useStore();
  const toast = useToast();
  const [p, setP] = useState<Project>(initial);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState<'' | 'save' | 'del'>('');
  const [prog, setProg] = useState<{ d: number; t: number } | null>(null);
  const [askDel, setAskDel] = useState(false);
  const [tried, setTried] = useState(false);
  const exists = st.projects.some((x) => x.id === p.id);
  const set = <K extends keyof Project>(k: K) => (v: Project[K]) => setP((x) => ({ ...x, [k]: v }));
  const errTitle = !p.title.trim() ? 'Dê um nome ao trabalho.' : '';
  const noPhotos = p.photos.length + files.length === 0;

  async function save() {
    setTried(true);
    if (errTitle || (p.published && noPhotos)) return;
    setBusy('save');
    try {
      const added: FileRef[] = [];
      if (files.length) setProg({ d: 0, t: files.length });
      for (const f of files) { added.push(await st.upload(f, { public: true })); setProg((x) => x && { ...x, d: x.d + 1 }); }
      await st.saveProject({ ...p, title: p.title.trim(), photos: [...p.photos, ...added] });
      toast({ body: p.published ? `"${p.title}" publicado na página inicial.` : `"${p.title}" guardado como rascunho.` });
      onClose();
    } catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
    finally { setBusy(''); setProg(null); }
  }
  async function remove() {
    setBusy('del');
    try { await st.deleteProject(p.id); toast({ body: `"${p.title}" apagado dos trabalhos.` }); onClose(); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível apagar.' }); }
    finally { setBusy(''); }
  }

  return (
    <Dialog isOpen onOpenChange={(v) => !v && onClose()} width={680} purpose="form" maxHeight="92dvh">
      <DialogHeader title={exists ? 'Editar trabalho' : 'Novo trabalho'} onOpenChange={(v) => !v && onClose()} />
      <VStack gap={4} padding={5}>
        <TextInput label="Nome" value={p.title} onChange={set('title')} placeholder="Cozinha em MDF lacado, Talatona" isRequired status={tried && errTitle ? { type: 'error', message: errTitle } : undefined} />
        <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
          <Selector label="Tipo" options={CATEGORIES} value={p.category} onChange={(v) => v && set('category')(v)} width="100%" />
          <Selector label="Material" options={st.settings.materials.map((m) => ({ value: m.id, label: m.name }))} value={p.material || undefined} onChange={(v) => v && set('material')(v)} width="100%" placeholder="Escolha" />
        </Grid>
        <TextArea label="Descrição" value={p.description} onChange={set('description')} rows={3} placeholder="O que o cliente pediu e como resolvemos." />
        <Grid columns={{ minWidth: 120, max: 4 }} gap={3}>
          <NumberInput label="Largura" units="cm" value={p.dims?.w ?? null} onChange={(v) => set('dims')({ w: v, h: p.dims?.h ?? 0, d: p.dims?.d ?? 0 })} isOptional />
          <NumberInput label="Altura" units="cm" value={p.dims?.h ?? null} onChange={(v) => set('dims')({ w: p.dims?.w ?? 0, h: v, d: p.dims?.d ?? 0 })} isOptional />
          <NumberInput label="Profundidade" units="cm" value={p.dims?.d ?? null} onChange={(v) => set('dims')({ w: p.dims?.w ?? 0, h: p.dims?.h ?? 0, d: v })} isOptional />
          <TextInput label="Local" value={p.place} onChange={set('place')} isOptional />
        </Grid>
        {p.photos.length > 0 && (
          <VStack gap={1}>
            <Text weight="semibold">Fotos ({p.photos.length}). A primeira é a capa.</Text>
            <HStack gap={2} wrap="wrap">
              {p.photos.map((f, i) => <Thumbnail key={f.id} src={blobUrl(f.id) || undefined} alt={f.name} label={f.name} showRemoveOn="always"
                onRemove={() => set('photos')(p.photos.filter((x) => x.id !== f.id))} onClick={i > 0 ? () => set('photos')([f, ...p.photos.filter((x) => x.id !== f.id)]) : undefined} />)}
            </HStack>
            {p.photos.length > 1 && <Text color="secondary" size="sm">Clique numa foto para a pôr como capa.</Text>}
          </VStack>
        )}
        <FileInput label="Juntar fotos" mode="dropzone" isMultiple value={files} onChange={(f) => setFiles(Array.isArray(f) ? f : f ? [f] : [])} accept="image/*" maxSize={20 * 1024 * 1024} maxFiles={12}
          description="Fotos da peça já montada. Peça autorização ao cliente antes de publicar fotos da casa dele."
          status={tried && p.published && noPhotos ? { type: 'error', message: 'Junte pelo menos uma foto para publicar.' } : undefined} />
        <Switch label="Publicar na página inicial" description="Desligado, fica como rascunho que só a equipa vê." value={p.published} onChange={set('published')} />
        {prog && <ProgressBar label="A enviar fotos" value={prog.d} max={prog.t} hasValueLabel formatValueLabel={(v, m) => `${v} de ${m}`} />}
        <HStack gap={2} hAlign="between" wrap="wrap">
          {exists ? <Button label="Apagar trabalho" variant="ghost" onClick={() => setAskDel(true)} /> : <span />}
          <HStack gap={2}>
            <Button label="Fechar" onClick={onClose} />
            <Button label={p.published ? 'Guardar e publicar' : 'Guardar rascunho'} variant="primary" onClick={save} isLoading={busy === 'save'} />
          </HStack>
        </HStack>
      </VStack>
      <Dialog isOpen={askDel} onOpenChange={setAskDel} width={420}>
        <DialogHeader title={`Apagar "${p.title || 'trabalho'}"?`} onOpenChange={setAskDel} />
        <VStack gap={4} padding={5}>
          <Text>Sai da página inicial e da lista de trabalhos. As fotos continuam no pedido original, se existir.</Text>
          <HStack gap={2} hAlign="end"><Button label="Manter" onClick={() => setAskDel(false)} /><Button label="Apagar trabalho" variant="destructive" onClick={remove} isLoading={busy === 'del'} /></HStack>
        </VStack>
      </Dialog>
    </Dialog>
  );
}
