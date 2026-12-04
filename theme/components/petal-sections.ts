import type { ComponentType } from 'react';
import { frontmatterOf, isPublished, parseList, withoutFrontmatter } from '../frontmatter';
import Architecture from '../../docs/sections/code-is-architecture.mdx';
import ArchitectureSource from '../../docs/sections/code-is-architecture.mdx?raw';
import History from '../../docs/sections/history-in-cities.mdx';
import HistorySource from '../../docs/sections/history-in-cities.mdx?raw';
import Forest from '../../docs/sections/the-forest.mdx';
import ForestSource from '../../docs/sections/the-forest.mdx?raw';
import GuitarHero from '../../docs/sections/guitar-hero.mdx';
import GuitarHeroSource from '../../docs/sections/guitar-hero.mdx?raw';
import Eagle from '../../docs/sections/like-an-eagle.mdx';
import EagleSource from '../../docs/sections/like-an-eagle.mdx?raw';
import Cooking from '../../docs/sections/cooking-a-dish.mdx';
import CookingSource from '../../docs/sections/cooking-a-dish.mdx?raw';
// import Dance from '../../docs/sections/code-is-dance.mdx';
// import DanceSource from '../../docs/sections/code-is-dance.mdx?raw';
import SystemDance from '../../docs/sections/the-system-dance.mdx';
import SystemDanceSource from '../../docs/sections/the-system-dance.mdx?raw';
import DataDance from '../../docs/sections/the-data-dance.mdx';
import DataDanceSource from '../../docs/sections/the-data-dance.mdx?raw';
import TeamDance from '../../docs/sections/the-team-dance.mdx';
import TeamDanceSource from '../../docs/sections/the-team-dance.mdx?raw';
import PartnerDance from '../../docs/sections/the-partner-dance.mdx';
import PartnerDanceSource from '../../docs/sections/the-partner-dance.mdx?raw';
import FlowState from '../../docs/sections/the-flow-state-in-coding.mdx';
import FlowStateSource from '../../docs/sections/the-flow-state-in-coding.mdx?raw';
import Forging from '../../docs/sections/forging-code.mdx';
import ForgingSource from '../../docs/sections/forging-code.mdx?raw';
import Creative from '../../docs/sections/coders-are-creative.mdx';
import CreativeSource from '../../docs/sections/coders-are-creative.mdx?raw';
import Pioneers from '../../docs/sections/programmers-are-pioneers.mdx';
import PioneersSource from '../../docs/sections/programmers-are-pioneers.mdx?raw';
import CodeAsPoetry from '../../docs/sections/code-as-poetry.mdx';
import CodeAsPoetrySource from '../../docs/sections/code-as-poetry.mdx?raw';

// Each petal keeps its own section id so it can host a different article later.
// Import an MDX article and add a PETAL_SECTION_OVERRIDES entry to assign it
// to a specific petal. Indices follow the GLB petal meshes sorted by name.
export interface PetalSection extends Article {
  petalIndex: number;
  id: string;
}

interface Article {
  /** The poem's file name, and its place in the URL: `#<slug>` opens it. */
  slug: string;
  title: string;
  /** Tags shown on the poem, from its frontmatter `tags`. */
  tags: readonly PoemTag[];
  published: boolean;
  Component: ComponentType;
}

// The poem's own first heading is its title, so renaming a poem in its file
// renames it everywhere.
const TITLE_PATTERN = /^#\s+(.+?)\s*$/m;

export function _titleOf(source: string): string {
  const title = TITLE_PATTERN.exec(withoutFrontmatter(source))?.[1];
  if (!title) throw new Error('[petal-sections] a section file has no "# " title heading');
  return title;
}

/** A frontmatter tag: `id` as written in the poem's file, `label` as shown. */
export interface PoemTag {
  id: string;
  label: string;
}

// `first` is drawn with a star (see .poem-tag--first in golden-rose.styles.ts).
const TAG_LABELS: Record<string, string> = {
  'pre-ai': 'Pre-AI',
  first: 'First ever poem',
};

// Each poem's frontmatter says whether it is published (shown) or a draft
// (`published: false`: no petal, not in the poem list), and carries its tags.
// Comments in a poem file (`%% … %%`, `<!-- … -->`) never reach the page; the
// strip-poem-comments loader removes them, and a draft's words, before the
// source is read here.
function article(slug: string, Component: ComponentType, source: string): Article {
  const frontmatter = frontmatterOf(source);
  const published = isPublished(source);
  return {
    slug,
    // A draft arrives as bare frontmatter (the loader drops its words).
    title: published ? _titleOf(source) : '',
    tags: parseList(frontmatter, 'tags').map((id) => ({ id, label: TAG_LABELS[id] ?? id })),
    published,
    Component,
  };
}

