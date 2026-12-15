import { useEffect, useRef, useState, type ReactNode } from 'react';
import { bossInvitation, bossName, firstLesson } from '../game/collectionStory';
import { gameAudio } from '../systems/audio';
import { ITEM_CATALOG, OUTFIT_CATALOG, type ItemId, type OutfitId } from '../systems/economy';
import { levelFor } from '../systems/learning';
import type { GameSave, Settings } from '../systems/save';
import { Icon, Pixel } from './Icon';

export function Modal({ label, close, children, className = '' }: { label: string; close: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className={`overlay ${className}`} aria-label={label} onCancel={(event) => { event.preventDefault(); close(); }}>
    <div className="modal-content"><button type="button" className="modal-close" aria-label="Cerrar" onClick={close}><Icon name="close" size={20} /></button>{children}</div>
  </dialog>;
}

export function SettingsView({ settings, change, download, upload }: {
  settings: Settings; change: (settings: Settings) => void; download: () => void; upload: (file: File) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [voiceNotice, setVoiceNotice] = useState('');
  useEffect(() => () => gameAudio.stopSpeech(), []);

  function previewVoice(speaker: string, phrase: string) {
    setVoiceNotice('');
    const onRecordingError = () => setVoiceNotice('No se pudo reproducir la grabación. Vuelve a tocar el botón.');
    const queued = gameAudio.speak(phrase, { speaker, onRecordingError });
    if (!queued) {
      if (settings.speech === 0) setVoiceNotice('Sube el volumen de Voces para oír la prueba.');
      else onRecordingError();
    }
  }

  return <div className="settings-view">
    <span className="eyebrow"><Icon name="gear" size={17} /> En pausa</span>
    <h2>Ajustes</h2>
    <label className="setting-row"><span><b>Idioma</b><small>Los refranes siempre están en español.</small></span>
      <select value={settings.language} onChange={(event) => change({ ...settings, language: event.target.value as Settings['language'] })}>
        <option value="assisted">Español con apoyo en inglés</option>
        <option value="intermediate">Español intermedio</option>
        <option value="immersion">Inmersión en español</option>
      </select>
    </label>
    {([{ id: 'music', label: 'Música' }, { id: 'sfx', label: 'Efectos' }, { id: 'speech', label: 'Voces' }] as const).map(({ id, label }) =>
      <label className="setting-row" key={id}><b>{label}</b><input type="range" min="0" max="1" step="0.01" value={settings[id]} onChange={(event) => change({ ...settings, [id]: Number(event.target.value) })} /><output>{Math.round(settings[id] * 100)}%</output></label>
    )}
    <label className="setting-row"><span><b>Reproducir diálogos al abrirlos</b><small>Puedes escuchar los diálogos a mano en cualquier momento.</small></span>
      <input type="checkbox" checked={settings.voiceAuto !== false} onChange={(event) => change({ ...settings, voiceAuto: event.target.checked })} />
    </label>
    <div className="modal-actions" aria-label="Pruebas de voz">
      <button type="button" className="minor-button" onClick={() => previewVoice('Inés', firstLesson.es)}><Icon name="sound" size={17} /> Voz de Inés</button>
      <button type="button" className="minor-button" onClick={() => previewVoice(bossName, bossInvitation.es)}><Icon name="sound" size={17} /> Voz de don Acacio</button>
    </div>
    {voiceNotice && <p role="status">{voiceNotice}</p>}
    <section className="save-settings">
      <h3>Partida</h3>
      <p>La partida se guarda automáticamente en este navegador.</p>
      <div className="modal-actions"><button type="button" className="minor-button" onClick={download}><Icon name="save" size={17} /> Exportar partida</button>
        <button type="button" className="minor-button" onClick={() => file.current?.click()}>Importar partida</button></div>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(event) => { const chosen = event.currentTarget.files?.[0]; if (chosen) upload(chosen); event.currentTarget.value = ''; }} />
    </section>
  </div>;
}

export function BagView({ save, shop, item, outfit }: {
  save: GameSave; shop?: string; item: (item: ItemId) => void; outfit: (outfit: OutfitId) => void;
}) {
  const displayedItems = (Object.keys(ITEM_CATALOG) as ItemId[]).filter((entry) => shop || (save.inventory[entry] ?? 0) > 0);
  return <div className="bag-view">
    <span className="eyebrow"><Icon name="bag" size={17} /> {shop ? 'Tienda' : 'Inventario'}</span>
    <h2>{shop || 'Mochila'}</h2>
    <p className="coin-label"><Pixel name="coin" /> {save.coins} monedas</p>
    <h3>Objetos</h3>
    {!displayedItems.length && <p className="panel-empty">La mochila está vacía.</p>}
    {displayedItems.map((entry) => {
      const ware = ITEM_CATALOG[entry];
      const locked = levelFor(save.xp) < ware.level;
      return <div className="inventory-row" key={entry}><span><b>{ware.label.es}</b><small>{ware.description.es}</small></span>{shop
        ? <button className="minor-button" disabled={locked || save.coins < ware.price} type="button" onClick={() => item(entry)}>{locked ? `Nivel ${ware.level}` : `${ware.price} monedas`}</button>
        : <b>×{save.inventory[entry]}</b>}</div>;
    })}
    {!shop && (save.collection?.proverbs.length ?? 0) >= 5 && <div className="bag-ability"><h3>Habilidades</h3><p><b>Mirada de aprendiz</b><small>Consulta una pista de contexto durante la práctica del cuaderno.</small></p></div>}
    <h3>Vestimenta</h3>
    {(Object.keys(OUTFIT_CATALOG) as OutfitId[]).filter((entry) => shop || save.wardrobe.includes(entry)).map((entry) => {
      const ware = OUTFIT_CATALOG[entry];
      const owned = save.wardrobe.includes(entry);
      const locked = !owned && levelFor(save.xp) < ware.level;
      return <div className="inventory-row" key={entry}><span><b>{ware.label.es}</b><small>{ware.description.es}</small></span>
        <button className="minor-button" disabled={save.outfit === entry || locked || (!owned && save.coins < ware.price)} type="button" onClick={() => outfit(entry)}>
          {save.outfit === entry ? 'Puesta' : owned ? 'Vestir' : locked ? `Nivel ${ware.level}` : `${ware.price} monedas`}
        </button></div>;
    })}
  </div>;
}
