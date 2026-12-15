import { useEffect, useState } from 'react';
import type { SpeechOptions } from '../systems/audio';
import type { Encounter } from '../systems/encounters';
import { ENCOUNTER_LABELS, normalizeAnswer } from '../systems/encounters';
import { ITEM_CATALOG, type ItemId } from '../systems/economy';
import type { DuelState } from '../systems/duel';
import type { GameSave } from '../systems/save';
import { Icon } from './Icon';

export interface EncounterResult {
  correct: boolean;
  consequence: string;
  consequenceEn: string;
}

interface Props {
  encounter: Encounter;
  save: GameSave;
  result?: EncounterResult;
  duel?: DuelState;
  name: string;
  speaker: string;
  submit: (value: string | string[], assisted: boolean) => void;
  continueScene: () => void;
  use: (item: ItemId) => void;
  speak: (phrase: string, options?: SpeechOptions, showIssue?: boolean) => boolean;
  guidance?: boolean;
}

export function ResolveMeters({ duel, name }: { duel: DuelState; name: string }) {
  return <div className="resolve-meters">
    {[{ label: 'Tú', id: 'player', value: duel.player, max: duel.maxPlayer }, { label: name, id: 'opponent', value: duel.opponent, max: duel.maxOpponent }].map(({ label, id, value, max }) =>
      <div className={`resolve-meter ${id}${duel.damage?.target === id ? ' struck' : ''}`} key={id}>
        <div><b>{label}</b><span>{value}/{max}</span></div>
        <div role="progressbar" aria-label={`Ánimo de ${label}`} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><i style={{ width: `${value / max * 100}%` }} /></div>
      </div>
    )}
    {duel.combo > 1 && <p className="combo">Racha ×{duel.combo}</p>}
  </div>;
}

