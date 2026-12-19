'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Camera,
  Check,
  Crosshair,
  Image as ImageIcon,
  Loader2,
  MapPin,
  RotateCcw,
  SwitchCamera,
  Trash2,
  X,
} from 'lucide-react';

interface PhotoVerificationBlockProps {
  gpsValue: string;
  locationLabel?: string;
  onGpsChange: (coords: string, label?: string) => void;
  photoLabel: string;
  photoValue: string;
  photoAlt: string;
  onPhotoChange: (dataUrl: string) => void;
  onNotify: (message: string) => void;
  requiredGps?: boolean;
  requiredPhoto?: boolean;
}

type CameraModalState = 'closed' | 'requesting' | 'camera' | 'preview' | 'error';

const MAX_DIMENSION = 900;
const MAX_DATA_URL_LENGTH = 180_000;

async function compressImageSource(
  source: CanvasImageSource,
  width: number,
  height: number
): Promise<string> {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const scale = Math.min(1, MAX_DIMENSION / Math.max(safeW, safeH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(safeW * scale));
  canvas.height = Math.max(1, Math.round(safeH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  let data = canvas.toDataURL('image/jpeg', 0.72);
  if (data.length > MAX_DATA_URL_LENGTH) {
    data = canvas.toDataURL('image/jpeg', 0.48);
  }
  if (data.length > MAX_DATA_URL_LENGTH) {
    data = canvas.toDataURL('image/jpeg', 0.32);
  }
  if (data.length > MAX_DATA_URL_LENGTH) {
    throw new Error('Image too large');
  }
  return data;
}

async function compressFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<string>((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => {
        compressImageSource(
          img,
          img.naturalWidth || img.width,
          img.naturalHeight || img.height
        )
          .then(resolve)
          .catch(reject);
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function PhotoVerificationBlock({
  gpsValue,
  locationLabel,
  onGpsChange,
  photoLabel,
  photoValue,
  photoAlt,
  onPhotoChange,
  onNotify,
  requiredGps = true,
  requiredPhoto = true,
}: PhotoVerificationBlockProps) {
  const [locating, setLocating] = useState(false);
  const [modalMode, setModalMode] = useState<CameraModalState>('closed');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState('');
  const [capturedPreview, setCapturedPreview] = useState('');
  const [processing, setProcessing] = useState(false);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closeModal = useCallback(() => {
    stopStream();
    setCapturedPreview('');
    setCameraError('');
    setModalMode('closed');
  }, [stopStream]);

  useEffect(() => {
    if (modalMode === 'camera' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [modalMode]);

  useEffect(() => {
    return () => stopStream();
  }, [stopStream]);

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      onNotify('Location unavailable on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        onGpsChange(`${lat}, ${lng}`, locationLabel || 'Current GPS Location');
        setLocating(false);
        onNotify('Current GPS location captured.');
      },
      () => {
        setLocating(false);
        onNotify('Location permission denied or timed out.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setCameraError('');
      setModalMode('requesting');

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          'Live camera is not supported in this browser. Use device camera or gallery.'
        );
        setModalMode('error');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
        streamRef.current = stream;
        setFacingMode(mode);
        setModalMode('camera');
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError'
        ) {
          setCameraError(
            'Camera permission was denied. Allow access in browser settings or upload from gallery.'
          );
        } else {
          setCameraError(
            'Could not open live camera. Try device camera or upload from gallery.'
          );
        }
        setModalMode('error');
      }
    },
    [stopStream]
  );

  const handleCaptureFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      onNotify('Camera is still loading. Please try again.');
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await compressImageSource(
        video,
        video.videoWidth,
        video.videoHeight
      );
      stopStream();
      setCapturedPreview(dataUrl);
      setModalMode('preview');
    } catch {
      onNotify('Could not capture photo. Please try again.');
    } finally {
      setProcessing(false);
    }
  }, [onNotify, stopStream]);

  const handleFileChange = useCallback(
    async (file?: File) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        onNotify('Please select a valid image file.');
        return;
      }
      setProcessing(true);
      try {
        const dataUrl = await compressFile(file);
        onPhotoChange(dataUrl);
        onNotify('Photo attached.');
        closeModal();
      } catch {
        onNotify('Could not process photo. Try a smaller image.');
      } finally {
        setProcessing(false);
      }
    },
    [closeModal, onNotify, onPhotoChange]
  );

  return (
    <div className="space-y-4">
      {/* Capture Current Location */}
      <div>
        <label className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#0A2E6E] mb-2">
          <MapPin className="w-4 h-4 text-[#0A2E6E]" />
          <span>Capture Current Location</span>
          {requiredGps && <span className="text-[#DC2626]">*</span>}
        </label>
        <div className="px-3 py-2.5 rounded-xl bg-white border border-[#DCE6F5] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 fill-current" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-[#0A2E6E] truncate">
              {locationLabel || (gpsValue ? 'Location Captured' : 'Tap Capture for GPS')}
            </p>
            <p className="text-[11.5px] text-[#52698E] tabular-nums truncate">
              {gpsValue ? `Lat/Long: ${gpsValue}` : 'Waiting for GPS coordinates'}
            </p>
          </div>
          <button
            type="button"
            disabled={locating}
            onClick={handleCaptureLocation}
            className="h-9 px-3 rounded-lg bg-[#EAF2FF] hover:bg-[#DCEAFF] border border-[#CFE0FF] text-[12.5px] font-semibold text-[#0B6EF3] flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>Capture</span>
          </button>
        </div>
      </div>

      {/* Take / Upload Photo */}
      <div>
        <label className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#0A2E6E] mb-2">
          <ImageIcon className="w-4 h-4 text-[#0A2E6E]" />
          <span>{photoLabel}</span>
          {requiredPhoto && <span className="text-[#DC2626]">*</span>}
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={processing}
            onClick={() => void startCamera(facingMode)}
            className="min-h-[82px] px-3 py-3 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DCE6F5] hover:border-[#0B6EF3]/50 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer disabled:opacity-60"
          >
            <div className="w-9 h-9 rounded-lg bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <span className="text-[13.5px] font-bold text-[#0A2E6E]">
              Take Photo
            </span>
            <span className="text-[11px] text-[#52698E]">Open Camera</span>
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[82px] px-3 py-3 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DCE6F5] hover:border-[#0B6EF3]/50 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer disabled:opacity-60"
          >
            <div className="w-9 h-9 rounded-lg bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <span className="text-[13.5px] font-bold text-[#0A2E6E]">
              Upload from Gallery
            </span>
            <span className="text-[11px] text-[#52698E]">Choose Photo</span>
          </button>
        </div>
      </div>

      {/* Photo Preview */}
      <div>
        <p className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#0A2E6E] mb-2">
          <ImageIcon className="w-4 h-4 text-[#0A2E6E]" />
          <span>Photo Preview</span>
        </p>

        {!photoValue ? (
          <div className="w-full h-[148px] rounded-2xl border-2 border-dashed border-[#CBD8EC] bg-[#F8FAFD] flex flex-col items-center justify-center gap-2 text-[#7A8FA8]">
            {processing ? (
              <Loader2 className="w-8 h-8 animate-spin text-[#0B6EF3]" />
            ) : (
              <ImageIcon className="w-10 h-10 stroke-[1.5]" />
            )}
            <span className="text-[13px] font-medium">
              {processing ? 'Processing photo...' : 'No photo selected'}
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="relative w-full h-[176px] rounded-2xl overflow-hidden border border-[#DCE6F5] bg-[#F2F6FC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoValue}
                alt={photoAlt}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => onPhotoChange('')}
                aria-label="Remove photo"
                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#0A2E6E]/80 hover:bg-[#0A2E6E] text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="h-[44px] rounded-xl bg-[#EAF2FF] hover:bg-[#DCEAFF] border border-[#CFE0FF] text-[13.5px] font-bold text-[#0A2E6E] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-[#0B6EF3]" />
                <span>Retake</span>
              </button>
              <button
                type="button"
                onClick={() => onPhotoChange('')}
                className="h-[44px] rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] border border-[#FCA5A5]/60 text-[13.5px] font-bold text-[#DC2626] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Photo</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hidden inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void handleFileChange(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          void handleFileChange(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Camera / Error Modals */}
      <AnimatePresence>
        {(modalMode === 'requesting' || modalMode === 'error') && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-black/45"
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              className="relative w-full sm:max-w-[380px] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 space-y-4"
            >
              {modalMode === 'requesting' ? (
                <div className="py-6 flex flex-col items-center text-center gap-3">
                  <Loader2 className="w-8 h-8 text-[#0B6EF3] animate-spin" />
                  <p className="text-[15px] font-bold text-[#0A2E6E]">
                    Requesting camera access...
                  </p>
                  <p className="text-[13px] text-[#52698E]">
                    Tap &ldquo;Allow&rdquo; when your browser prompts for camera permission.
                  </p>
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
                    <p className="text-[13px] text-[#991B1B] leading-relaxed">
                      {cameraError}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => nativeCameraInputRef.current?.click()}
                      className="w-full h-11 rounded-xl bg-[#0B357A] text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Open Device Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="w-full h-11 rounded-xl bg-[#EAF2FF] text-[#0A2E6E] text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ImageIcon className="w-4 h-4" />
                      Choose from Gallery
                    </button>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="w-full h-10 rounded-xl text-[#52698E] text-[14px] font-medium hover:bg-[#F1F5F9] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}

        {(modalMode === 'camera' || modalMode === 'preview') && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            <div className="h-[58px] px-4 flex items-center justify-between text-white shrink-0">
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close camera"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
              <span className="text-[15px] font-semibold">{photoLabel}</span>
              <button
                type="button"
                onClick={() =>
                  void startCamera(
                    facingMode === 'environment' ? 'user' : 'environment'
                  )
                }
                aria-label="Switch camera"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
              >
                <SwitchCamera className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 relative flex items-center justify-center overflow-hidden">
              {modalMode === 'camera' ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-contain ${
                    facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={capturedPreview}
                  alt="Captured preview"
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div className="px-6 py-6 bg-black/90 flex items-center justify-around shrink-0">
              {modalMode === 'camera' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      galleryInputRef.current?.click();
                    }}
                    className="w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => void handleCaptureFrame()}
                    aria-label="Take photo"
                    className="w-[72px] h-[72px] rounded-full border-4 border-white flex items-center justify-center p-1 cursor-pointer"
                  >
                    <span className="w-full h-full rounded-full bg-white block" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void startCamera(
                        facingMode === 'environment' ? 'user' : 'environment'
                      )
                    }
                    className="w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    className="h-12 px-6 rounded-full bg-white/15 text-white text-[14.5px] font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (capturedPreview) {
                        onPhotoChange(capturedPreview);
                        onNotify('Photo captured.');
                        closeModal();
                      }
                    }}
                    className="h-12 px-7 rounded-full bg-[#0B6EF3] text-white text-[14.5px] font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-5 h-5" />
                    Use Photo
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
