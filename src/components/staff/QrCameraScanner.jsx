import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Upload, CheckCircle2 } from 'lucide-react';

export default function QrCameraScanner({
  cameraOpen,
  onToggleCamera,
  onScanCode,
  busy,
}) {
  const readerId = 'cubetech-qr-reader';
  const fileReaderId = 'cubetech-qr-file-reader';
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);
  const onScanRef = useRef(onScanCode);
  const lockRef = useRef(false);

  const [cameraError, setCameraError] = useState('');
  const [decodeError, setDecodeError] = useState('');
  const [starting, setStarting] = useState(false);
  const [snapshotUrl, setSnapshotUrl] = useState(null);
  const [lastScannedCode, setLastScannedCode] = useState('');

  useEffect(() => {
    onScanRef.current = onScanCode;
  }, [onScanCode]);

  useEffect(() => {
    lockRef.current = busy;
    // Clear the still screenshot once the 5-second verification window finishes
    if (!busy) {
      setSnapshotUrl(null);
      setLastScannedCode('');
    }
  }, [busy]);

  const takeVideoScreenshot = () => {
    const video = document.querySelector(`#${readerId} video`);
    if (!video || video.readyState < 2) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  };

  useEffect(() => {
    if (!cameraOpen) {
      setCameraError('');
      setStarting(false);
      setSnapshotUrl(null);
      setLastScannedCode('');
      return;
    }

    let cancelled = false;
    setCameraError('');
    setDecodeError('');
    setSnapshotUrl(null);
    setStarting(true);

    const html5QrCode = new Html5Qrcode(readerId);
    scannerRef.current = html5QrCode;

    const config = {
      fps: 12,
      qrbox: { width: 220, height: 220 },
      aspectRatio: 1.0,
    };

    const handleAutoDetect = (decodedText) => {
      if (lockRef.current) return;
      const cleaned = (decodedText || '').trim().toUpperCase();
      if (!cleaned) return;

      lockRef.current = true;
      const photo = takeVideoScreenshot();
      if (!cancelled) {
        if (photo) setSnapshotUrl(photo);
        setLastScannedCode(cleaned);
      }
      onScanRef.current(cleaned);
    };

    html5QrCode
      .start({ facingMode: 'environment' }, config, handleAutoDetect, () => {})
      .then(() => {
        if (!cancelled) setStarting(false);
      })
      .catch(() => {
        html5QrCode
          .start({ facingMode: 'user' }, config, handleAutoDetect, () => {})
          .then(() => {
            if (!cancelled) setStarting(false);
          })
          .catch((err) => {
            if (!cancelled) {
              setStarting(false);
              setCameraError(
                err?.message ||
                  'Camera access was blocked or unavailable. Upload a QR image or type the code below.'
              );
            }
          });
      });

    return () => {
      cancelled = true;
      if (html5QrCode.isScanning) {
        html5QrCode
          .stop()
          .then(() => html5QrCode.clear())
          .catch(() => {});
      }
    };
  }, [cameraOpen]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;

    setDecodeError('');
    const previewUrl = URL.createObjectURL(file);

    const fileScanner = new Html5Qrcode(fileReaderId);
    try {
      const decodedText = await fileScanner.scanFile(file, false);
      const cleaned = (decodedText || '').trim().toUpperCase();
      if (cleaned) {
        setSnapshotUrl(previewUrl);
        setLastScannedCode(cleaned);
        onScanRef.current(cleaned);
      }
    } catch {
      URL.revokeObjectURL(previewUrl);
      setDecodeError('No valid QR code found in that image. Try a clearer screenshot.');
    } finally {
      try {
        fileScanner.clear();
      } catch {}
    }
  };

  return (
    <div className="mb-5 space-y-3">
      <div id={fileReaderId} className="hidden" />

      {/* Camera & Upload Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setDecodeError('');
            setSnapshotUrl(null);
            onToggleCamera();
          }}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 border transition ${
            cameraOpen
              ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200/70'
              : 'bg-sky-50 border-sky-200 text-[#0077E6] hover:bg-sky-100/80'
          }`}
        >
          {cameraOpen ? (
            <>
              <CameraOff className="w-4 h-4" />
              Stop Camera
            </>
          ) : (
            <>
              <Camera className="w-4 h-4" />
              Scan with Camera
            </>
          )}
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition"
        >
          <Upload className="w-4 h-4 text-[#0077E6]" />
          Upload QR Image
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {/* Scanner Box: Live Camera OR Captured QR Picture */}
      {(cameraOpen || snapshotUrl) && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
          <style>{`
            #${readerId} video {
              transform: none !important;
              -webkit-transform: none !important;
            }
            @keyframes cubetechScanSweep {
              0% {
                top: 8%;
              }
              50% {
                top: 88%;
              }
              100% {
                top: 8%;
              }
            }
            .cubetech-scan-line {
              animation: cubetechScanSweep 1.8s ease-in-out infinite;
            }
          `}</style>

          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              {snapshotUrl ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#0077E6]" />
                  <span>QR Screenshot Captured · {lastScannedCode}</span>
                </>
              ) : (
                <>
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Point camera at QR code — auto-captures</span>
                </>
              )}
            </div>
          </div>

          {cameraError && !snapshotUrl ? (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {cameraError}
            </div>
          ) : (
            <div className="relative mx-auto max-w-xs overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-900 shadow-xs">
              {starting && !snapshotUrl && (
                <div className="py-16 text-center text-xs text-slate-300">
                  Starting camera...
                </div>
              )}

              {/* Clean live camera stream (no laser until a QR is captured) */}
              <div className={snapshotUrl ? 'hidden' : 'relative w-full'}>
                <div id={readerId} className="w-full" />
              </div>

              {/* Still photo screenshot shown ONLY during the 5s scanning/verifying moment */}
              {snapshotUrl && (
                <div className="relative bg-white">
                  <div className="relative overflow-hidden">
                    <img
                      src={snapshotUrl}
                      alt="Captured QR ticket"
                      className="w-full aspect-square object-cover"
                    />
                    {busy && (
                      <div className="pointer-events-none absolute inset-0 bg-sky-950/10">
                        <div className="cubetech-scan-line absolute left-4 right-4 h-1 rounded-full bg-gradient-to-r from-transparent via-[#0077E6] to-transparent shadow-[0_0_14px_3px_rgba(0,119,230,0.9)]" />
                      </div>
                    )}
                  </div>
                  <div className="px-3 py-2 bg-slate-900/90 text-white text-[11px] font-semibold flex items-center justify-between">
                    <span>Scanning &amp; verifying {lastScannedCode}...</span>
                    <span className="text-sky-300">Next scan in 5s</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {decodeError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
          {decodeError}
        </div>
      )}
    </div>
  );
}