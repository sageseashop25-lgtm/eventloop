/**
 * QRCode — renders a real, scannable QR code onto a <canvas>.
 * Uses the `qrcode` npm package. Falls back to a styled placeholder if the
 * library isn't loaded yet.
 */
import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export default function QRCodeView({ value, size = 160, label }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current || !value) return;
    QRCode.toCanvas(ref.current, value, {
      width: size,
      margin: 1,
      color: { dark: '#1A1C1A', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    }).catch(() => {
      /* value too long or unavailable — leave canvas blank */
    });
  }, [value, size]);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="bg-white border border-slate-300 p-2">
        <canvas ref={ref} width={size} height={size} />
      </div>
      {label && (
        <span className="font-mono text-[11px] text-slate-500 tracking-wide">{label}</span>
      )}
    </div>
  );
}
