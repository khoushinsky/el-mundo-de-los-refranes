import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { voiceCharacter, voiceLineKey } from '../src/systems/voices.ts';

const tracks = new Map();
const collectionSpeakers = new Set();
const STORY_ROLES = {
  firstLesson: 'Inés', firstGift: 'Inés',
  bossInvitation: 'Don Acacio', bossWin: 'Don Acacio', bossLoss: 'Don Acacio',
};

function add(text, speaker = 'lectura', language = 'es') {
  if (!text?.trim()) return;
  const character = voiceCharacter(speaker);
  const id = voiceLineKey(text, language, character);
  if (!tracks.has(id)) tracks.set(id, { id, text, character, language });
}

function addDialogue(line, fallback = 'Narrador') {
  if (!line?.es) return;
  const speaker = line.speaker ?? fallback;
  collectionSpeakers.add(speaker);
  add(line.es, speaker);
}

const collectionPath = 'src/content/collection.ts';
if (!process.argv.includes('--skip-collection') && existsSync(collectionPath)) {
  const { collection, finalTrials = [] } = await import(pathToFileURL(collectionPath));
  for (const scene of collection) {
    for (const line of scene.lines) addDialogue(line);
    if (scene.resolved) addDialogue(scene.resolved, scene.lines[0].speaker);
  }
  for (const entry of finalTrials) addDialogue(entry.prompt, 'Don Acacio');
}

for (const file of ['src/game/collectionStory.ts', 'src/game/Game.tsx']) {
  if (!existsSync(file)) continue;
  const source = ts.createSourceFile(file, await readFile(file, 'utf8'), ts.ScriptTarget.Latest, true);
  function collect(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const [one, two, three] = node.arguments;
      if (node.expression.text === 'say' && one && two && ts.isStringLiteralLike(one) && ts.isStringLiteralLike(two)) {
        add(two.text, one.text);
      } else if (node.expression.text === 'words' && one && two && ts.isStringLiteralLike(one) && ts.isStringLiteralLike(two)) {
        let parent = node.parent;
        let speaker;
        while (parent && !ts.isSourceFile(parent) && !speaker) {
          if (ts.isObjectLiteralExpression(parent)) {
            const attribute = ['speaker', 'name'].flatMap((name) => parent.properties.filter((property) => ts.isPropertyAssignment(property) && property.name.getText(source) === name))[0];
            if (attribute && ts.isStringLiteralLike(attribute.initializer)) speaker = attribute.initializer.text;
          }
          if (file.endsWith('collectionStory.ts') && ts.isVariableDeclaration(parent)) {
            const variable = parent.name.getText(source);
            speaker = STORY_ROLES[variable];
            if (variable === 'wrongOffering') for (const name of collectionSpeakers) add(one.text, name);
          }
          parent = parent.parent;
        }
        if (speaker) add(one.text, speaker);
        else add(one.text);
      } else if (one && two && three && ts.isStringLiteralLike(one) && ts.isStringLiteralLike(two)
        && ts.isStringLiteralLike(three) && node.expression.text === 'speechLine') {
        add(two.text, one.text);
      }
    } else if (ts.isObjectLiteralExpression(node)) {
      const literals = Object.fromEntries(node.properties.filter(ts.isPropertyAssignment)
        .filter((property) => ts.isStringLiteralLike(property.initializer))
        .map((property) => [property.name.getText(source), property.initializer.text]));
      if (literals.speaker && literals.es) add(literals.es, literals.speaker);
    }
    ts.forEachChild(node, collect);
  }
  collect(source);
}

const corpus = JSON.parse(await readFile('src/content/proverbs.json', 'utf8'));
for (const proverb of corpus) {
  add(proverb.expression);
  add(proverb.expression, 'Aprendiz');
  add(proverb.equivalent ?? proverb.literal, 'lectura', 'en');
  add(proverb.explanation);
  add(proverb.expression + '. ' + proverb.explanation);
}
for (const proverb of corpus) {
  for (const line of [...proverb.scenarios, ...proverb.examples, ...proverb.distractors]) add(line.es);
  for (const variant of proverb.variants) add(variant);
  for (const word of proverb.expression.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) ?? []) add(word);
}

process.stdout.write(JSON.stringify([...tracks.values()]));
