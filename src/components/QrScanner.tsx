'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { X, Camera } from 'lucide-react';

export default function QrScanner({
 onScan,
 onClose
}: {
 onScan: (result: string) => void;
 onClose: () => void;
}) {
 const id = useId().replace(/:/g, '_');
 const [error, setError] = useState('');
 const onScanRef = useRef(onScan);
 onScanRef.current = onScan;

 useEffect(() => {
  let scanner: import('html5-qrcode').Html5Qrcode | undefined;
  let closed = false;
  let stopping = false;

  const safeStop = async () => {
   if (!scanner || stopping) return;
   stopping = true;
   try {
    if (scanner.isScanning) {
     await scanner.stop();
    }
   } catch {
    // html5-qrcode throws synchronously if not in SCANNING state; swallow safely.
   }
   try {
    scanner.clear();
   } catch {}
  };

  (async () => {
   try {
    const { Html5Qrcode } = await import('html5-qrcode');
    if (closed) return;
    scanner = new Html5Qrcode(id, { verbose: false });
    await scanner.start(
     { facingMode: 'environment' },
     { fps: 8, qrbox: { width: 230, height: 230 } },
     (text) => {
      if (closed) return;
      closed = true;
      void safeStop().finally(() => {
       onScanRef.current(text);
      });
     },
     () => {}
    );
    if (closed) {
     void safeStop();
    }
   } catch {
    if (!closed) {
     setError(
      'Could not open your camera. Allow camera permission, use HTTPS, or scan the printed QR with your phone camera.'
     );
    }
   }
  })();

  return () => {
   closed = true;
   void safeStop();
  };
 }, [id]);

 return (
  <div className="modal-shade" role="dialog" aria-modal="true" aria-label="Scan QR checkpoint">
   <div className="modal-card scanner-modal">
    <button className="icon-btn close-button" onClick={onClose} aria-label="Close scanner">
     <X size={22} />
    </button>
    <div className="eyebrow">
     <Camera size={15} /> CHECKPOINT CAMERA
    </div>
    <h2>Find the mark.</h2>
    <p>Point your camera at your current stage&apos;s Joker QR code.</p>
    <div id={id} className="scanner-target" />
    {error && <p className="error-note">{error}</p>}
    <p className="muted mini">
     If a code is missing, use its backup code or ask staff to verify the checkpoint.
    </p>
   </div>
  </div>
 );
}
