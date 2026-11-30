// The content index: every unit the app can list, and the bodies of the free units it bundles.
// Both come from the generated manifest (`npm run content:manifest`); premium bodies are on the server.
import type { UnitSummary } from './access';
import { bundledFiles, catalog } from './manifest';
import { parseUnit, type Track, type Unit } from './schema';

export type { Access, UnitSummary } from './access';
export type { DialogueLine, Exercise, ExerciseType, Level, Track, Unit, Word } from './schema';
export { dialogueText, exampleItemId, isTemplate, sentenceItemId, levels, tracks, wordAudio } from './schema';
export { unitLabel } from './unit-label';

function load(data: unknown): Unit {
  const result = parseUnit(data);
  if (!result.ok) throw new Error(`Invalid content unit:\n${result.errors.join('\n')}`);
  return result.unit;
}

/** Every unit of a track, free and premium, in teaching order (level, then number), without bodies. */
export function unitsOf(track: Track): UnitSummary[] {
  return catalog.filter((u) => u.track === track);
}

/** What the app knows of any unit, free or premium; undefined for an id that is no unit. */
export function unitSummary(id: string): UnitSummary | undefined {
  return catalog.find((u) => u.id === id);
}

/** The units whose words and exercises are in the app (the free ones), grouped like `unitsOf`. */
export const bundledUnits: readonly Unit[] = bundledFiles.map(load);

/** A bundled unit; undefined for a premium unit, whose body the app does not have. */
export function getUnit(id: string): Unit | undefined {
  return bundledUnits.find((u) => u.id === id);
}
