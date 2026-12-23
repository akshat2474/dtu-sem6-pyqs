import { useMemo } from 'react';
import { parseOcrBlocks } from '../utils/formatOcrBlocks';

interface OcrBlocksProps {
  text: string;
  emptyMessage?: string;
}

export function OcrBlocks({ text, emptyMessage }: OcrBlocksProps) {
  const blocks = useMemo(() => parseOcrBlocks(text), [text]);

  if (blocks.length === 0) {
    return emptyMessage ? <p className="ocr-para">{emptyMessage}</p> : null;
  }

  return (
    <div className="ocr-blocks">
      {blocks.map((block, bIdx) =>
        block.type === 'table' ? (
          <div key={bIdx} className="ocr-table-wrap">
            <table className="ocr-table">
              <thead>
                <tr>
                  {block.headers.map((h, ci) => (
                    <th key={ci}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((cell, ci) => (
                      <td key={ci}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p key={bIdx} className="ocr-para">
            {block.text}
          </p>
        )
      )}
    </div>
  );
}

interface OcrPaneContentProps {
  label: string;
  text: string;
}

export function OcrPaneContent({ label, text }: OcrPaneContentProps) {
  return (
    <div className="ocr-scroll">
      <p className="ocr-meta">{label} · selectable ocr text</p>
      <OcrBlocks text={text} emptyMessage="No OCR text extracted for this page." />
    </div>
  );
}