export function EncounterView({ encounter, save, result, duel, name, speaker, submit, continueScene, use, speak, guidance }: Props) {
  const [selection, setSelection] = useState<number[]>([]);
  const [typed, setTyped] = useState('');
  const [entryMode, setEntryMode] = useState(false);
  const [hidden, setHidden] = useState('');
  const [clue, setClue] = useState(false);
  const [toolUsed, setToolUsed] = useState(false);
  const [spokenFallback, setSpokenFallback] = useState(false);
  const [items, setItems] = useState(false);
  const assisted = save.settings.language === 'assisted';
  const intermediate = save.settings.language === 'intermediate';
  const answerVoice: SpeechOptions = { speaker: 'Aprendiz', language: encounter.kind === 'translation' ? 'en' : 'es' };
  const inputWords = selection.map((index) => encounter.words[index]);
  const solutionWords = (encounter.proverb.expression.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []);
  const positionalHint = solutionWords[Math.min(selection.length, solutionWords.length - 1)];
  const canUse: Record<ItemId, boolean> = {
    tea: Boolean(duel && duel.player < duel.maxPlayer && duel.status === 'active'), map: !clue,
    feather: encounter.presentation === 'choices' && !hidden, echo: encounter.kind !== 'listening',
    ink: encounter.presentation === 'input' || (encounter.presentation === 'words' && Boolean(positionalHint)),
  };

  useEffect(() => {
    if (!result) return;
    const button = document.querySelector<HTMLButtonElement>('.encounter-continue');
    button?.focus();
  }, [result]);

  function playSpeech() {
    if (!speak(encounter.proverb.expression, { speaker }, false)) setSpokenFallback(true);
  }

  function applyItem(item: ItemId) {
    if (!canUse[item]) return;
    if (item === 'echo' && !speak(encounter.proverb.expression, { speaker }, false)) setSpokenFallback(true);
    if (item === 'map') setClue(true);
    if (item === 'feather') setHidden(encounter.options.find((entry) => entry.id !== 'correct')?.id ?? '');
    if (item === 'ink') {
      if (encounter.presentation === 'input') setTyped(encounter.answers[0]);
      if (encounter.presentation === 'words') {
        const exact = encounter.words.findIndex((word, index) => !selection.includes(index) && normalizeAnswer(word) === normalizeAnswer(positionalHint ?? ''));
        if (exact >= 0) setSelection([...selection, exact]);
        else setClue(true);
      }
    }
    if (item !== 'tea') setToolUsed(true);
    use(item);
    setItems(false);
  }

  return <div className={`encounter ${result ? 'answered' : ''}`}>
    {duel && <ResolveMeters duel={duel} name={name} />}
    {result ? <div className={`answer-result ${result.correct ? 'right' : 'wrong'}`} aria-live="polite">
      <span className="eyebrow"><Icon name={result.correct ? 'check' : 'info'} size={17} />{result.correct ? '¡Bien dicho!' : 'Otra forma de verlo'}</span>
      <h3>«{encounter.proverb.expression}»</h3>
      <p>{encounter.proverb.explanation}</p>
      {assisted && <p className="translation" lang="en">{encounter.proverb.meaning}</p>}
      <p>{result.consequence}</p>
      {assisted && result.consequenceEn && <p className="translation" lang="en">{result.consequenceEn}</p>}
      {encounter.proverb.uncertainty && <small>{encounter.proverb.uncertainty}</small>}
      <div className="modal-actions">
        <button className="primary encounter-continue" type="button" onClick={continueScene}>Continuar <Icon name="arrow" size={17} /></button>
        <button className="text-button" type="button" onClick={() => speak(`${encounter.proverb.expression}. ${encounter.proverb.explanation} ${result.consequence}`, { speaker })}><Icon name="sound" size={17} /> Escuchar explicación</button>
      </div>
    </div> : <>
      <div className="encounter-title"><span className="eyebrow">{ENCOUNTER_LABELS[encounter.kind].es}</span><h3>{encounter.instruction.es}</h3>
        {assisted && <p className="translation" lang="en">{encounter.instruction.en}</p>}
      </div>
      <div className={`encounter-prompt ${encounter.prompt.es === encounter.proverb.expression ? 'as-proverb' : ''}`}><p>{encounter.prompt.es}</p>
        {assisted && encounter.prompt.es !== encounter.prompt.en && <p className="translation" lang="en">{encounter.prompt.en}</p>}
      </div>
      {encounter.kind === 'listening'
        ? <button className="minor-button" type="button" onClick={playSpeech}><Icon name="sound" size={17} /> Escuchar refrán</button>
        : <button className="text-button prompt-read" type="button" onClick={() => speak(encounter.prompt.es, { speaker })}><Icon name="sound" size={17} /> Escuchar enunciado</button>}
      {spokenFallback && <p className="clue-text">Voz no disponible. Texto de apoyo: «{encounter.proverb.expression}»</p>}
      {encounter.presentation === 'choices' && <div className="answer-options">{encounter.options.filter((option) => option.id !== hidden).map((option, index) =>
        <div className="answer-option" key={option.id}>
          <button className="option-answer" type="button" lang={answerVoice.language} onClick={() => {
            speak(option.es, answerVoice, false);
            submit(option.id, toolUsed);
          }}>{option.es}{assisted && option.es !== option.en && <small lang="en">{option.en}</small>}</button>
          <button className="option-listen" type="button" aria-label={`Escuchar opción ${index + 1}`} title="Escuchar sin responder" onClick={() => speak(option.es, answerVoice)}>
            <Icon name="sound" size={18} />
          </button>
        </div>
      )}</div>}
      {encounter.presentation === 'words' && !entryMode && <div className="word-puzzle">
        <div className="word-answer" aria-label="Tu frase">{selection.length === 0 && <span>Toca las palabras para ordenarlas.</span>}{selection.map((index, order) => <button type="button" key={index} onClick={() => setSelection(selection.filter((_, position) => position !== order))}>{encounter.words[index]}</button>)}</div>
        <div className="word-bank">{encounter.words.map((word, index) => <button key={index} type="button" disabled={selection.includes(index)} onClick={() => {
          speak(word, answerVoice, false);
          setSelection([...selection, index]);
        }}>{word}</button>)}</div>
        <button type="button" className="primary" disabled={selection.length === 0} onClick={() => {
          speak(inputWords.join(' '), answerVoice, false);
          submit(inputWords, toolUsed || spokenFallback);
        }}>Comprobar <Icon name="check" size={17} /></button>
      </div>}
      {(encounter.presentation === 'input' || entryMode) && <form className="completion-form" onSubmit={(event) => {
        event.preventDefault();
        if (!typed.trim()) return;
        speak(typed, answerVoice, false);
        submit(typed, toolUsed || spokenFallback);
      }}>
        <label><span>{entryMode ? 'Refrán completo' : 'Palabra que falta'}</span><input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} lang="es" /></label>
        <button className="primary" type="submit" disabled={!typed.trim()}>Comprobar</button>
      </form>}
      {clue && <p className="clue-text">{encounter.clue.es}{assisted && <small lang="en"> {encounter.clue.en}</small>}</p>}
      <div className="encounter-tools">
        {encounter.presentation === 'words' && <button type="button" className="text-button" onClick={() => setEntryMode(!entryMode)}>{entryMode ? 'Volver a las fichas' : 'Escribir el refrán'}</button>}
        {guidance && !clue && <button type="button" className="text-button" onClick={() => { setClue(true); setToolUsed(true); }}><Icon name="sparkle" size={16} /> Mirada de aprendiz</button>}
        {intermediate && !clue && <button type="button" className="text-button" onClick={() => { setClue(true); setToolUsed(true); }}>Ver un ejemplo</button>}
        <button className="text-button" type="button" aria-expanded={items} onClick={() => setItems(!items)}><Icon name="bag" size={17} /> Usar objeto</button>
        {items && <div className="hint-items">{(Object.keys(ITEM_CATALOG) as ItemId[]).filter((item) => (save.inventory[item] ?? 0) > 0).map((item) => <button type="button" key={item} className="minor-button" disabled={!canUse[item]} onClick={() => applyItem(item)}>{ITEM_CATALOG[item].label.es} ×{save.inventory[item]}</button>)}
        {!Object.values(save.inventory).some((amount) => amount > 0) && <p className="panel-empty">La mochila está vacía.</p>}</div>}
      </div>
    </>}
  </div>;
}
