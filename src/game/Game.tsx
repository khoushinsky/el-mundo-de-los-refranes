import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { CollectionSource } from '../content/collection';
import { gameAudio, recordedSpeech, type SpeechOptions } from '../systems/audio';
import type { Proverb } from '../systems/content';
import { buyItem, buyOutfit, equipOutfit, useItem, type ItemId, type OutfitId } from '../systems/economy';
import { checkAnswer, chooseKind, makeEncounter, type Encounter } from '../systems/encounters';
import { levelFor, recordAttempt } from '../systems/learning';
import { exportSave, importSave, readSave, writeSave, type GameSave } from '../systems/save';
import { Controls } from '../ui/Controls';
import { EncounterView, type EncounterResult } from '../ui/EncounterView';
import { Icon, Pixel } from '../ui/Icon';
import { Journal, type JournalTab } from '../ui/Journal';
import { BagView, Modal, SettingsView } from '../ui/Pause';
import { Purse } from '../ui/Purse';
import { getInteraction, isWalkable, MAPS, REGION_BY_ID, START_POSITION, type Position, type WorldTarget } from '../world/maps';
import { Portrait, WorldCanvas, type WorldHandle } from '../world/WorldCanvas';
import { advanceBoss, answerBoss, bossOutcome, chooseStarter, collect, finalRequired, hasCompleteCollection, owned, proverbs, proverbById, sourcesAt, startBoss, starters, totalLearned, type BossBattle } from './progress';
import { bossInvitation, bossLoss, bossName, bossWin, firstGift, firstLesson, wrongOffering } from './collectionStory';
import { words, type Localized } from './story';

type Talk = { type: 'talk'; name: string; role: string; text: Localized; title?: string; action?: string; next?: () => void };
type Scene =
  | Talk
  | { type: 'starter' }
  | { type: 'source'; source: CollectionSource; line: number; picking: boolean; target: WorldTarget }
  | { type: 'reward'; proverb: Proverb; line?: Localized; name: string; starter?: boolean }
  | { type: 'confused'; name: string }
  | { type: 'shop'; name: string }
  | { type: 'boss'; battle: BossBattle }
  | { type: 'practice'; encounter: Encounter; result?: EncounterResult };
type PausePage = 'settings' | 'bag' | 'purse';

const recordingIssue = 'No se pudo reproducir la grabación. Toca el botón de escuchar para intentarlo de nuevo.';

function restore(save: GameSave): GameSave {
  const collected = new Set(owned(save).filter((id) => proverbById.has(id)));
  const hadStarter = save.collection?.starter;
  const collection = { starter: starters.some(({ id }) => id === hadStarter) ? hadStarter : undefined, proverbs: [...collected] };
  const corrected = { ...save, collection, finished: Boolean(collection.starter && save.finished && collected.size === proverbs.length) };
  const map = MAPS[save.position.map];
  const position = map && isWalkable(map, save.position.x, save.position.y, { finalBossVisible: hasCompleteCollection(corrected) }) ? save.position : START_POSITION;
  return { ...corrected, position, discovered: [...new Set(['alba', ...save.discovered, MAPS[position.map].region])] };
}

function spokenLine(scene: Scene) {
  switch (scene.type) {
    case 'starter': return { text: firstLesson.es, name: 'Inés' };
    case 'talk': return { text: scene.text.es, name: scene.name };
    case 'source': return scene.picking ? undefined : { text: scene.source.lines[scene.line].es, name: scene.source.lines[scene.line].speaker };
    case 'reward': return { text: scene.line?.es ?? scene.proverb.expression, name: scene.line ? scene.name : 'Narrador' };
    case 'confused': return { text: wrongOffering.es, name: scene.name };
    case 'boss': return scene.battle.reply ? undefined : { text: scene.battle.trials[scene.battle.index].prompt.es, name: bossName };
    case 'practice': return scene.result ? undefined : { text: scene.encounter.prompt.es, name: 'Inés' };
    default: return undefined;
  }
}

