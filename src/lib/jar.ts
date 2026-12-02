export const JAR_BODY_MAX = 400;

export const SLIP_COLORS = [
  "#fde4c8",
  "#f9d0d8",
  "#d9e8c9",
  "#d8d2f2",
  "#cfe6ee",
] as const;

export function slipColor(index: number) {
  return SLIP_COLORS[((index % 5) + 5) % 5];
}