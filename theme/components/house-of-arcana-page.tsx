import type { ReactNode } from 'react';
import { arcanaDemo } from '../arcana-demo';
// The author writes the backstory, Quant notes, Engineering lead and Performance notes in Markdown; MDX compiles each.
import Backstory from '../content/house-of-arcana-backstory.md';
import EngineeringNotes from '../content/house-of-arcana-engineering.md';
import PerformanceNotes from '../content/house-of-arcana-performance.md';
import QuantNotes from '../content/house-of-arcana-quant.md';
import { ArcanaLayers } from './arcana-layers';
import { ArcanaPerformance } from './arcana-performance';
import { ArcanaQuantLoop } from './arcana-quant-loop';
import { ArcanaReturnsCard } from './arcana-returns-card';
import { PortfolioPage } from './portfolio-pages';
import { useTabList } from './use-tab-list';
import './arcana-spiral';
import './house-of-arcana-page.css';

type SectionId = 'quant' | 'engineering' | 'backstory';
type EngineeringTabId = 'software-factory' | 'performance';

const ENGINEERING_TABS: readonly { id: EngineeringTabId; label: string; body: () => ReactNode }[] = [
  {
    id: 'software-factory',
    label: 'Software Factory',
    body: () => <ArcanaLayers lead={<EngineeringNotes />} />,
  },
  {
    id: 'performance',
    label: 'Performance',
    body: () => <ArcanaPerformance notes={<PerformanceNotes />} />,
  },
];

const ENGINEERING_TAB_IDS = ENGINEERING_TABS.map((t) => t.id);

function ArcanaEngineering() {
  const { selected, onKeyDown, tabProps } = useTabList<EngineeringTabId>({
    ids: ENGINEERING_TAB_IDS,
    initial: 'software-factory',
    hashOf: (id) => `engineering-${id}`,
    fromHash: (hash) => {
      if (hash === 'engineering-performance') return 'performance';
      if (hash === 'engineering-software-factory' || hash.startsWith('engineering-')) return 'software-factory';
      return undefined;
    },
  });

  return (
    <div className="arcana-engineering">
      <div className="arcana-engineering__tabs" role="tablist" aria-label="Engineering" onKeyDown={onKeyDown}>
        {ENGINEERING_TABS.map((t) => (
          <button key={t.id} type="button" id={`arcana-engineering-tab-${t.id}`}
            aria-controls={`arcana-engineering-panel-${t.id}`} {...tabProps(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {ENGINEERING_TABS.map((t) => (
        <div key={t.id} id={`arcana-engineering-panel-${t.id}`} className="arcana-engineering__panel"
          role="tabpanel" aria-labelledby={`arcana-engineering-tab-${t.id}`} hidden={selected !== t.id} tabIndex={0}>
          {t.body()}
        </div>
      ))}
    </div>
  );
}

const SECTIONS: readonly { id: SectionId; label: string; body: () => ReactNode }[] = [
  {
    id: 'quant',
    label: 'Quant',
    body: () => (
      <>
        <ArcanaQuantLoop />
        <div className="arcana-quant-notes arcana-prose"><QuantNotes /></div>
      </>
    ),
  },
  {
    id: 'engineering',
    label: 'Engineering',
    body: () => <ArcanaEngineering />,
  },
  {
    id: 'backstory',
    label: 'Backstory',
    body: () => (
      <div className="arcana-note-panel">
        <span className="arcana-kicker arcana-note-panel__status">In preparation</span>
        <div className="arcana-prose"><Backstory /></div>
      </div>
    ),
  },
];

const DEFAULT_SECTION: SectionId = 'quant';
const SECTION_IDS = SECTIONS.map((s) => s.id);

export function HouseOfArcanaPage() {
  // A link may arrive on a section (#backstory) or on a part of one (#engineering-proof).
  const { selected, onKeyDown, tabProps } = useTabList<SectionId>({
    ids: SECTION_IDS,
    initial: DEFAULT_SECTION,
    hashOf: (id) => id,
    fromHash: (hash) => SECTION_IDS.find((id) => hash === id || hash.startsWith(`${id}-`)),
  });

  return (
    <PortfolioPage>
      <div className="arcana-page">
        <arcana-spiral className="arcana-page__spiral" aria-hidden="true" />
        <header className="arcana-page__hero">
          <p className="arcana-page__eyebrow">Project</p>
          <h1 className="arcana-page__title">
            <span className="arcana-page__title-lead">The House of</span>{' '}
            <span className="arcana-page__title-mark">Arcana</span>
          </h1>
          <p className="arcana-page__tagline">
            Automated trading platform on <span className="arcana-page__venue">Kalshi</span>
          </p>
          <p className="arcana-page__introduction">{arcanaDemo.introduction}</p>
        </header>
        <ArcanaReturnsCard />


<div>
  <p>
This is NOT a product I am selling. I don't have to! I can scale this to millions of revenue without any funding as I can run this allllll locally on my hardare. If VC acquires me, then we will turn this into a real product.
  </p>

</div>
        <div className="arcana-page__tabs" role="tablist" aria-label="The House of Arcana" onKeyDown={onKeyDown}>
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" id={`arcana-tab-${s.id}`} aria-controls={`arcana-panel-${s.id}`}
              {...tabProps(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        {SECTIONS.map((s) => (
          <section key={s.id} id={`arcana-panel-${s.id}`} className="arcana-page__section" role="tabpanel"
            aria-labelledby={`arcana-tab-${s.id}`} hidden={selected !== s.id} tabIndex={0}>
            {s.body()}
          </section>
        ))}
      </div>
    </PortfolioPage>
  );
}
