import { useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useStore } from '../lib/store';
import { blobUrl, useFileUrls } from '../lib/platform';
import { type Project } from '../lib/model';
import { WoodGrain, speciesFor } from '../brand/Wood';

const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const when = (t: number) => { const d = new Date(t); return `${MES[d.getMonth()]} ${d.getFullYear()}`; };

export function ProjectCard({ p, onOpen }: { p: Project; onOpen: () => void }) {
  const { settings } = useStore();
  useFileUrls();
  const mat = settings.materials.find((m) => m.id === p.material)?.name ?? '';
  const cover = p.photos.find((f) => f.type.startsWith('image/'));
  return (
    <button type="button" className="wj-project" onClick={onOpen} aria-label={`${p.title}, ver fotos e detalhes`}>
      <span className="wj-project-img">
        {cover ? <img src={blobUrl(cover.id) || undefined} alt="" loading="lazy" width={480} height={360} /> : <WoodGrain species={speciesFor(p.material, mat)} seed={p.title.length} />}
        {p.photos.some((f) => f.type.startsWith('video/')) && <span className="wj-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>Vídeo</span>}
        {!p.published && <span className="wj-draft">Rascunho</span>}
      </span>
      <span className="wj-project-txt">
        <strong>{p.title}</strong>
        <span>{[mat, p.place].filter(Boolean).join(', ')}</span>
      </span>
    </button>
  );
}

export function ProjectDialog({ p, onClose }: { p: Project; onClose: () => void }) {
  const { settings } = useStore();
  useFileUrls();
  const vids = p.photos.filter((f) => f.type.startsWith('video/'));
  // A foto com o mesmo nome do vídeo é a capa: não aparece repetida na galeria.
  const posters = new Set(vids.map((v) => v.id.replace(/\.\w+$/, '.jpg')));
  const imgs = p.photos.filter((f) => f.type.startsWith('image/') && !(vids.length && posters.has(f.id)));
  const media = [...vids, ...imgs];
  const strip = useRef<HTMLSpanElement>(null);
  const move = (dir: number) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth, behavior: 'smooth' });
  return (
    <Dialog isOpen onOpenChange={(v) => !v && onClose()} width={880} maxHeight="92dvh">
      <DialogHeader title={p.title} subtitle={`${p.category}, entregue em ${when(p.deliveredAt)}`} onOpenChange={(v) => !v && onClose()} />
      <VStack gap={4} padding={5}>
        {media.length > 0 && (
          <VStack gap={2}>
            <span className="wj-gallery" ref={strip} tabIndex={0} aria-label="Fotos do trabalho"
              onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}>
              {media.map((f, i) => f.type.startsWith('video/')
                ? <video key={f.id} src={blobUrl(f.id) || undefined} poster={blobUrl(f.id.replace(/\.\w+$/, '.jpg')) || undefined} controls playsInline muted autoPlay loop preload="metadata" aria-label={`${p.title}, vídeo`} />
                : <img key={f.id} src={blobUrl(f.id) || undefined} alt={`${p.title}, foto ${i + 1} de ${media.length}`} loading="lazy" />)}
            </span>
            {media.length > 1 && <HStack gap={2} hAlign="end"><Button size="sm" label="Foto anterior" onClick={() => move(-1)} /><Button size="sm" label="Foto seguinte" onClick={() => move(1)} /></HStack>}
          </VStack>
        )}
        <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
          <Text>{p.description}</Text>
          <MetadataList>
            <MetadataListItem label="Material">{settings.materials.find((m) => m.id === p.material)?.name ?? '—'}</MetadataListItem>
            {p.dims && <MetadataListItem label="Medidas">{p.dims.w} × {p.dims.h} × {p.dims.d} cm</MetadataListItem>}
            {p.place && <MetadataListItem label="Local">{p.place}</MetadataListItem>}
          </MetadataList>
        </Grid>
        <HStack><Button label="Pedir algo parecido" variant="primary" href="#pedir" onClick={onClose} /></HStack>
      </VStack>
    </Dialog>
  );
}

export function ProjectsPage() {
  const { projects, p } = useStore();
  const [open, setOpen] = useState<Project | null>(null);
  return (
    <VStack gap={5} paddingBlock={6} paddingInline={4} maxWidth={1240} width="100%" style={{ marginInline: 'auto' }}>
      <VStack gap={1}>
        <Heading level={1}>Trabalhos entregues</Heading>
        <Text color="secondary">Peças que saíram da nossa oficina para casas, empresas e espaços públicos.</Text>
      </VStack>
      {projects.length === 0 ? (
        <EmptyState title="Ainda não há trabalhos publicados" description={p?.isAdmin ? 'Publique um pedido entregue ou adicione um trabalho em Gestão, Projetos.' : 'Volte em breve, ou envie já a sua ideia.'}
          actions={p?.isAdmin ? <Button label="Adicionar trabalho" variant="primary" href="#admin-projetos" /> : <Button label="Pedir orçamento" variant="primary" href="#pedir" />} />
      ) : (
        <Grid columns={{ minWidth: 260, max: 3 }} gap={5}>
          {projects.map((x) => <ProjectCard key={x.id} p={x} onOpen={() => setOpen(x)} />)}
        </Grid>
      )}
      {open && <ProjectDialog p={open} onClose={() => setOpen(null)} />}
    </VStack>
  );
}
