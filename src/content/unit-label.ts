import { t } from '@/i18n';

import type { Unit } from './schema';

/**
 * How a unit is named wherever its place is shown: "Bài n" for a topic unit, "Luyện phát âm"
 * for a pronunciation drill, whose number sits outside the run of its level (A1 u16 after u10).
 */
export function unitLabel(unit: Pick<Unit, 'number' | 'kind'>): string {
  return unit.kind === 'pronunciation' ? t('unit.pronunciation') : t('unit.number', { number: unit.number });
}
