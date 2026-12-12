import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileDown, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { deliverFile, elementToPdf } from '@/lib/pdfExport';
import { useCoinT } from '@/i18n/coin';

const cell: React.CSSProperties = { border: '1px solid #d4d4d8', padding: '5px 8px', verticalAlign: 'top' };

/** One unbreakable part of a demonstration PDF. */
export const PdfBlock: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <div data-pdf-block style={{ paddingBottom: 4 }}>
    {title && <div style={{ fontSize: 15, fontWeight: 700, margin: '4px 0 6px' }}>{title}</div>}
    {children}
  </div>
);

export const PdfTable: React.FC<{ head?: string[]; rows: string[][] }> = ({ head, rows }) => (
  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
    {head && <thead><tr>{head.map(h => <th key={h} style={{ ...cell, background: '#f4f4f5', textAlign: 'start' }}>{h}</th>)}</tr></thead>}
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={{ ...cell, fontWeight: !head && j === 0 ? 600 : 400 }}>{c}</td>)}</tr>)}</tbody>
  </table>
);

export const PdfList: React.FC<{ items: string[] }> = ({ items }) => (
  <div style={{ fontSize: 12 }}>{items.map(i => <div key={i} style={{ marginBottom: 2 }}>– {i}</div>)}</div>
);

interface Props { title: string; filename: string; /** Changes whenever the exported data changes, so a stale file is never offered. */ signature: string; render: () => React.ReactNode }

/**
 * Exports a demonstration document as PDF. The file is prepared first and downloaded on a second click, so the
 * download always starts from a direct click (required on iPhone). Every page carries the fictional-data notice.
 */
const CoinPdfButton: React.FC<Props> = ({ title, filename, signature, render }) => {
  const { tc, stamp: fmt, rtl } = useCoinT();
  const [state, setState] = useState<'idle' | 'preparing' | 'ready' | 'error'>('idle');
  const blob = useRef<Blob | null>(null);
  const doc = useRef<HTMLDivElement>(null);
  const [stamp, setStamp] = useState('');

  useEffect(() => { blob.current = null; setState('idle'); }, [signature]);
  useEffect(() => {
    if (state !== 'preparing') return;
    let cancelled = false;
    (async () => {
      try {
        await document.fonts?.ready;
        await new Promise(r => requestAnimationFrame(() => r(null)));
        if (!doc.current) throw new Error('document not rendered');
        const file = await elementToPdf(doc.current);
        if (!cancelled) { blob.current = file; setState('ready'); }
      } catch (e) {
        console.error('PDF export failed', e);
        if (!cancelled) setState('error');
      }
    })();
    return () => { cancelled = true; };
  }, [state]);

  const click = () => {
    if (state === 'ready' && blob.current) { void deliverFile(blob.current, filename); return; }
    if (state === 'preparing') return;
    setStamp(new Date().toISOString());
    setState('preparing');
  };
  const Icon = state === 'preparing' ? Loader2 : state === 'ready' ? Download : FileDown;
  const label = { idle: 'pdfExport', preparing: 'pdfPreparing', ready: 'pdfDownload', error: 'pdfError' }[state];

  return (
    <>
      <Button variant={state === 'ready' ? 'default' : 'outline'} size="sm" onClick={click} disabled={state === 'preparing'} data-testid="coin-pdf" data-state={state} aria-live="polite">
        <Icon className={`me-1 h-4 w-4 ${state === 'preparing' ? 'animate-spin' : ''}`} aria-hidden="true" />{tc(label)}
      </Button>
      {state === 'preparing' && createPortal(
        <div aria-hidden="true" style={{ position: 'fixed', top: 0, left: -10000, width: 760, background: '#fff', color: '#111', fontFamily: 'Arial, Helvetica, sans-serif', lineHeight: 1.4, letterSpacing: 'normal' }}>
          <div ref={doc} dir={rtl ? 'rtl' : 'ltr'} style={{ width: 760 }}>
            <div data-pdf-header style={{ paddingBottom: 6 }}>
              <div style={{ fontSize: 18, fontWeight: 700 }}>YAT Coin — {title}</div>
              <div style={{ margin: '6px 0', padding: '6px 10px', border: '2px dashed #dc2626', color: '#b91c1c', fontSize: 12, fontWeight: 700 }}>{tc('demoBanner')} · {tc('pdfFictional')}</div>
              <div style={{ fontSize: 11, color: '#52525b' }}>{tc('pdfGenerated', { date: fmt(stamp) })}</div>
            </div>
            {render()}
          </div>
        </div>, document.body)}
    </>
  );
};

export default CoinPdfButton;
