import { TWO_AND_TWELVE } from "./types.ts";

const PIPS: Record<number, number> = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1,
  [TWO_AND_TWELVE]: 2,
};

export function pipValue(num: number | null): number {
  return num === null ? 0 : (PIPS[num] ?? 0);
}

export function isRed(num: number | null): boolean {
  return num === 6 || num === 8;
}

export const numberLabel = (num: number) => (num === TWO_AND_TWELVE ? "2/12" : String(num));
