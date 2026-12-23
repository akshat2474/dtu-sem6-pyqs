import { useCallback, useEffect, useRef, useState } from 'react';
import { writeClipboardText } from '../utils/clipboard';
import { OcrPaneContent } from './OcrPaneContent';

export interface ActiveDoc {
  id: string;
  title: string;
  subtitle: string;
  pdfUrl: string;
  downloadName: string;
  totalPages: number;
  bookmarks: Array<{ label: string; page: number; pageCount: number }>;
  ocrPages: Array<{ pageNumber: number; label: string; text: string }>;
}

interface ReaderDialogProps {
  doc: ActiveDoc | null;
  initialPage: number;
  onClose: () => void;
}

export function ReaderDialog({ doc, initialPage, onClose }: ReaderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [page, setPage] = useState(1);
  const [copyStatus, setCopyStatus] = useState('');
  const statusTimer = useRef<number | null>(null);
  const lastMsg = useRef('');

  const currentOcr = doc?.ocrPages.find((p) => p.pageNumber === page) ?? doc?.ocrPages[0];
  const pdfFrameSrc = doc ? `${doc.pdfUrl}#page=${page}&navpanes=0&view=FitH` : '';

  const handleCopyPage = useCallback(async () => {
    const ok = await writeClipboardText(currentOcr?.text ?? '');
    if (statusTimer.current) window.clearTimeout(statusTimer.current);
    let msg = ok ? 'copied' : 'failed';
    if (msg === lastMsg.current) msg += '\u00A0';
    lastMsg.current = msg;
    setCopyStatus(msg);
    statusTimer.current = window.setTimeout(() => setCopyStatus(''), 2000);
  }, [currentOcr]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (doc) {
      setPage(initialPage);
      setCopyStatus('');
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [doc, initialPage]);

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

  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPage((p) => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPage((p) => Math.min(doc.totalPages, p + 1));
      } else if (e.key === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!window.getSelection()?.toString()) {
          e.preventDefault();
          void handleCopyPage();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doc, handleCopyPage]);

  return (
    <dialog ref={dialogRef} className="reader-dialog" aria-labelledby="reader-dialog-title">
      {doc && (
        <>
          <div className="dialog-head">
            <div>
              <h1 id="reader-dialog-title" className="dialog-title">
                {doc.title}
              </h1>
              <p className="dialog-sub">{doc.subtitle}</p>
            </div>
            <div className="dialog-actions">
              <span className="reader-hint">← → pages · c copy</span>
              <a className="chip-btn" href={doc.pdfUrl} download={doc.downloadName}>
                download pdf ↗
              </a>
              <button
                type="button"
                className="chip-btn"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close reader"
                autoFocus
              >
                ×
              </button>
            </div>
          </div>

          <div className="dialog-body">
            <div className="wb-pdf-col">
              {doc.bookmarks.length > 1 && (
                <div className="wb-bookmarks" aria-label="Jump to exam paper">
                  {doc.bookmarks.map((bm) => {
                    const active = page >= bm.page && page < bm.page + bm.pageCount;
                    return (
                      <button
                        key={`${bm.label}-${bm.page}`}
                        type="button"
                        className={`bm-tab${active ? ' active' : ''}`}
                        onClick={() => setPage(bm.page)}
                      >
                        {bm.label}
                      </button>
                    );
                  })}
                </div>
              )}
              <iframe key={pdfFrameSrc} title={doc.title} src={pdfFrameSrc} className="wb-iframe" />
            </div>

            <div className="wb-ocr-col">
              <div className="wb-ocr-bar">
                <div className="page-stepper">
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
                    page {page} / {doc.totalPages}
                  </span>
                  <button
                    type="button"
                    className="step-btn"
                    disabled={page >= doc.totalPages}
                    onClick={() => setPage((p) => Math.min(doc.totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    →
                  </button>
                </div>

                <div className="copy-group">
                  <span className={`copy-status${copyStatus ? ' visible' : ''}`} role="status">
                    {copyStatus}
                  </span>
                  <button type="button" className="chip-btn" onClick={handleCopyPage}>
                    copy page
                  </button>
                </div>
              </div>

              <OcrPaneContent label={currentOcr?.label ?? doc.title} text={currentOcr?.text ?? ''} />
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
