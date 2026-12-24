/** Server-only: h3-js is ~1 MB, so the phone bundle never imports this file. */
import { gridDisk, latLngToCell } from 'h3-js';

/** H3 cells used by the BR-01 duplicate search (TDD §9): resolution 10, about 66 m centre to edge. */
export const cellR10 = (lat: number, lng: number) => latLngToCell(lat, lng, 10);
/** Resolution 9 for heatmaps and the near-duplicate photo window. */
export const cellR9 = (lat: number, lng: number) => latLngToCell(lat, lng, 9);
/** The task's cell plus its neighbour ring: 7 cells, enough to cover 50 m from any point in the cell. */
export const dupSearchCells = (lat: number, lng: number) => gridDisk(cellR10(lat, lng), 1);
