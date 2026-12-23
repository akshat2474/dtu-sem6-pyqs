import { useMemo } from 'react';
import { parseOcrBlocks } from '../utils/formatOcrBlocks';

interface OcrPaneContentProps {
  label: string;
  text: string;
}

export function OcrPaneContent({ label, text }: OcrPaneContentProps) {
  const blocks = useMemo(() => parseOcrBlocks(text), [text]);

  return (
    <div className="ocr-scroll">
      <p className="ocr-meta">{label} · selectable ocr text</p>
      {blocks.length === 0 ? (
        <p className="ocr-para">No OCR text extracted for this page.</p>
      ) : (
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
      )}
    </div>
  );
}
