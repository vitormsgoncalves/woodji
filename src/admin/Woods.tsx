import { useEffect, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { uid, groupOf, type Material, type Settings } from '../lib/model';
import { Plank, TEXTURES, Backdrop, materialLook } from '../brand/Plank';
import { SPECIES, type Species } from '../brand/Wood';

const BACKDROPS = (Object.keys(SPECIES) as Species[]).map((k) => ({ value: k, label: SPECIES[k].name }));
const fmtN = (v: number) => new Intl.NumberFormat('pt-PT').format(v);
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Madeiras e página inicial: nomes, descrições, texturas, fotografias, preços e ordem. */
export function WoodsPage() {
  const st = useStore();
  const toast = useToast();
  const [f, setF] = useState<Settings>(st.settings);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Material | null>(null);
  const [uploading, setUploading] = useState('');
  const saved = JSON.stringify(st.settings);
  useEffect(() => { setF(st.settings); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(f) !== saved;

  const setM = (id: string, patch: Partial<Material>) => setF((x) => ({ ...x, materials: x.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  const move = (id: string, dir: -1 | 1) => setF((x) => {
    const a = [...x.materials]; const i = a.findIndex((m) => m.id === id); const j = i + dir;
    if (i < 0 || j < 0 || j >= a.length) return x;
    [a[i], a[j]] = [a[j], a[i]]; return { ...x, materials: a };
  });
  const add = () => {
    const id = uid();
    setF((x) => ({ ...x, materials: [{ id, name: '', m2: 0, texture: 'kambala', note: '', showHome: true, group: 'macico' }, ...x.materials] }));
    setTimeout(() => document.getElementById('wood-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };

  async function upload(m: Material, file: File | null) {
    if (!file) return;
    setUploading(m.id);
    try { const photo = await st.upload(file, { public: true }); setM(m.id, { photo, texture: 'foto' }); toast({ body: 'Fotografia carregada. Guarde para a publicar.' }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'A fotografia não foi enviada.' }); }
    finally { setUploading(''); }
  }

  async function save() {
    const bad = f.materials.find((m) => !m.name.trim());
    if (bad) { toast({ type: 'error', body: 'Dê nome a todas as madeiras antes de guardar.' }); return; }
    const badColor = f.materials.find((m) => m.texture === 'cores' && (!HEX.test(m.light ?? '') || !HEX.test(m.dark ?? '')));
    if (badColor) { toast({ type: 'error', body: `As cores de "${badColor.name}" têm de ser como #C8914F.` }); return; }
    setBusy(true);
    try { await st.saveSettings({ ...f, materials: f.materials.map((m) => ({ ...m, name: m.name.trim() })) }); toast({ body: 'Página inicial atualizada.' }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
    finally { setBusy(false); }
  }

  const shown = f.materials.filter((m) => m.showHome !== false).length;

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={0.5}>
          <Heading level={1}>Madeiras e página inicial</Heading>
          <Text color="secondary">O que mudar aqui aparece na página inicial depois de guardar. Os preços por m² servem para calcular os orçamentos.</Text>
        </VStack>
        <HStack gap={2}>
          {dirty && <Button label="Desfazer" variant="ghost" onClick={() => setF(st.settings)} />}
          <Button label="Guardar e publicar" variant="primary" onClick={save} isLoading={busy} isDisabled={!dirty} />
        </HStack>
      </HStack>

      <VStack gap={3}>
        <Heading level={2}>Fundos da página inicial</Heading>
        <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
          {([['heroWood', 'Abertura (topo da página)', 11], ['ctaWood', 'Faixa final ("Tem a ideia?")', 5]] as const).map(([k, label, seed]) => (
            <VStack key={k} gap={2}>
              <Selector label={label} options={BACKDROPS} value={f[k]} onChange={(v) => v && setF({ ...f, [k]: v })} width="100%" />
              <span className="wj-backdrop-prev"><Backdrop texture={f[k]} seed={seed} /></span>
            </VStack>
          ))}
        </Grid>
      </VStack>

      <Divider />

      <VStack gap={3}>
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={2}>
          <VStack gap={0.5}>
            <Heading level={2}>Secção "{f.woodsTitle || 'Madeiras'}"</Heading>
            <Text color="secondary">{shown} de {f.materials.length} madeiras visíveis na página inicial.</Text>
          </VStack>
          <Button label="Adicionar madeira" onClick={add} />
        </HStack>
        <Grid columns={{ minWidth: 260, max: 2 }} gap={3}>
          <TextInput label="Título da secção" value={f.woodsTitle} onChange={(v) => setF({ ...f, woodsTitle: v })} />
          <TextInput label="Frase por baixo do título" value={f.woodsText} onChange={(v) => setF({ ...f, woodsText: v })} />
        </Grid>
      </VStack>

      {f.materials.map((m, i) => {
        const look = materialLook(m);
        const tex = m.texture ?? (look.kind === 'grain' ? look.sp : 'mdf');
        return (
          <Card key={m.id} id={'wood-' + m.id} padding={4} variant={m.showHome === false ? 'muted' : 'default'}>
            <VStack gap={3}>
              <Plank m={m} i={i} />
              <Grid columns={{ minWidth: 180, max: 4 }} gap={3}>
                <Selector label="Família" options={[{ value: 'macico', label: 'Maciça' }, { value: 'placa', label: 'MDF / placa' }]} value={groupOf(m)} onChange={(v) => v && setM(m.id, { group: v as 'macico' | 'placa' })} width="100%" />
                <TextInput label="Nome" value={m.name} onChange={(v) => setM(m.id, { name: v })} placeholder="Ex.: Carvalho" isRequired status={!m.name.trim() ? { type: 'error', message: 'Dê um nome à madeira.' } : undefined} />
                <NumberInput label="Preço por m²" units="Kz" formatValue={fmtN} value={m.m2} onChange={(v) => setM(m.id, { m2: v })} min={0} step={500} />
                <Selector label="Textura" options={TEXTURES} value={tex} onChange={(v) => v && setM(m.id, { texture: v, ...(v === 'cores' && !m.light ? { light: '#C8914F', dark: '#7E4F24' } : {}) })} width="100%" />
              </Grid>
              <TextArea label="Descrição" value={m.note ?? ''} onChange={(v) => setM(m.id, { note: v })} rows={2} isOptional placeholder="Para que serve esta madeira, em uma frase." />
              {m.photo && tex !== 'foto' && <HStack gap={2} vAlign="center"><Text color="secondary">Tem uma fotografia guardada.</Text><Button size="sm" label="Usar a fotografia" onClick={() => setM(m.id, { texture: 'foto' })} /></HStack>}
              {tex === 'cores' && (
                <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
                  {(['light', 'dark'] as const).map((k) => (
                    <HStack key={k} gap={2} vAlign="end">
                      <input type="color" className="wj-color" aria-label={k === 'light' ? `Cor clara de ${m.name}` : `Cor dos veios de ${m.name}`} value={HEX.test(m[k] ?? '') ? m[k] : '#C8914F'} onChange={(e) => setM(m.id, { [k]: e.target.value.toUpperCase() })} />
                      <span style={{ flex: 1 }}><TextInput label={k === 'light' ? 'Cor clara (fundo)' : 'Cor escura (veios)'} value={m[k] ?? ''} onChange={(v) => setM(m.id, { [k]: v })} status={m[k] && !HEX.test(m[k]!) ? { type: 'error', message: 'Use o formato #C8914F.' } : undefined} /></span>
                    </HStack>
                  ))}
                </Grid>
              )}
              {(tex === 'foto' || !m.photo) && (
                <FileInput label={m.photo ? 'Trocar fotografia da textura' : 'Carregar fotografia da textura'} value={null} onChange={(file) => upload(m, Array.isArray(file) ? file[0] ?? null : file)} accept="image/*" maxSize={10 * 1024 * 1024}
                  isDisabled={uploading === m.id} isOptional description={uploading === m.id ? 'A enviar…' : m.photo ? `Em uso: ${m.photo.name}. Funciona melhor uma foto larga e de perto do veio.` : 'Opcional. Com uma foto real, a tábua passa a mostrá-la em vez da textura desenhada.'} />
              )}
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Switch label="Mostrar na página inicial" value={m.showHome !== false} onChange={(v) => setM(m.id, { showHome: v })} />
                <HStack gap={1} wrap="wrap">
                  <Button size="sm" variant="ghost" label="Subir" onClick={() => move(m.id, -1)} isDisabled={i === 0} />
                  <Button size="sm" variant="ghost" label="Descer" onClick={() => move(m.id, 1)} isDisabled={i === f.materials.length - 1} />
                  <Button size="sm" variant="ghost" label={`Apagar ${m.name || 'madeira'}`} onClick={() => setDel(m)} isDisabled={f.materials.length < 2} />
                </HStack>
              </HStack>
            </VStack>
          </Card>
        );
      })}

      <HStack gap={2}>
        <Button label="Guardar e publicar" variant="primary" onClick={save} isLoading={busy} isDisabled={!dirty} />
        <Button label="Adicionar madeira" onClick={add} />
      </HStack>

      <Dialog isOpen={!!del} onOpenChange={(v) => !v && setDel(null)} width={440}>
        <DialogHeader title={`Apagar "${del?.name}"?`} onOpenChange={(v) => !v && setDel(null)} />
        <VStack gap={4} padding={5}>
          <Text>Sai da página inicial e da lista de materiais dos orçamentos novos. Os orçamentos já feitos não mudam. Se só a quer esconder, desligue "Mostrar na página inicial".</Text>
          <HStack gap={2} hAlign="end"><Button label="Manter" onClick={() => setDel(null)} />
            <Button label="Apagar madeira" variant="destructive" onClick={() => { const d = del!; setDel(null); setF((x) => ({ ...x, materials: x.materials.filter((m) => m.id !== d.id) })); }} /></HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}
