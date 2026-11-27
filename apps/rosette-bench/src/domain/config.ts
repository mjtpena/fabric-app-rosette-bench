import type { EntryClass } from '../model';

export const NORMALISE_MIN_ENTRIES = 5;
export const TRIM_MIN_JUDGES = 5;
export const MIN_ELIGIBLE_JUDGES = 3;
export const TIE_EPSILON = 0.5;
export const OUTLIER_SD = 1.5;

export type PlaceRibbon = 'blue' | 'red' | 'yellow' | 'white';
export const PLACE_RIBBONS: readonly PlaceRibbon[] = ['blue', 'red', 'yellow', 'white'];

export const CLASS_LABELS: Record<EntryClass, string> = {
  hand_knit: 'Hand-knit',
  customised: 'Customised',
  group: 'Group',
  light_up: 'Light-up',
};
