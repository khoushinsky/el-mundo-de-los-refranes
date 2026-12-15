import { useState } from 'react';
import { byRegion, chapterProgress, hasCompleteCollection, owned, proverbs, remainingSites, totalLearned } from '../game/progress';
import { route, type Region } from '../game/story';
import type { Proverb } from '../systems/content';
import { normalizeAnswer } from '../systems/encounters';
import { SKILLS, skillLevel } from '../systems/learning';
import type { GameSave } from '../systems/save';
import { MAPS, REGION_BY_ID } from '../world/maps';
import { Icon, Pixel } from './Icon';

const tabs = [
  { id: 'quest', label: 'Misión', icon: 'flag' },
  { id: 'journal', label: 'Refranes', icon: 'book' },
  { id: 'map', label: 'Mapa', icon: 'map' },
] as const;
export type JournalTab = typeof tabs[number]['id'];

const labels = { recognition: 'Reconocer', comprehension: 'Comprender', recall: 'Recordar', reconstruction: 'Reconstruir', context: 'Aplicar' };
const sites = new Map(Object.values(MAPS).flatMap((map) => map.targets.map((target) => [target.id, map.interior ? map.name : target.name] as const)));

export function Journal({ save, region, tab, setTab, travel, openBag, openPurse, speak, practice }: {
  save: GameSave;
  region: Region;
  tab: JournalTab;
  setTab: (tab: JournalTab) => void;
  travel: (region: Region) => void;
  openBag: () => void;
  openPurse: () => void;
  speak: (phrase: string) => void;
  practice: (proverb: Proverb) => void;
}) {
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState('');
  const assisted = save.settings.language === 'assisted';
  const known = new Set(owned(save));
  const count = totalLearned(save);
  const full = hasCompleteCollection(save);
  const started = Boolean(save.collection?.starter);
  const targets = remainingSites(save, region);
  const countHere = byRegion.get(region)?.length ?? 0;
  const seen = proverbs.filter((entry) => known.has(entry.id));
  const matches = seen.filter((entry) => normalizeAnswer(entry.expression).includes(normalizeAnswer(filter)));
  const objective = save.finished ? 'Has superado el desafío de Don Acacio.' : full ? 'Busca a Don Acacio en el Castillo del Refranero.'
    : started ? 'Observa conversaciones y comparte el refrán justo.' : 'Habla con Inés y elige tu primer refrán.';
  const lead = save.finished ? 'El archivo está abierto. Puedes volver a retar a Acacio y practicar con los refranes del cuaderno.'
    : full ? 'La última voz ha llegado al castillo y Don Acacio ha salido a la plaza.'
      : 'Los dichos del camino se están perdiendo. Encuentra los 43 y llévalos al Castillo del Refranero.';

  return <aside className="journal" aria-label="Cuaderno de viaje">
    <header className="journal-heading">
      <span className="journal-icon"><Icon name="book" size={23} /></span>
      <div><h2>Cuaderno de viaje</h2><p>Tu camino como Refranero</p></div>
    </header>
    <nav className="journal-tabs" aria-label="Cuaderno">
      {tabs.map((entry) => <button key={entry.id} type="button" className={entry.id === tab ? 'selected' : ''} aria-pressed={entry.id === tab} onClick={() => setTab(entry.id)}>
        <Icon name={entry.icon} size={16} />{entry.label}
      </button>)}
    </nav>
    {tab === 'quest' && <div className="journal-body">
      <div className="chapter-card">
        <div className="eyebrow"><Pixel name="sparkle" />{save.finished ? 'Misión cumplida' : full ? 'Desafío final' : 'Misión principal'}</div>
        <h3>{full ? 'El desafío de Acacio' : 'La bolsa de refranes'}</h3>
        <p>{lead}</p>
        <div className="chapter-divider" />
        <div className="objective"><span className={full ? 'objective-icon done' : 'objective-icon'}><Icon name={full ? 'check' : 'pin'} size={16} /></span><p>{objective}</p></div>
        <div className="chapter-progress"><div role="progressbar" aria-valuenow={count} aria-valuemin={0} aria-valuemax={proverbs.length} aria-label="Colección de refranes"><i style={{ width: `${count / proverbs.length * 100}%` }} /></div><b>{count}/{proverbs.length}</b></div>
      </div>
      <section className="seal-section">
        <div className="section-label"><h3>Refranes por región</h3><b>{chapterProgress(save, region)}/{countHere} aquí</b></div>
        <div className="seals">{route.map((entry) => {
          const local = chapterProgress(save, entry);
          const total = byRegion.get(entry)?.length ?? 0;
          const status = `${REGION_BY_ID[entry].name} ${local} de ${total}`;
          return <span className={local === total ? 'seal earned' : local ? 'seal partial' : 'seal'} key={entry} title={status} aria-label={status}><Pixel name="seal" /></span>;
        })}</div>
      </section>
      {started && targets.length > 0 && <section className="field-notes">
        <h3>Pistas de ${REGION_BY_ID[region].name}</h3>
        <ul>{targets.map((source) => <li key={source.target}>
          <Icon name={source.kind === 'observe' ? 'sound' : 'bag'} size={15} />
          <span>{source.kind === 'observe' ? 'Escuchar' : 'Hablar'} · {sites.get(source.target)}</span>
        </li>)}</ul>
      </section>}
      <div className="journal-bags">
        <button className="bag-link" type="button" onClick={openPurse}><span className="bag-icon"><Icon name="book" size={19} /></span><span><b>Bolsa de refranes</b><small>{count} refranes guardados</small></span><Icon name="chevron" size={16} /></button>
        <button className="bag-link" type="button" onClick={openBag}><span className="bag-icon"><Icon name="bag" size={19} /></span><span><b>Mochila</b><small>Objetos y vestimenta</small></span><Icon name="chevron" size={16} /></button>
      </div>
    </div>}
    {tab === 'journal' && <div className="journal-body journal-list">
      <div className="section-label"><h3>Voces recuperadas</h3><b>{count}/{proverbs.length}</b></div>
      {seen.length === 0 ? <p className="panel-empty">Los refranes que guardes en tu bolsa aparecerán aquí.</p> : <>
        <label className="search-label">Buscar refrán<input placeholder="Escribe una palabra…" value={filter} onChange={(event) => setFilter(event.target.value)} /></label>
        {matches.length === 0 && <p className="panel-empty">Ningún refrán coincide con la búsqueda.</p>}
        {matches.map((entry) => <article key={entry.id} className="proverb-entry">
          <button type="button" onClick={() => setExpanded(expanded === entry.id ? '' : entry.id)} aria-expanded={expanded === entry.id}><span>{entry.expression}</span><Icon name="chevron" size={16} /></button>
          {expanded === entry.id && <div className="entry-details">
            <p>{entry.explanation}</p>{assisted && <><p lang="en">{entry.meaning}</p><p lang="en"><b>Literal</b> {entry.literal}</p>{entry.equivalent && <p lang="en"><b>Equivalent</b> {entry.equivalent}</p>}</>}
            <ul>{entry.examples.map((example) => <li key={example.es}>{example.es}</li>)}</ul>
            {entry.variants.length > 0 && <p><b>Variantes</b> {entry.variants.join(' · ')}</p>}
            <p>{entry.usage} {entry.regionalUsage} {entry.uncertainty}</p>
            <dl className="skill-list">{SKILLS.map((skill) => <div key={skill}><dt>{labels[skill]}</dt><dd>{skillLevel(save.mastery[entry.id]?.[skill])}/3</dd></div>)}</dl>
            <button className="minor-button" type="button" onClick={() => speak(entry.expression)}><Icon name="sound" size={17} /> Escuchar</button>{' '}
            <button className="minor-button" type="button" onClick={() => practice(entry)}>Practicar</button>
            <a className="source-link" href={'https://en.wikipedia.org/w/index.php?title=Spanish_proverbs&oldid=' + entry.source.revision + '#' + entry.source.section} target="_blank" rel="noreferrer">Fuente · Wikipedia</a>
          </div>}
        </article>)}
      </>}
    </div>}
    {tab === 'map' && <div className="journal-body map-menu">
      <div className="section-label"><h3>Rutas del viaje</h3><b>{route.filter((entry) => save.discovered.includes(entry)).length}/{route.length}</b></div>
      <ol>
        {route.map((entry) => {
          const visited = save.discovered.includes(entry);
          return <li key={entry}><button type="button" disabled={!visited || region === entry} onClick={() => travel(entry)}>
            <Icon name={visited ? 'pin' : 'compass'} size={16} /><span>{REGION_BY_ID[entry].name}</span>
            <small>{region === entry ? 'Aquí' : visited ? 'Viajar' : 'Por descubrir'} · {chapterProgress(save, entry)}/{byRegion.get(entry)?.length ?? 0}</small>
          </button></li>;
        })}
      </ol>
    </div>}
  </aside>;
}
