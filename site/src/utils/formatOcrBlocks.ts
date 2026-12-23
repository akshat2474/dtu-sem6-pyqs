export type OcrBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

function isTableLine(line: string): boolean {
  const t = line.trim();
  return t.startsWith('|') && t.endsWith('|') && t.includes('|');
}

function isSeparatorLine(line: string): boolean {
  const cells = parsePipeCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c));
}

function parsePipeCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split('|')
    .map((c) => c.trim());
}

export function parseOcrBlocks(raw: string): OcrBlock[] {
  const lines = raw.split('\n');
  const blocks: OcrBlock[] = [];
  let paraBuf: string[] = [];

  const flushPara = () => {
    const joined = paraBuf.join('\n').trim();
    if (joined) blocks.push({ type: 'paragraph', text: joined });
    paraBuf = [];
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isTableLine(line) && i + 1 < lines.length && isSeparatorLine(lines[i + 1])) {
      flushPara();
      const headers = parsePipeCells(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableLine(lines[i])) {
        rows.push(parsePipeCells(lines[i]));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (line.trim() === '') {
      flushPara();
    } else {
      paraBuf.push(line);
    }
    i += 1;
  }

  flushPara();
  return blocks;
}