function SpokenCopy({ text, assist }: { text: Localized; assist: boolean }) {
  return <><p>{text.es}</p>{assist && <p className="translation" lang="en">{text.en}</p>}</>;
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="modal-actions">{children}</div>;
}

export function Game() {
  const [save, setSave] = useState(() => restore(readSave()));
  const [scene, setSceneState] = useState<Scene | undefined>(() => save.started && !save.collection?.starter ? { type: 'starter' } : undefined);
  const [page, setPage] = useState<PausePage>();
  const [tab, setTab] = useState<JournalTab>('quest');
  const [notice, setNotice] = useState('');
  const [speechIssue, setSpeechIssue] = useState('');
  const [saved, setSaved] = useState(true);
  const [arrival, setArrival] = useState(0);
  const [pendingImport, setPendingImport] = useState<GameSave>();
  const current = useRef(save);
  const world = useRef<WorldHandle>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastStepSound = useRef(0);
  const mutedVolumes = useRef({ music: 0.22, sfx: 0.48, speech: 0.85 });
  const map = MAPS[save.position.map];
  const region = map.region;
  const area = REGION_BY_ID[region];
  const assisted = save.settings.language === 'assisted';
  const muted = save.settings.music + save.settings.sfx + save.settings.speech === 0;
  const paused = Boolean(scene || page);
  const finalBossVisible = hasCompleteCollection(save);
  const count = totalLearned(save);
  const collectedIds = new Set(owned(save));
  const myProverbs = proverbs.filter(({ id }) => collectedIds.has(id));
  const lighting = (['day', 'dusk', 'night', 'dusk'] as const)[(Math.floor(save.steps / 92) + (save.quests['rest-clock'] ?? 0)) % 4];
  const theme = scene?.type === 'boss' ? bossOutcome(scene.battle) === 'won' ? 'victory' : 'duel' : scene?.type === 'practice' ? 'encounter' : region;
  const nearby = getInteraction(save.position, { finalBossVisible });
  const welcome = !save.collection?.starter && nearby?.kind === 'mentor';
  const observationSites = save.collection?.starter
    ? map.targets.filter(({ id }) => sourcesAt(save, id).some(({ kind }) => kind === 'observe')).map(({ id }) => id)
    : [];
  const canObserve = nearby && observationSites.includes(nearby.id);

  useEffect(() => gameAudio.configure(save.settings), [save.settings]);
  useEffect(() => gameAudio.theme(theme), [theme]);
  useEffect(() => { if (page) gameAudio.pause(); else gameAudio.resume(); }, [page]);
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || paused) return;
      if (event.key === 'Escape' || event.key.toLowerCase() === 'p') {
        event.preventDefault();
        setPage('settings');
      } else if (event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setPage('purse');
      }
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  }, [paused]);
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    return () => { clearTimeout(timer.current); gameAudio.stopSpeech(); };
  }, []);

  function update(change: (previous: GameSave) => GameSave) {
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    setSave(next);
    setSaved(writeSave(next));
  }

  function inform(message: string) {
    clearTimeout(timer.current);
    setNotice(message);
    timer.current = setTimeout(() => setNotice(''), 4400);
  }

  function speak(phrase: string, options?: SpeechOptions, showIssue = true): boolean {
    const report = (message: string) => {
      if (scene || page) setSpeechIssue(message);
      else inform(message);
    };
    if (gameAudio.speak(phrase, { ...options, onRecordingError: showIssue ? () => report(recordingIssue) : undefined })) {
      if (speechIssue) setSpeechIssue('');
      return true;
    }
    if (showIssue) {
      const language = options?.language === 'en' ? 'inglés' : 'español';
      const message = current.current.settings.speech === 0
        ? 'La voz está silenciada. Puedes activarla en Ajustes.'
        : recordedSpeech(phrase, options) ? recordingIssue : `Voz en ${language} no disponible en este dispositivo.`;
      report(message);
    }
    return false;
  }

  function setScene(next?: Scene, keepReading = false) {
    setSceneState(next);
    if (keepReading) return;
    setSpeechIssue('');
    const line = next && spokenLine(next);
    if (line && current.current.settings.voiceAuto !== false && gameAudio.speak(line.text, {
      speaker: line.name,
      onRecordingError: () => setSpeechIssue(recordingIssue),
    })) return;
    gameAudio.stopSpeech();
  }

  function moveTo(position: Position) {
    const destination = MAPS[position.map];
    if (!destination) return;
    world.current?.release();
    gameAudio.stopSpeech();
    update((previous) => ({
      ...previous,
      position,
      discovered: previous.discovered.includes(destination.region) ? previous.discovered : [...previous.discovered, destination.region],
    }));
    gameAudio.play('transition');
    setArrival((value) => value + 1);
    setTab('quest');
  }

  function step(position: Position) {
    const old = current.current.position;
    const advanced = old.x !== position.x || old.y !== position.y;
    update((previous) => ({ ...previous, position, steps: previous.steps + Number(advanced) }));
    const now = performance.now();
    if (advanced && now - lastStepSound.current >= 188) {
      gameAudio.play('step');
      lastStepSound.current = now;
    }
  }

  function takeStarter(proverb: Proverb) {
    const before = current.current;
    update((previous) => chooseStarter(previous, proverb.id));
    if (before === current.current) return;
    gameAudio.play('victory');
    setScene({ type: 'reward', proverb, line: firstGift, name: 'Inés', starter: true });
  }

  function shareSource(source: CollectionSource, offering?: string) {
    const before = current.current;
    update((previous) => collect(previous, source, offering));
    if (!owned(current.current).includes(source.proverb)) {
      if (offering) {
        gameAudio.play('incorrect');
        setScene({ type: 'confused', name: source.lines.at(-1)!.speaker });
      }
      return;
    }
    if (before === current.current) return;
    gameAudio.play('victory');
    inform(hasCompleteCollection(current.current) ? '¡Bolsa completa! Don Acacio te espera en el castillo.' : 'Nuevo refrán en la bolsa');
    const name = source.lines.at(-1)!.speaker;
    setScene({ type: 'reward', proverb: proverbById.get(source.proverb)!, line: source.resolved, name });
  }

  function showInn(target: WorldTarget) {
    setScene({
      type: 'talk', name: target.name, role: 'Posada', text: words('Siéntate junto al tazón caliente. Ya habrá camino mañana.', 'Take a seat by the warm bowl. The road will still be there tomorrow.'), action: 'Descansar',
      next: () => {
        const key = `inn-${target.region}`;
        const gift = !current.current.quests[key];
        update((previous) => ({
          ...previous,
          inventory: gift ? { ...previous.inventory, tea: (previous.inventory.tea ?? 0) + 1 } : previous.inventory,
          quests: { ...previous.quests, [key]: 1, 'rest-clock': (previous.quests['rest-clock'] ?? 0) + 1 },
        }));
        inform(gift ? 'Has descansado. +1 infusión de ánimo' : 'Has descansado.');
        setScene(undefined);
      },
    });
  }

  function service(target: WorldTarget) {
    if (target.kind === 'shop') return { label: 'Ver tienda', run: () => setScene({ type: 'shop', name: map.name }) };
    if (target.kind === 'inn') return { label: 'Tomar un descanso', run: () => showInn(target) };
    return undefined;
  }

  function interact(target: WorldTarget) {
    world.current?.release();
    if (target.kind !== 'gate' || !target.auto) gameAudio.play('interact');
    if (target.kind === 'gate') {
      if (target.to) moveTo(target.to);
      return;
    }
    if (target.kind === 'mentor') {
      if (!current.current.collection?.starter) setScene({ type: 'starter' });
      else setScene({ type: 'talk', name: 'Inés', role: 'Refranera del Alba', text: firstGift });
      return;
    }
    if (target.kind === 'master' && target.region === 'castillo') {
      const battle = startBoss(current.current);
      if (battle) setScene({ type: 'talk', name: bossName, role: 'Desafío final', text: bossInvitation, action: 'Aceptar el desafío', next: () => setScene({ type: 'boss', battle }) });
      return;
    }
    const available = sourcesAt(current.current, target.id);
    if (available.length && current.current.collection?.starter) {
      setScene({ type: 'source', source: available[0], line: 0, picking: false, target });
      return;
    }
    if (target.kind === 'shop') setScene({ type: 'shop', name: map.name });
    else if (target.kind === 'inn') showInn(target);
    else if (target.kind === 'secret' && current.current.collection?.starter) {
      const key = `keepsake-${target.region}`;
      setScene({ type: 'talk', name: target.name, role: 'Rincón escondido', text: words('Dentro del cofre hay una pluma y unas monedas. Alguien escribió debajo: «Para quien se toma el tiempo de mirar».', 'There’s a quill and a few coins in the chest. Someone wrote underneath: “For the one who takes the time to look.”'),
        action: current.current.quests[key] ? 'Continuar' : 'Guardar hallazgo',
        next: () => {
          if (!current.current.quests[key]) {
            update((previous) => ({
              ...previous, coins: previous.coins + 15, xp: previous.xp + 8,
              quests: { ...previous.quests, [key]: 1 },
              inventory: { ...previous.inventory, feather: (previous.inventory.feather ?? 0) + 1 },
            }));
            inform('Hallazgo guardado · +15 monedas y una pluma');
          }
          setScene(undefined);
        } });
    }
    else if (target.kind === 'sign') setScene({ type: 'talk', name: target.name, role: 'Señal del camino', text: words(
      'Hacia el este siguen los pueblos. En cada plaza puedes escuchar a los vecinos. Al sur, busca los senderos que se pierden entre las hojas.',
      'Keep east to visit the towns. You can listen to the locals in each square. Look south for paths disappearing among the leaves.'), action: 'Mirar el mapa', next: () => { setTab('map'); setScene(undefined); } });
    else if (!current.current.collection?.starter) setScene({ type: 'talk', name: target.name, role: area.name, text: words('Inés tiene algo para ti. La encontrarás en la plaza del Alba.', 'Inés has something for you. You’ll find her in Alba’s square.') });
    else {
      const isLandmark = target.kind === 'puzzle' || target.kind === 'secret';
      const text = isLandmark ? words('Te detienes a escuchar. Desde aquí se oyen las voces de la plaza.', 'You stop to listen. From here you can hear voices from the square.')
        : words('Por aquí ya se te conoce. Si quieres oír otras historias, sigue el camino.', 'People know you around here now. Follow the road if you’re looking for more stories.');
      setScene({ type: 'talk', name: target.name, role: isLandmark ? 'Lugar del camino' : area.name, text });
    }
  }

  function bossAnswer(choice: string) {
    if (scene?.type !== 'boss') return;
    const result = answerBoss(current.current, scene.battle, choice);
    if (result.battle === scene.battle) return;
    update(() => result.save);
    const outcome = bossOutcome(result.battle);
    gameAudio.play(outcome === 'won' ? 'victory' : result.battle.reply?.correct ? 'correct' : 'incorrect');
    setScene({ type: 'boss', battle: result.battle }, true);
  }

  function nextBoss(battle: BossBattle) {
    const outcome = bossOutcome(battle);
    if (outcome === 'active') setScene({ type: 'boss', battle: advanceBoss(battle) });
    else setScene({ type: 'talk', name: bossName, role: outcome === 'won' ? 'Desafío superado' : 'Fin del duelo',
      title: outcome === 'won' ? 'Maestría refranera' : undefined, text: outcome === 'won' ? bossWin : bossLoss });
  }

  function practice(proverb: Proverb) {
    const data = current.current;
    if (!owned(data).includes(proverb.id)) return;
    const sequence = Object.values(data.mastery[proverb.id] ?? {}).reduce((sum, skill) => sum + skill.attempts, 0);
    const kind = chooseKind(proverb, data.mastery[proverb.id], sequence);
    setScene({ type: 'practice', encounter: makeEncounter(proverb, proverbs, data.settings.language === 'immersion' && kind === 'translation' ? 'deduction' : kind) });
  }

  function gradePractice(value: string | string[], usedHelp: boolean) {
    if (scene?.type !== 'practice' || scene.result) return;
    const { encounter } = scene;
    const correct = checkAnswer(encounter, value);
    update((past) => ({ ...past, mastery: recordAttempt(past.mastery, encounter.proverb.id, encounter.skill, correct, Date.now(), usedHelp) }));
    gameAudio.play(correct ? 'correct' : 'incorrect');
    setScene({ ...scene, result: { correct, consequence: '', consequenceEn: '' } }, true);
  }

  function toggleSound() {
    void gameAudio.unlock();
    if (!muted) mutedVolumes.current = { music: save.settings.music, sfx: save.settings.sfx, speech: save.settings.speech };
    update((previous) => ({ ...previous, settings: { ...previous.settings, ...(muted ? mutedVolumes.current : { music: 0, sfx: 0, speech: 0 }) } }));
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportSave(current.current)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'refranero-partida.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    inform('Partida exportada.');
  }

  async function upload(file: File) {
    try {
      if (file.size > 1_000_000) throw new Error('size');
      setPendingImport(restore(importSave(await file.text())));
    } catch {
      inform('No se pudo leer esta partida. Selecciona un archivo exportado del juego.');
    }
  }

  function restoreImport() {
    if (!pendingImport) return;
    update(() => pendingImport);
    setArrival((value) => value + 1);
    setPendingImport(undefined);
    setPage(undefined);
    setScene(pendingImport.started && !pendingImport.collection?.starter ? { type: 'starter' } : undefined);
    setTab('quest');
    inform('Partida restaurada.');
  }

  function openPage(next: PausePage) {
    setSpeechIssue('');
    setPage(next);
  }

  function roleHeader(name: string, role: string, portraitRole: string = 'resident') {
    return <div className="speaker">
      <span className="speaker-portrait"><Portrait name={name} role={portraitRole} /></span>
      <div><span className="eyebrow">{role}</span><h2>{name}</h2></div>
      <button type="button" className="scene-settings" aria-label="Pausar encuentro" onClick={() => openPage('settings')}><Icon name="gear" size={18} /></button>
    </div>;
  }

  function replay(text: string, speaker: string, label: string = 'Escuchar diálogo') {
    return <button className="text-button" type="button" onClick={() => speak(text, { speaker })}><Icon name="sound" size={17} />{label}</button>;
  }

  const purseSpeech = (phrase: string, preview: boolean) => speak(phrase, { speaker: 'Aprendiz' }, preview);

  function renderScene(active: Scene) {
    switch (active.type) {
      case 'starter':
        return <>
          {roleHeader('Inés', 'Tu primer refrán', 'mentor')}
          <div className="dialogue-copy"><SpokenCopy text={firstLesson} assist={assisted} /></div>
          <div className="starter-cards">{starters.map((proverb, index) => <div className={`starter-card starter-tone-${index}`} key={proverb.id}>
            <div className="starter-title"><Icon name={['feather', 'moon', 'compass'][index]} size={23} /><h3>{proverb.expression}</h3></div>
            <p>{proverb.explanation}</p>{assisted && <small lang="en">{proverb.meaning}</small>}
            <div className="starter-actions">
              <button className="minor-button" type="button" aria-label={`Elegir ${proverb.expression}`} onClick={() => takeStarter(proverb)}>Elegir <Icon name="arrow" size={15} /></button>
              <button className="starter-listen" type="button" aria-label={`Escuchar ${proverb.expression}`} onClick={() => speak(proverb.expression, { speaker: 'Narrador' })}><Icon name="sound" size={18} /></button>
            </div>
          </div>)}</div>
          {replay(firstLesson.es, 'Inés')}
        </>;
      case 'source': {
        const line = active.source.lines[active.line];
        const observing = active.source.kind === 'observe';
        const serviceAction = service(active.target);
        return <>
          {roleHeader(line.speaker, observing ? 'Conversación al paso' : active.picking ? 'Tu bolsa de refranes' : 'Alguien necesita un refrán', observing ? 'observe' : 'resident')}
          <div className="dialogue-copy source-dialogue">
            <SpokenCopy text={line} assist={assisted} />
            {active.picking ? <Purse entries={myProverbs} assist={assisted} speak={purseSpeech} select={(id) => shareSource(active.source, id)} />
              : <Actions>
                {active.line + 1 < active.source.lines.length
                  ? <button className="primary" type="button" onClick={() => setScene({ ...active, line: active.line + 1 })}>Seguir escuchando <Icon name="arrow" size={17} /></button>
                  : observing ? <button className="primary" type="button" onClick={() => shareSource(active.source)}><Icon name="bag" size={17} /> Guardar refrán</button>
                    : <button className="primary" type="button" onClick={() => setScene({ ...active, picking: true })}><Icon name="bag" size={17} /> Usar un refrán</button>}
                {replay(line.es, line.speaker)}
                {serviceAction && <button className="text-button" type="button" onClick={serviceAction.run}>{serviceAction.label}</button>}
              </Actions>}
          </div>
        </>;
      }
      case 'reward':
        return <>
          {roleHeader(active.name, active.starter ? 'Ya eres aprendiz' : 'Refrán conseguido')}
          <article className="collected-card">
            <Pixel name="seal" /><h3>{active.proverb.expression}</h3>
            <p>{active.proverb.explanation}</p>{assisted && <p className="translation" lang="en">{active.proverb.meaning}</p>}
            <b>{count}/{proverbs.length} en tu bolsa</b>
          </article>
          <div className="dialogue-copy">
            {active.line && <SpokenCopy text={active.line} assist={assisted} />}
            {finalBossVisible && !save.finished && <p className="boss-summons">La bolsa está completa. Don Acacio te espera en el Castillo del Refranero.</p>}
            <Actions>
              <button className="primary" type="button" onClick={() => setScene(undefined)}>Continuar <Icon name="arrow" size={17} /></button>
              {replay(active.proverb.expression, 'Narrador', 'Escuchar refrán')}
            </Actions>
          </div>
        </>;
      case 'confused':
        return <>
          {roleHeader(active.name, 'Refrán fuera de lugar')}
          <div className="dialogue-copy"><div className="confused-mark" aria-hidden="true">¿?</div><SpokenCopy text={wrongOffering} assist={assisted} />
            <Actions><button className="primary" type="button" onClick={() => setScene(undefined)}>Retirarse <Icon name="arrow" size={17} /></button></Actions>
          </div>
        </>;
      case 'shop':
        return <BagView save={save} shop={active.name} item={(item) => update((previous) => buyItem(previous, item))} outfit={(outfit) => update((previous) => buyOutfit(previous, outfit))} />;
      case 'talk':
        return <>
          {roleHeader(active.name, active.role, active.name === bossName ? 'master' : 'resident')}
          <div className="dialogue-copy">
            {active.title && <h3>{active.title}</h3>}<SpokenCopy text={active.text} assist={assisted} />
            <Actions>
              <button className="primary" type="button" onClick={active.next ?? (() => setScene(undefined))}>{active.action ?? 'Continuar'}<Icon name="arrow" size={17} /></button>
              {replay(active.text.es, active.name)}
            </Actions>
          </div>
        </>;
      case 'boss': {
        const { battle } = active;
        const trial = battle.trials[battle.index];
        const entry = proverbById.get(trial.answer)!;
        return <>
          {roleHeader(bossName, 'Duelo de refranes', 'master')}
          <div className="boss-score"><span>Historia <b>{battle.index + 1}/{battle.trials.length}</b></span><span>Aciertos <b>{battle.score}/{finalRequired}</b></span></div>
          <div className="boss-scenario dialogue-copy"><SpokenCopy text={trial.prompt} assist={assisted} /></div>
          {battle.reply ? <div className={`boss-answer ${battle.reply.correct ? 'right' : 'wrong'}`}>
            <span className="eyebrow"><Icon name={battle.reply.correct ? 'check' : 'info'} size={16} />{battle.reply.correct ? 'Bien dicho' : 'El refrán de Acacio'}</span>
            <h3>{entry.expression}</h3><p>{entry.explanation}</p>
            <Actions><button className="primary" type="button" onClick={() => nextBoss(battle)}>Continuar <Icon name="arrow" size={17} /></button>{replay(entry.expression, 'Narrador', 'Escuchar refrán')}</Actions>
          </div> : <>
            {replay(trial.prompt.es, bossName, 'Escuchar historia')}
            <Purse key={battle.index} entries={myProverbs} assist={false} speak={purseSpeech} select={bossAnswer} />
          </>}
        </>;
      }
      case 'practice':
        return <>
          {roleHeader('Inés', 'Práctica del cuaderno', 'mentor')}
          <EncounterView encounter={active.encounter} save={save} result={active.result} name="Inés" speaker="Inés" submit={gradePractice}
            continueScene={() => setScene(undefined)} use={(item: ItemId) => update((previous) => useItem(previous, item))}
            guidance={count >= 5} speak={speak} />
        </>;
    }
  }

  const dialogLabel = scene?.type === 'starter' ? 'Elige tu primer refrán'
    : scene?.type === 'source' ? scene.source.kind === 'observe' ? 'Observar conversación' : 'Usar un refrán'
      : scene?.type === 'boss' ? 'Duelo final' : scene?.type === 'practice' ? 'Práctica'
        : scene?.type === 'reward' ? 'Refrán conseguido' : scene?.type === 'confused' ? 'Refrán fuera de lugar' : scene?.name ?? '';

  return <div className="site" onPointerDownCapture={() => { void gameAudio.unlock(); }} onKeyDownCapture={() => { void gameAudio.unlock(); }}>
    <header className="masthead shell">
      <div className="branding">
        <img src={`${import.meta.env.BASE_URL}icon-192.png`} width="49" height="49" alt="" />
        <div><h1>El mundo de los refranes</h1><p>Una aventura de sabiduría popular</p></div>
      </div>
      <div className="header-actions">
        <button type="button" className="header-button sound-button" title={muted ? 'Activar sonido' : 'Silenciar sonido'} aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'} aria-pressed={muted} onClick={toggleSound}><Icon name={muted ? 'muted' : 'sound'} size={18} /><span>{muted ? 'En silencio' : 'Sonido'}</span></button>
        <button type="button" className="header-button settings-button" aria-label="Ajustes y pausa" onClick={() => openPage('settings')}><Icon name="gear" size={18} /><span>Ajustes</span></button>
      </div>
    </header>

    <main className="shell layout">
      <section className="console" aria-label="Mundo del juego">
        <div className="console-hud">
          <div className="location"><span><Icon name="pin" size={17} /></span><div><b>{map.name}</b><small>{map.interior ? area.name : 'Exploración'}</small></div></div>
          <div className="stats">
            <button type="button" className="purse-chip" aria-label={`Bolsa de refranes, ${count} de ${proverbs.length}`} onClick={() => openPage('purse')}><Icon name="book" size={15} />{count}/{proverbs.length}</button>
            <span className="coin-chip" aria-label={`${save.coins} monedas, nivel ${levelFor(save.xp)}`}><Pixel name="coin" />{save.coins}</span>
          </div>
        </div>
        <div className="game-screen">
          <div className="game-window" data-map={save.position.map} data-x={save.position.x} data-y={save.position.y}>
            <WorldCanvas ref={world} position={save.position} onPositionChange={step} onInteract={interact} paused={paused} outfit={save.outfit} lighting={lighting} finalBossVisible={finalBossVisible} observationSites={observationSites} />
            {arrival > 0 && <div className="map-enter" key={arrival} aria-hidden="true"><Pixel name="sparkle" /> {map.name}</div>}
            {welcome && !paused && <div className="welcome-caption">
              <div className="caption-portrait"><Portrait name="Inés" role="mentor" /></div>
              <div><strong>Inés</strong><p>Ven a elegir tu primer refrán.</p></div>
              <button type="button" onClick={() => world.current?.interact()}>Hablar <kbd>E</kbd></button>
            </div>}
            {canObserve && !paused && !welcome && <button className="observe-caption" type="button" onClick={() => world.current?.interact()}><Icon name="sound" size={16} /> Observar conversación <kbd>E</kbd></button>}
          </div>
        </div>
        <Controls move={(direction) => world.current?.move(direction)} release={(direction) => world.current?.release(direction)}
          interact={() => world.current?.interact()} bag={() => openPage('purse')} disabled={paused} />
      </section>
      <Journal save={save} region={region} tab={tab} setTab={setTab} travel={(where) => moveTo(REGION_BY_ID[where].arrival)}
        openBag={() => openPage('bag')} openPurse={() => openPage('purse')} speak={speak} practice={practice} />
    </main>
    <footer className="shell footer">
      <span><Icon name={saved ? 'save' : 'info'} size={16} />{saved ? 'Guardado local automático' : 'El navegador no pudo guardar esta partida'}</span>
      <span><a href={`${import.meta.env.BASE_URL}attribution.txt`} target="_blank" rel="noreferrer">Fuentes de los refranes</a><i /> Juego sin conexión</span>
    </footer>
    {notice && <div className="toast" role="status"><Pixel name="sparkle" /> {notice}</div>}
    {scene && <Modal label={dialogLabel} close={() => setScene(undefined)} className={scene.type === 'starter' ? 'starter-modal' : scene.type === 'boss' ? 'boss-modal' : ''}>
      {renderScene(scene)}{speechIssue && <p className="speech-status" role="status">{speechIssue}</p>}
    </Modal>}
    {page && <Modal label={page === 'settings' ? 'Ajustes' : page === 'purse' ? 'Bolsa de refranes' : 'Mochila'} close={() => { setPage(undefined); setSpeechIssue(''); setPendingImport(undefined); }}>
      {page === 'settings' ? pendingImport ? <div className="settings-view"><h2>Restaurar partida</h2><p>La partida importada reemplazará la que está abierta.</p><Actions><button className="primary" type="button" onClick={restoreImport}>Restaurar</button><button className="minor-button" type="button" onClick={() => setPendingImport(undefined)}>Cancelar</button></Actions></div>
        : <SettingsView settings={save.settings} change={(settings) => update((previous) => ({ ...previous, settings }))} download={download} upload={(file) => { void upload(file); }} />
        : page === 'purse' ? <div className="bag-view">
          <span className="eyebrow"><Icon name="book" size={17} /> Colección</span><h2>Bolsa de refranes</h2>
          <Purse entries={myProverbs} assist={assisted} speak={purseSpeech} />
          {speechIssue && <p className="speech-status" role="status">{speechIssue}</p>}
        </div>
        : <BagView save={save} item={() => {}} outfit={(outfit: OutfitId) => update((previous) => equipOutfit(previous, outfit))} />}
    </Modal>}
  </div>;
}
