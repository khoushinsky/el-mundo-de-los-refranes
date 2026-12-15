import { readFileSync } from 'node:fs';
import { collection, finalTrials, starterIds } from '../src/content/collection.ts';
import { isPerson, MAPS, REGIONS } from '../src/world/maps.ts';
import { route } from '../src/game/story.ts';

const load = (file) => JSON.parse(readFileSync(new URL('../src/content/' + file, import.meta.url), 'utf8'));
const proverbs = load('proverbs.json');
const manifest = load('wikipedia-source.json');
const regions = new Map(REGIONS.map((region) => [region.id, 0]));
const playableRegions = new Set(route);
const errors = [];
const keys = new Set();
const expressions = new Set();
const sourceOrdinals = new Set();
const sourceByOrdinal = new Map(manifest.entries.map((entry) => [entry.ordinal, entry]));
const normalize = (text) => text.toLocaleLowerCase('es').normalize('NFD')
  .replace(/n\u0303/g, 'ñ').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const validText = (value) => typeof value === 'string' && Boolean(value.trim());
const isLocalized = (value) => validText(value?.es) && validText(value?.en);
const validUrl = (value) => typeof value === 'string' && URL.canParse(value) && new URL(value).protocol === 'https:';

function checkList(entry, field, minimum, validate) {
  const list = entry[field];
  if (!Array.isArray(list) || list.length < minimum || !list.every(validate)) {
    errors.push(`${entry.id} has incomplete or malformed ${field}`);
    return;
  }
  const values = list.map((item) => typeof item === 'string' ? item : item.es);
  if (new Set(values).size < values.length) errors.push(`${entry.id} repeats a value in ${field}`);
}

function validateSource(entry) {
  const { source } = entry;
  const original = sourceByOrdinal.get(source?.ordinal);
  if (!original || original.expression !== entry.expression || original.section !== source.section) {
    errors.push(`${entry.id} has no exact matching source entry`);
    return;
  }
  if (sourceOrdinals.has(source.ordinal)) errors.push(`Source entry ${source.ordinal} is assigned more than once`);
  sourceOrdinals.add(source.ordinal);
  if (source.revision !== manifest.revision || source.article !== manifest.article || source.license !== manifest.license) {
    errors.push(`${entry.id} has incorrect attribution`);
  }
  checkList({ id: entry.id, references: source.references }, 'references', 0, validUrl);
  if (Array.isArray(entry.variants) && !original.variants.every((variant) => entry.variants.includes(variant))) {
    errors.push(`${entry.id} omits a source variant`);
  }
}

for (const entry of proverbs) {
  for (const field of ['id', 'expression', 'literal', 'meaning', 'explanation', 'region', 'usage']) {
    if (!validText(entry[field])) errors.push(`${entry.id ?? 'Missing ID'} has no ${field}`);
  }
  for (const field of ['equivalent', 'regionalUsage', 'uncertainty']) {
    if (entry[field] !== null && !validText(entry[field])) errors.push(`${entry.id} has invalid ${field}`);
  }
  if (validText(entry.id) && !/^[a-z][a-z-]*$/.test(entry.id)) errors.push(`Invalid ID ${entry.id}`);
  if (keys.has(entry.id)) errors.push(`Duplicate ID ${entry.id}`);
  keys.add(entry.id);
  if (validText(entry.expression)) {
    const normalized = normalize(entry.expression);
    if (expressions.has(normalized)) errors.push(`Duplicate expression ${entry.expression}`);
    expressions.add(normalized);
  }
  if (![1, 2, 3].includes(entry.difficulty)) errors.push(`${entry.id} has invalid difficulty`);
  checkList(entry, 'categories', 1, validText);
  checkList(entry, 'variants', 0, validText);
  checkList(entry, 'examples', 2, isLocalized);
  checkList(entry, 'scenarios', 2, isLocalized);
  checkList(entry, 'distractors', 3, isLocalized);
  if (validText(entry.explanation) && validText(entry.meaning) && Array.isArray(entry.distractors) &&
      entry.distractors.every(isLocalized) && entry.distractors.some(({ es, en }) =>
        normalize(es) === normalize(entry.explanation) || normalize(en) === normalize(entry.meaning))) {
    errors.push(`${entry.id} marks its own meaning as incorrect`);
  }
  if (!regions.has(entry.region) || !playableRegions.has(entry.region)) {
    errors.push(`Unassigned proverb ${entry.id}. No playable route for ${entry.region}`);
  } else {
    regions.set(entry.region, regions.get(entry.region) + 1);
  }
  validateSource(entry);
}

for (const original of manifest.entries) {
  if (!sourceOrdinals.has(original.ordinal)) errors.push(`Missing Wikipedia expression ${original.expression}`);
}

