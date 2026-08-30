import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { Camera, X, RefreshCw, Volume2, VolumeX, Flashlight, CheckCircle2, AlertCircle, Scan } from 'lucide-react';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (decodedText: string, format?: string) => void;
  title?: string;
  subtitle?: string;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
  title = 'Scan Barcode / QR / IMEI',
  subtitle = 'Point camera towards product barcode, QR code or IMEI sticker'
}) => {
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastScannedCode, setLastScannedCode] = useState<string>('');
  const [manualCode, setManualCode] = useState<string>('');
  const [torchOn, setTorchOn] = useState<boolean>(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerId = 'interactive-camera-barcode-scanner';

  // Sound beep on successful scan
  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch {
      // Audio not permitted without interaction
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopScanner();
      return;
    }

    let isMounted = true;

    // Discover video devices
    Html5Qrcode.getCameras()
      .then(devices => {
        if (!isMounted) return;
        if (devices && devices.length > 0) {
          const list = devices.map(d => ({ id: d.id, label: d.label || `Camera ${d.id.substr(0, 4)}` }));
          setCameras(list);
          // Prefer back camera if found
          const backCam = list.find(c => c.label.toLowerCase().includes('back') || c.label.toLowerCase().includes('environment'));
          const chosen = backCam ? backCam.id : list[list.length - 1].id;
          setSelectedCameraId(chosen);
          startScanner(chosen);
        } else {
          setScanError('No camera devices detected on this device.');
        }
      })
      .catch(err => {
        if (!isMounted) return;
        setScanError('Camera permission denied or camera unavailable: ' + (err?.message || String(err)));
      });

    return () => {
      isMounted = false;
      stopScanner();
    };
  }, [isOpen]);

  const startScanner = async (cameraId: string) => {
    setScanError('');
    try {
      if (scannerRef.current) {
        await stopScanner();
      }

      const html5QrCode = new Html5Qrcode(containerId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.ITF
        ],
        verbose: false
      });

      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        cameraId,
        {
          fps: 15,
          qrbox: { width: 280, height: 180 },
          aspectRatio: 1.333
        },
        (decodedText, decodedResult) => {
          if (decodedText) {
            playBeep();
            setLastScannedCode(decodedText);
            onScan(decodedText, decodedResult?.result?.format?.formatName);
            setTimeout(() => {
              onClose();
            }, 300);
          }
        },
        () => {
          // Frame parsed with no code, ignore
        }
      );

      setIsScanning(true);
    } catch (err: any) {
      console.warn('Failed to start camera scanner:', err);
      setScanError(err?.message || 'Failed to initialize video feed. Ensure permissions are granted.');
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch (err) {
        console.warn('Stop scanner error:', err);
      } finally {
        scannerRef.current = null;
        setIsScanning(false);
      }
    }
  };

  const handleSwitchCamera = async (newCamId: string) => {
    setSelectedCameraId(newCamId);
    await startScanner(newCamId);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      playBeep();
      onScan(manualCode.trim());
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
              <Scan className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{title}</h3>
              <p className="text-xs text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="p-6 space-y-4 flex-1 overflow-y-auto">
          {scanError ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-sm space-y-2">
              <div className="flex items-center gap-2 font-medium">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Camera Notice</span>
              </div>
              <p className="text-xs text-amber-800">{scanError}</p>
              <p className="text-xs text-slate-600">
                You can still enter the 15-digit IMEI or Barcode manually below:
              </p>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center border border-slate-800 shadow-inner">
              <div id={containerId} className="w-full h-full" />
              
              {/* Laser line overlay animation */}
              {isScanning && (
                <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
                  <div className="w-full h-44 border-2 border-blue-500/80 rounded-xl relative overflow-hidden bg-blue-500/5">
                    <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent absolute top-0 animate-[bounce_2s_infinite] shadow-[0_0_8px_#ef4444]" />
                    <div className="absolute bottom-2 inset-x-0 text-center text-[10px] text-blue-300 font-medium">
                      Align Barcode or IMEI inside frame
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Camera Controls Toolbar */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            {cameras.length > 1 && (
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-slate-500" />
                <select
                  value={selectedCameraId}
                  onChange={e => handleSwitchCamera(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {cameras.map(cam => (
                    <option key={cam.id} value={cam.id}>
                      {cam.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-lg border transition ${
                  soundEnabled ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-100 border-slate-300 text-slate-500'
                }`}
                title={soundEnabled ? 'Beep enabled' : 'Mute beep'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => selectedCameraId && startScanner(selectedCameraId)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition"
                title="Restart Camera"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Manual Input Fallback */}
          <form onSubmit={handleManualSubmit} className="space-y-2 pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700">
              Or Type / Paste Barcode / 15-Digit IMEI:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. 359124098124001 or BAR-4029"
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-xl shadow-sm transition flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                Apply
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-slate-700 text-sm rounded-xl hover:bg-slate-100 transition font-medium"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
