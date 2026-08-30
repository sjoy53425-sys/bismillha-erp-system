import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, DecodeHintType, BarcodeFormat } from '@zxing/library';
import { Camera, X, RefreshCw, Volume2, VolumeX, CheckCircle2, AlertCircle, Scan, Sparkles } from 'lucide-react';

interface ZXingScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (decodedText: string, formatName?: string) => void;
  title?: string;
  subtitle?: string;
}

export const ZXingScannerModal: React.FC<ZXingScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
  title = 'ZXing Camera Barcode & IMEI Scanner',
  subtitle = 'Point camera at product barcode, IMEI sticker, or QR code'
}) => {
  const [videoInputDevices, setVideoInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanError, setScanError] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [lastScannedCode, setLastScannedCode] = useState<string>('');
  const [scannedFormat, setScannedFormat] = useState<string>('');
  const [manualCode, setManualCode] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);

  // Play audio beep feedback
  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1046.5, audioCtx.currentTime); // C6 note
      gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch {
      // Audio context might be restricted
    }
  };

  useEffect(() => {
    if (!isOpen) {
      cleanupReader();
      return;
    }

    let isMounted = true;
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.QR_CODE,
      BarcodeFormat.DATA_MATRIX,
      BarcodeFormat.ITF
    ]);

    const codeReader = new BrowserMultiFormatReader(hints, 200);
    codeReaderRef.current = codeReader;

    codeReader
      .listVideoInputDevices()
      .then(videoDevices => {
        if (!isMounted) return;
        setVideoInputDevices(videoDevices);
        if (videoDevices.length > 0) {
          // Prefer environment / back facing camera
          const backCam = videoDevices.find(
            d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('rear') || d.label.toLowerCase().includes('environment')
          );
          const chosenId = backCam ? backCam.deviceId : videoDevices[0].deviceId;
          setSelectedDeviceId(chosenId);
          startDecoding(codeReader, chosenId);
        } else {
          setScanError('No camera devices detected.');
        }
      })
      .catch(err => {
        if (!isMounted) return;
        console.warn('[ZXing] Camera enumeration failed:', err);
        setScanError('Camera permission denied or camera unavailable. You can enter the code manually below.');
      });

    return () => {
      isMounted = false;
      cleanupReader();
    };
  }, [isOpen]);

  const startDecoding = (reader: BrowserMultiFormatReader, deviceId: string) => {
    if (!videoRef.current) return;
    setScanError('');
    setIsScanning(true);

    try {
      reader.decodeFromVideoDevice(
        deviceId,
        videoRef.current,
        (result, error) => {
          if (result) {
            const text = result.getText();
            const formatStr = result.getBarcodeFormat() ? BarcodeFormat[result.getBarcodeFormat()] : 'Barcode';
            playBeep();
            setLastScannedCode(text);
            setScannedFormat(formatStr);
            onScan(text, formatStr);
            setTimeout(() => {
              onClose();
            }, 350);
          }
          if (error && !(error.name === 'NotFoundException')) {
            // Non-fatal parse frame
          }
        }
      );
    } catch (err: any) {
      console.warn('[ZXing] Start decode error:', err);
      setScanError(err?.message || 'Failed to access camera stream.');
      setIsScanning(false);
    }
  };

  const cleanupReader = () => {
    if (codeReaderRef.current) {
      try {
        codeReaderRef.current.reset();
      } catch (err) {
        console.warn('[ZXing] Reset error:', err);
      }
      codeReaderRef.current = null;
    }
    setIsScanning(false);
  };

  const handleDeviceChange = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    if (codeReaderRef.current) {
      codeReaderRef.current.reset();
      startDecoding(codeReaderRef.current, deviceId);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualCode.trim()) {
      playBeep();
      onScan(manualCode.trim(), 'Manual');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/30">
              <Scan className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm sm:text-base text-slate-100">{title}</h3>
                <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded font-bold">
                  @zxing
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport Area */}
        <div className="p-4 sm:p-5 space-y-3.5 flex-1 overflow-y-auto">
          {scanError ? (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Camera Feed Information</span>
              </div>
              <p className="text-[11px] text-amber-800">{scanError}</p>
              <p className="text-[11px] text-slate-600">
                You can manually input the 15-digit IMEI or Barcode in the text box below.
              </p>
            </div>
          ) : (
            <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center border border-slate-800 shadow-inner">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
                muted
              />

              {/* Animated Target Reticle with Pulse */}
              {isScanning && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
                  <div className="w-full max-w-[280px] h-36 sm:h-44 border-2 border-blue-400/90 rounded-2xl relative overflow-hidden bg-blue-500/15 shadow-[0_0_25px_rgba(59,130,246,0.3)] animate-pulse">
                    {/* Laser scanning bar with bounce animation */}
                    <div className="w-full h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent absolute top-0 animate-[bounce_1.8s_infinite] shadow-[0_0_12px_#ef4444]" />
                    
                    {/* Corner Reticles */}
                    <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-white animate-ping" />
                    <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-white" />
                    <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-white" />
                    <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-white" />

                    <div className="absolute top-2 inset-x-0 text-center">
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-red-600/90 text-white px-2 py-0.5 rounded-full shadow animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                        LIVE SCANNING
                      </span>
                    </div>

                    <div className="absolute bottom-2 inset-x-0 text-center text-[10px] text-blue-100 font-semibold bg-slate-950/75 py-1 backdrop-blur-xs">
                      Align Barcode / IMEI within box
                    </div>
                  </div>
                </div>
              )}

              {lastScannedCode && (
                <div className="absolute top-3 inset-x-3 bg-emerald-600 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between shadow-lg animate-in slide-in-from-top-2">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Captured: {lastScannedCode}</span>
                  </div>
                  {scannedFormat && (
                    <span className="text-[10px] bg-emerald-700 px-1.5 py-0.5 rounded font-mono">
                      {scannedFormat}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Camera Selector & Sound Toggle */}
          <div className="flex items-center justify-between gap-2 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
            {videoInputDevices.length > 1 && (
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <Camera className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  value={selectedDeviceId}
                  onChange={e => handleDeviceChange(e.target.value)}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none truncate w-full"
                >
                  {videoInputDevices.map(dev => (
                    <option key={dev.deviceId} value={dev.deviceId}>
                      {dev.label || `Camera ${dev.deviceId.substring(0, 5)}`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  soundEnabled ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-100 border-slate-300 text-slate-500'
                }`}
                title={soundEnabled ? 'Beep enabled' : 'Mute beep'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => selectedDeviceId && handleDeviceChange(selectedDeviceId)}
                className="p-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                title="Restart Camera"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Manual Input Fallback */}
          <form onSubmit={handleManualSubmit} className="space-y-1.5 pt-2 border-t border-slate-100">
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Manual Barcode / 15-Digit IMEI Entry:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Scan with USB gun or enter code e.g. 359124098124001"
                value={manualCode}
                onChange={e => setManualCode(e.target.value)}
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center gap-1 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Apply
              </button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs">
          <span className="text-slate-500 text-[11px] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" /> Multi-format 1D & 2D supported
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border border-slate-300 text-slate-700 text-xs rounded-xl hover:bg-slate-100 transition font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
