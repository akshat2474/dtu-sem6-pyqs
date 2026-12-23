import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  DownloadSimple,
  X,
} from '@phosphor-icons/react';
import type { ReaderTarget } from '../types';
import { writeClipboardText } from '../utils/clipboard';

interface ReaderDialogProps {
  target: ReaderTarget | null;
  onClose: () => void;
}

export function ReaderDialog({ target, onClose }: ReaderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [page, setPage] = useState(1);
  const [copyStatus, setCopyStatus] = useState('');
  const [copiedMode, setCopiedMode] = useState<'page' | 'all' | null>(null);
  const statusTimer = useRef<number | null>(null);
  const lastMsg = useRef('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (target) {
      setPage(target.initialPage);
      setCopyStatus('');
      setCopiedMode(null);
      if (!dialog.open) {
        dialog.showModal();
      }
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
  const pdfFrameSrc = target ? `${target.pdfUrl}#page=${page}&view=FitH` : '';

  async function triggerCopy(text: string, mode: 'page' | 'all', label: string) {
    const ok = await writeClipboardText(text);
    if (statusTimer.current) window.clearTimeout(statusTimer.current);
    let msg = ok ? label : 'Copy failed';
    if (msg === lastMsg.current) msg += '\u00A0';
    lastMsg.current = msg;
    setCopiedMode(ok ? mode : null);
    setCopyStatus(msg);
    statusTimer.current = window.setTimeout(() => {
      setCopiedMode(null);
      setCopyStatus('');
    }, 2000);
  }

  return (
    <dialog
      ref={dialogRef}
      className="reader-dialog"
      aria-labelledby="reader-dialog-title"
    >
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
              <a
                className="btn compact"
                href={target.pdfUrl}
                download={target.downloadName}
              >
                <DownloadSimple size={15} />
                <span>download pdf</span>
              </a>
              <button
                type="button"
                className="icon-btn"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close reader"
                autoFocus
              >
                <X size={16} weight="bold" />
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
                        className={`reader-bm-btn${active ? ' active' : ''}`}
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
                    className="icon-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ArrowLeft size={14} />
                  </button>
                  <span>
                    page {page} / {target.totalPages}
                  </span>
                  <button
                    type="button"
                    className="icon-btn"
                    disabled={page >= target.totalPages}
                    onClick={() => setPage((p) => Math.min(target.totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="copy-wrap">
                  <span
                    className={`copy-status${copyStatus ? ' visible' : ''}`}
                    role="status"
                  >
                    {copyStatus}
                  </span>
                  <button
                    type="button"
                    className="btn compact"
                    onClick={() =>
                      triggerCopy(currentOcr?.text ?? '', 'page', 'Copied')
                    }
                  >
                    {copiedMode === 'page' ? <Check size={14} /> : <Copy size={14} />}
                    <span>copy page</span>
                  </button>
                </div>
              </div>

              <div className="reader-ocr-content">
                <p className="ocr-page-label">
                  {currentOcr?.label ?? target.title} · selectable ocr text
                </p>
                <pre className="ocr-pre">
                  {currentOcr?.text || 'No OCR text extracted for this page.'}
                </pre>
              </div>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
