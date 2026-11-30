import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function TicketQrImage({ value }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!value) return;
    QRCode.toDataURL(value, {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setDataUrl);
  }, [value]);

  if (!dataUrl) {
    return <div className="w-40 h-40 bg-slate-100 rounded-xl animate-pulse" />;
  }
  return <img src={dataUrl} alt={`QR code for ${value}`} className="w-40 h-40 rounded-lg" />;
}