const sceneIds = new Set();
const rewards = new Set();
const byId = new Map(proverbs.map((proverb) => [proverb.id, proverb]));
const targets = new Map(Object.values(MAPS).flatMap((map) => map.targets).map((target) => [target.id, target]));
const dependencies = (scene) => [scene.requires, scene.prerequisite].filter(Boolean);
const containsProverb = (text, proverb) => validText(text) && validText(proverb?.expression) &&
  (' ' + normalize(text) + ' ').includes(' ' + normalize(proverb.expression) + ' ');

for (const scene of collection) {
  const proverb = byId.get(scene.proverb);
  const target = targets.get(scene.target);
  if (!validText(scene.id) || sceneIds.has(scene.id)) errors.push(`Missing or duplicate scene ID ${scene.id}`);
  sceneIds.add(scene.id);
  if (rewards.has(scene.proverb)) errors.push(`Duplicate collection source for ${scene.proverb}`);
  rewards.add(scene.proverb);
  if (proverb?.region !== scene.region) errors.push(`${scene.id} awards an unknown or out-of-region proverb`);
  if (!target || target.region !== scene.region || !isPerson(target) || target.finalOnly) {
    errors.push(`Inaccessible scene ${scene.id}. Missing ordinary local character ${scene.target}`);
  }
  checkList(scene, 'lines', scene.kind === 'observe' ? 2 : 1, (line) => isLocalized(line) && validText(line.speaker));
  if (scene.kind === 'observe' && (!scene.lines.some((line) => containsProverb(line.es, proverb)) ||
      new Set(scene.lines.map((line) => line.speaker)).size < 2)) {
    errors.push(`${scene.id} needs two speakers and a spoken copy of its proverb`);
  }
  if (scene.kind === 'exchange' && (!isLocalized(scene.resolved) || !containsProverb(scene.resolved.es, proverb) ||
      !byId.has(scene.requires) || scene.lines.some((line) => containsProverb(line.es, byId.get(scene.requires))))) {
    errors.push(`${scene.id} needs a valid offering, an unspoiled prompt, and a spoken reward`);
  }
  if (dependencies(scene).some((id) => byId.get(id)?.region !== scene.region || id === scene.proverb)) {
    errors.push(`${scene.id} has an invalid collection dependency`);
  }
}

for (const id of keys) {
  if (!rewards.has(id)) errors.push(`Inaccessible proverb ${id}. Missing a collection scene`);
}

for (const starter of starterIds) {
  const reached = new Set([starter]);
  if (!collection.some((scene) => scene.proverb === starter && scene.kind === 'observe')) {
    errors.push(`Starter ${starter} has no alternate observation`);
  }
  let lastCount = 0;
  while (lastCount !== reached.size) {
    lastCount = reached.size;
    for (const scene of collection) {
      if (dependencies(scene).every((id) => reached.has(id))) reached.add(scene.proverb);
    }
  }
  const unavailable = [...keys].filter((id) => !reached.has(id));
  if (unavailable.length) errors.push(`Starter ${starter} cannot reach ${unavailable.join(', ')}`);
}

for (const [index, region] of route.entries()) {
  const previous = route[index - 1];
  const localTrials = finalTrials.filter((trial) => trial.region === region);
  if (!collection.some((scene) => scene.region === region && scene.kind === 'observe')) {
    errors.push(`Missing an observation in ${region}`);
  }
  if (previous && !MAPS[previous]?.targets.some((target) => target.to?.map === region && !target.requires)) {
    errors.push(`Inaccessible region ${region}. Missing open route from ${previous}`);
  }
  if (localTrials.length !== 1 || localTrials.some((trial) => byId.get(trial.answer)?.region !== region || !isLocalized(trial.prompt))) {
    errors.push(`Invalid Don Acacio challenge keyed to ${region}`);
  }
}
if (finalTrials.length !== route.length) errors.push('Don Acacio needs exactly one challenge per region');
for (const key of ['es', 'en']) {
  const prompts = finalTrials.map((trial) => trial.prompt?.[key]);
  if (prompts.every(validText) && new Set(prompts.map(normalize)).size !== prompts.length) {
    errors.push(`Don Acacio repeats a challenge in ${key}`);
  }
}
const boss = targets.get('castillo-master');
if (!boss?.finalOnly || boss.name !== 'Don Acacio') errors.push('Missing the final Don Acacio encounter');

if (errors.length) {
  console.error(errors.map((error) => '• ' + error).join('\n'));
  process.exitCode = 1;
} else {
  const variants = manifest.entries.reduce((count, entry) => count + entry.variants.length, 0);
  console.log(`Verified ${proverbs.length} canonical expressions, ${variants} listed variants and ${regions.size} encounter regions.`);
  console.log(`Verified ${collection.length} collection scenes from all ${starterIds.length} starters and ${finalTrials.length} final challenges.`);
  console.log([...regions].map(([name, count]) => `${name} ${count}`).join(' · '));
}
