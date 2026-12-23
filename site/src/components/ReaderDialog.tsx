import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReaderTarget } from '../types';
import { writeClipboardText } from '../utils/clipboard';
import { parseOcrBlocks } from '../utils/formatOcrBlocks';

interface ReaderDialogProps {
  target: ReaderTarget | null;
  onClose: () => void;
}

export function ReaderDialog({ target, onClose }: ReaderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [page, setPage] = useState(1);
  const [copyStatus, setCopyStatus] = useState('');
  const statusTimer = useRef<number | null>(null);
  const lastMsg = useRef('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (target) {
      setPage(target.initialPage);
      setCopyStatus('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [target]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => onClose();
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  const currentOcr = target?.ocrPages.find((p) => p.pageNumber === page) ?? target?.ocrPages[0];
  const ocrBlocks = useMemo(
    () => parseOcrBlocks(currentOcr?.text ?? ''),
    [currentOcr?.text]
  );
  const pdfFrameSrc = target ? `${target.pdfUrl}#page=${page}&view=FitH` : '';

  async function handleCopyPage() {
    const ok = await writeClipboardText(currentOcr?.text ?? '');
    if (statusTimer.current) window.clearTimeout(statusTimer.current);
    let msg = ok ? 'copied' : 'copy failed';
    if (msg === lastMsg.current) msg += '\u00A0';
    lastMsg.current = msg;
    setCopyStatus(msg);
    statusTimer.current = window.setTimeout(() => setCopyStatus(''), 2000);
  }

  return (
    <dialog ref={dialogRef} className="reader-dialog" aria-labelledby="reader-dialog-title">
      {target && (
        <>
          <div className="reader-header">
            <div className="reader-title-wrap">
              <h1 id="reader-dialog-title" className="reader-title">
                {target.title}
              </h1>
              <p className="reader-sub">{target.subtitle}</p>
            </div>

            <div className="reader-controls">
              <a className="row-action" href={target.pdfUrl} download={target.downloadName}>
                download pdf ↗
              </a>
              <button
                type="button"
                className="reader-close"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close reader"
                autoFocus
              >
                ×
              </button>
            </div>
          </div>

          <div className="reader-body">
            <div className="reader-pdf-pane">
              {target.bookmarks.length > 1 && (
                <div className="reader-bookmarks" aria-label="Jump to exam paper">
                  {target.bookmarks.map((bm) => {
                    const active = page >= bm.page && page < bm.page + bm.pageCount;
                    return (
                      <button
                        key={`${bm.label}-${bm.page}`}
                        type="button"
                        className={`bm-btn${active ? ' active' : ''}`}
                        onClick={() => setPage(bm.page)}
                      >
                        {bm.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <iframe
                key={pdfFrameSrc}
                title={target.title}
                src={pdfFrameSrc}
                className="reader-iframe"
              />
            </div>

            <div className="reader-ocr-pane">
              <div className="reader-ocr-bar">
                <div className="page-nav">
                  <button
                    type="button"
                    className="step-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    ←
                  </button>
                  <span>
                    page {page} / {target.totalPages}
                  </span>
                  <button
                    type="button"
                    className="step-btn"
                    disabled={page >= target.totalPages}
                    onClick={() => setPage((p) => Math.min(target.totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    →
                  </button>
                </div>

                <div className="copy-group">
                  <span className={`copy-status${copyStatus ? ' visible' : ''}`} role="status">
                    {copyStatus}
                  </span>
                  <button type="button" className="row-action" onClick={handleCopyPage}>
                    copy page
                  </button>
                </div>
              </div>

              <div className="reader-ocr-content">
                <p className="ocr-page-label">
                  {currentOcr?.label ?? target.title} · selectable ocr text
                </p>
                {ocrBlocks.length === 0 ? (
                  <p className="ocr-para">No OCR text extracted for this page.</p>
                ) : (
                  <div className="ocr-blocks">
                    {ocrBlocks.map((block, bIdx) =>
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
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
