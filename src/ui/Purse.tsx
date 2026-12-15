import { useState } from 'react';
import { normalizeAnswer } from '../systems/encounters';
import type { Proverb } from '../systems/content';
import { route } from '../game/story';
import { REGION_BY_ID } from '../world/maps';
import { Icon, Pixel } from './Icon';

export function Purse({ entries, assist, speak, select, action = 'Decir refrán' }: {
  entries: readonly Proverb[];
  assist: boolean;
  speak: (phrase: string, preview: boolean) => void;
  select?: (id: string) => void;
  action?: string;
}) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState('');
  const chosen = entries.find((entry) => entry.id === open);
  const query = normalizeAnswer(search);
  const filtered = entries.filter((entry) => !query || normalizeAnswer(entry.expression).includes(query));
  const displaySearch = entries.length > 8;

  return <div className={`purse ${select ? 'purse-pick' : ''}`}>
    {displaySearch && <label className="purse-search"><span>Buscar en la bolsa</span><input value={search} onChange={(event) => { setSearch(event.target.value); if (select) setOpen(''); }} placeholder="Escribe una palabra…" /></label>}
    <div className="purse-scroll" aria-label="Refranes guardados">
      {filtered.length === 0 && <p className="panel-empty">{entries.length ? 'No se encontró ese refrán.' : 'Habla con Inés para elegir tu primer refrán.'}</p>}
      {route.map((region) => {
        const group = filtered.filter((entry) => entry.region === region);
        if (!group.length) return null;
        return <div key={region} className="purse-region">
          {displaySearch && <h3>{REGION_BY_ID[region].name}</h3>}
          {group.map((entry) => <div key={entry.id} className={`purse-row ${open === entry.id ? 'purse-selected' : ''}`}>
            <button className="purse-option" type="button" aria-pressed={open === entry.id} onClick={() => {
              const same = open === entry.id;
              setOpen(same && !select ? '' : entry.id);
              if (!same) speak(entry.expression, false);
            }}><Pixel name="seal" /> <span>{entry.expression}</span></button>
            <button className="purse-listen" type="button" onClick={() => speak(entry.expression, true)} title="Escuchar" aria-label={`Escuchar ${entry.expression}`}><Icon name="sound" size={17} /></button>
            {!select && open === entry.id && <p className="purse-definition">{entry.explanation}{assist && <small lang="en">{entry.meaning}</small>}</p>}
          </div>)}
        </div>;
      })}
    </div>
    {select && <div className="purse-confirm">
      <p>{chosen ? chosen.expression : 'Elige un refrán de tu bolsa.'}</p>
      <button className="primary" type="button" disabled={!chosen} onClick={() => { if (chosen) select(chosen.id); }}>{action} <Icon name="arrow" size={16} /></button>
    </div>}
  </div>;
}