// Ballad of Programata, in the order the poem list shows them: an editor's
// ranking, favourites first (drafts sit after the ranked poems; they are
// dropped below, so nothing downstream ever sees them). Petals are dealt the poems in this
// order too.
const ARTICLES: readonly Article[] = [
  article('code-as-poetry', CodeAsPoetry, CodeAsPoetrySource),
  article('the-forest', Forest, ForestSource),
  article('coders-are-creative', Creative, CreativeSource),
  article('guitar-hero', GuitarHero, GuitarHeroSource),
  article('cooking-a-dish', Cooking, CookingSource),
  article('the-data-dance', DataDance, DataDanceSource),
  article('the-partner-dance', PartnerDance, PartnerDanceSource),
  article('like-an-eagle', Eagle, EagleSource),
  article('the-system-dance', SystemDance, SystemDanceSource),
  article('programmers-are-pioneers', Pioneers, PioneersSource),
  article('history-in-cities', History, HistorySource),
  article('the-team-dance', TeamDance, TeamDanceSource),
  article('the-flow-state-in-coding', FlowState, FlowStateSource),
  article('code-is-architecture', Architecture, ArchitectureSource),
  // Closes the list, by the author's choice.
  article('forging-code', Forging, ForgingSource),
].filter((a) => a.published);
if (ARTICLES.length === 0) throw new Error('[petal-sections] every poem is a draft; publish at least one');
const PETAL_COUNT = 46;
const PETAL_SECTION_OVERRIDES: readonly PetalSection[] = [
  { petalIndex: 41, id: 'code-is-architecture', ...article('code-is-architecture', Architecture, ArchitectureSource) },
  { petalIndex: 43, id: 'history-in-cities', ...article('history-in-cities', History, HistorySource) },
].filter((a) => a.published);

export const PETAL_SECTIONS: readonly PetalSection[] = [
  ...Array.from({ length: PETAL_COUNT }, (_, petalIndex) => ({
    petalIndex,
    id: `petal-${petalIndex}`,
    ...ARTICLES[petalIndex % ARTICLES.length],
  })).filter(
    ({ petalIndex }) => !PETAL_SECTION_OVERRIDES.some((entry) => entry.petalIndex === petalIndex)
  ),
  ...PETAL_SECTION_OVERRIDES,
].sort((a, b) => a.petalIndex - b.petalIndex);

// Loud at module load: duplicate petalIndex or id is a config bug, not a
// runtime degrade. Out-of-bounds petalIndex (depends on the loaded GLB) is
// checked later with a console.warn so a bad index doesn't crash the scene.
const seenIndices = new Set<number>();
const seenIds = new Set<string>();
for (const entry of PETAL_SECTIONS) {
  if (seenIndices.has(entry.petalIndex)) {
    throw new Error(
      `[petal-sections] duplicate petalIndex ${entry.petalIndex} — each petal slot can host only one section`
    );
  }
  if (seenIds.has(entry.id)) {
    throw new Error(
      `[petal-sections] duplicate id "${entry.id}" — section ids must be unique`
    );
  }
  seenIndices.add(entry.petalIndex);
  seenIds.add(entry.id);
}

// Derived views consumed by golden-rose.ts and poem-panel.tsx. Single source
// of truth above; these are just shapes the consumers want.
export const ACTIVE_PETAL_INDICES: readonly number[] = PETAL_SECTIONS.map(
  (s) => s.petalIndex
);

export const SECTIONS: readonly string[] = PETAL_SECTIONS.map((s) => s.id);

export const POEM_COMPONENTS: Record<string, ComponentType> = Object.fromEntries(
  PETAL_SECTIONS.map((s) => [s.id, s.Component])
);

export const SECTION_TITLES: Record<string, string> = Object.fromEntries(
  PETAL_SECTIONS.map((s) => [s.id, s.title])
);

export const SECTION_TAGS: Record<string, readonly PoemTag[]> = Object.fromEntries(
  PETAL_SECTIONS.map((s) => [s.id, s.tags])
);

// The poems themselves, each once, in ARTICLES order — the poem list's view.
// Many petals carry the same poem; `sectionId` is the first petal that
// carries it, so opening a poem from the list opens a real petal.
export interface Poem {
  title: string;
  slug: string;
  sectionId: string;
}

export const POEMS: readonly Poem[] = ARTICLES.flatMap(({ title, slug, Component }) => {
  const petal = PETAL_SECTIONS.find((s) => s.Component === Component);
  return petal ? [{ title, slug, sectionId: petal.id }] : [];
});

// Which poem a petal's section holds, as an index into POEMS; -1 for none.
export function poemIndexOfSection(sectionId: string | null): number {
  const Component = sectionId ? POEM_COMPONENTS[sectionId] : undefined;
  if (!Component) return -1;
  return POEMS.findIndex((poem) => POEM_COMPONENTS[poem.sectionId] === Component);
}

// Every poem has a link: `#<slug>` on the home page opens it. The slug of
// the poem a petal's section holds, or null for none.
export function poemSlugOfSection(sectionId: string | null): string | null {
  return POEMS[poemIndexOfSection(sectionId)]?.slug ?? null;
}

// The section to open for a URL hash (with or without its `#`), or null when
// the hash names no poem.
export function sectionOfPoemHash(hash: string): string | null {
  const slug = hash.replace(/^#/, '');
  return POEMS.find((poem) => poem.slug === slug)?.sectionId ?? null;
}
