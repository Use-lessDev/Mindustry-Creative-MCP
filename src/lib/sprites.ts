export type GridTransform = "mirror-x" | "mirror-y" | "rotate-90";

export interface SpriteSheetLayout {
  frameCount: number;
  columns: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  spacing: number;
  margin: number;
  sheetWidth: number;
  sheetHeight: number;
}

export function validateSpriteGrid(width: number, height: number, cellSize: number) {
  const errors: string[] = [];
  if (!Number.isInteger(width) || width < 1) errors.push("width must be a positive integer");
  if (!Number.isInteger(height) || height < 1) errors.push("height must be a positive integer");
  if (!Number.isInteger(cellSize) || cellSize < 1) errors.push("cellSize must be a positive integer");
  if (errors.length === 0 && width % cellSize !== 0) {
    errors.push("width must be divisible by cellSize");
  }
  if (errors.length === 0 && height % cellSize !== 0) {
    errors.push("height must be divisible by cellSize");
  }

  return {
    valid: errors.length === 0,
    width,
    height,
    cellSize,
    columns: errors.length === 0 ? width / cellSize : null,
    rows: errors.length === 0 ? height / cellSize : null,
    errors
  };
}

export function createSpriteSheetLayout(input: {
  frameCount: number;
  columns: number;
  cellWidth: number;
  cellHeight: number;
  spacing?: number;
  margin?: number;
}): SpriteSheetLayout {
  const { frameCount, columns, cellWidth, cellHeight } = input;
  const spacing = input.spacing ?? 0;
  const margin = input.margin ?? 0;
  for (const [name, value] of Object.entries({ frameCount, columns, cellWidth, cellHeight })) {
    if (!Number.isInteger(value) || value < 1) throw new Error(`${name} must be a positive integer`);
  }
  for (const [name, value] of Object.entries({ spacing, margin })) {
    if (!Number.isInteger(value) || value < 0) throw new Error(`${name} must be a non-negative integer`);
  }

  const rows = Math.ceil(frameCount / columns);
  return {
    frameCount, columns, rows, cellWidth, cellHeight, spacing, margin,
    sheetWidth: margin * 2 + columns * cellWidth + Math.max(0, columns - 1) * spacing,
    sheetHeight: margin * 2 + rows * cellHeight + Math.max(0, rows - 1) * spacing
  };
}

export function transformPixelGrid(grid: string[], operation: GridTransform): string[] {
  if (grid.length === 0) throw new Error("grid cannot be empty");
  const width = grid[0]?.length ?? 0;
  if (width === 0 || grid.some(row => row.length !== width)) {
    throw new Error("grid must be rectangular and contain at least one pixel per row");
  }

  if (operation === "mirror-x") return grid.map(row => [...row].reverse().join(""));
  if (operation === "mirror-y") return [...grid].reverse();

  const rows = grid.length;
  const result: string[] = [];
  for (let x = 0; x < width; x++) {
    let row = "";
    for (let y = rows - 1; y >= 0; y--) row += grid[y][x];
    result.push(row);
  }
  return result;
}
