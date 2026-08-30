import React, { useEffect, useRef, useState } from 'react';
import { Camera, X, RefreshCw, Check, RotateCcw, SwitchCamera, User, AlertCircle, Sparkles } from 'lucide-react';

interface CustomerPhotoCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (base64Image: string) => void;
  customerName?: string;
}

export const CustomerPhotoCameraModal: React.FC<CustomerPhotoCameraModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  customerName
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>('');
  const [isShutterActive, setIsShutterActive] = useState<boolean>(false);

  // Play shutter sound effect via Web Audio
  const playShutterSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.08);
    } catch {
      // Audio context might be restricted before interaction
    }
  };

  // Stop camera tracks
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  // Start camera stream
  const startCamera = async (deviceId?: string, preferFacing: 'user' | 'environment' = facingMode) => {
    stopCamera();
    setCameraError('');
    setIsStreaming(false);

    try {
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 720 }, height: { ideal: 720 } }
          : {
              facingMode: preferFacing,
              width: { ideal: 720 },
              height: { ideal: 720 }
            }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => console.warn('Video play error:', e));
          setIsStreaming(true);
        };
      }

      // Enumerate devices to populate switch camera dropdown
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevs = allDevices.filter(d => d.kind === 'videoinput');
        setDevices(videoDevs);
        if (!selectedDeviceId && videoDevs.length > 0) {
          const currentTrack = stream.getVideoTracks()[0];
          const currentDeviceId = currentTrack.getSettings().deviceId;
          if (currentDeviceId) {
            setSelectedDeviceId(currentDeviceId);
          }
        }
      } catch (enumErr) {
        console.warn('Device enum error:', enumErr);
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      let msg = 'Could not access camera.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission was denied. Please allow camera access in your browser.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        msg = 'No camera device found on this system.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        msg = 'Camera is in use by another application. Please close other camera apps and retry.';
      }
      setCameraError(msg);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setCapturedPhoto(null);
      startCamera(selectedDeviceId || undefined, facingMode);
    } else {
      stopCamera();
      setCapturedPhoto(null);
    }

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const handleSwitchCamera = () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    startCamera(undefined, nextFacing);
  };

  const handleDeviceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const devId = e.target.value;
    setSelectedDeviceId(devId);
    startCamera(devId);
  };

  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;
    playShutterSound();
    setIsShutterActive(true);
    setTimeout(() => setIsShutterActive(false), 200);

    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    
    // Create a 512x512 square crop for optimal avatar base64 storage
    const targetSize = 512;
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const videoWidth = video.videoWidth || 640;
    const videoHeight = video.videoHeight || 480;

    // Center crop to square
    const minDim = Math.min(videoWidth, videoHeight);
    const startX = (videoWidth - minDim) / 2;
    const startY = (videoHeight - minDim) / 2;

    // Flip horizontally if front camera for natural selfie orientation
    if (facingMode === 'user') {
      ctx.translate(targetSize, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(
      video,
      startX,
      startY,
      minDim,
      minDim,
      0,
      0,
      targetSize,
      targetSize
    );

    // Get high-quality base64 jpeg string (balanced at 0.85 for clear KYC & low storage)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedPhoto(dataUrl);
    stopCamera();
  };

  const handleRetake = () => {
    setCapturedPhoto(null);
    startCamera(selectedDeviceId || undefined, facingMode);
  };

  const handleAcceptPhoto = () => {
    if (capturedPhoto) {
      onCapture(capturedPhoto);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 text-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-800 overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-500/40 text-blue-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                Customer Profile Camera
              </h3>
              <p className="text-[11px] text-slate-400">
                {customerName ? `Photo for ${customerName}` : 'Take instant live customer photo for KYC record'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Capture Area */}
        <div className="p-4 flex flex-col items-center justify-center bg-slate-950 relative min-h-[320px]">
          {/* Shutter flash animation overlay */}
          {isShutterActive && (
            <div className="absolute inset-0 bg-white z-20 animate-out fade-out duration-200 pointer-events-none" />
          )}

          {capturedPhoto ? (
            /* Review Captured Photo */
            <div className="flex flex-col items-center w-full">
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full overflow-hidden border-4 border-emerald-500 shadow-xl shadow-emerald-500/20 bg-slate-800">
                <img
                  src={capturedPhoto}
                  alt="Captured Customer Portrait"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 bg-emerald-600 text-white p-1.5 rounded-full shadow-md">
                  <Check className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xs text-emerald-400 font-semibold mt-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Photo captured successfully!
              </p>
            </div>
          ) : cameraError ? (
            /* Error State */
            <div className="text-center p-6 space-y-3 max-w-xs">
              <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-400 mx-auto flex items-center justify-center border border-red-500/30">
                <AlertCircle className="w-6 h-6" />
              </div>
              <p className="text-xs text-red-300 font-medium leading-relaxed">
                {cameraError}
              </p>
              <button
                type="button"
                onClick={() => startCamera()}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Camera Access
              </button>
            </div>
          ) : (
            /* Live Camera Viewfinder */
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full overflow-hidden border-4 border-blue-500/60 shadow-xl shadow-blue-500/10 bg-slate-900 flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${
                  facingMode === 'user' ? 'scale-x-[-1]' : ''
                }`}
              />

              {/* Portrait framing reticle */}
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-white/40 pointer-events-none flex items-center justify-center">
                <div className="w-40 h-52 border border-white/25 rounded-[40%] pointer-events-none" />
              </div>

              {!isStreaming && (
                <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
                  <span className="text-xs font-medium">Starting camera...</span>
                </div>
              )}
            </div>
          )}

          {/* Hidden Canvas for capture */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Camera Selector / Settings Toolbar (when in live mode) */}
        {!capturedPhoto && !cameraError && (
          <div className="px-4 py-2 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between text-xs gap-2">
            {devices.length > 1 ? (
              <div className="flex items-center gap-1.5 grow max-w-[220px]">
                <Camera className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedDeviceId}
                  onChange={handleDeviceChange}
                  className="bg-slate-800 border border-slate-700 text-slate-200 text-[11px] rounded-lg py-1 px-2 focus:ring-1 focus:ring-blue-500 w-full truncate"
                >
                  {devices.map((d, idx) => (
                    <option key={d.deviceId || idx} value={d.deviceId}>
                      {d.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3 text-blue-400" /> Align face inside frame
              </span>
            )}

            <button
              type="button"
              onClick={handleSwitchCamera}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              title="Flip camera"
            >
              <SwitchCamera className="w-3.5 h-3.5 text-blue-400" />
              <span>Flip</span>
            </button>
          </div>
        )}

        {/* Modal Actions Footer */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
          {capturedPhoto ? (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Retake Photo
              </button>

              <button
                type="button"
                onClick={handleAcceptPhoto}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <Check className="w-4 h-4" /> Use This Photo
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleCaptureSnapshot}
                disabled={!isStreaming || !!cameraError}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md ${
                  isStreaming && !cameraError
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30 hover:scale-[1.02] cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Camera className="w-4 h-4" /> Take Photo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
