'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  SwitchCamera,
  Trash2,
  X,
} from 'lucide-react';

interface PhotoCaptureFieldProps {
  label: string;
  value: string;
  alt: string;
  onChange: (dataUrl: string) => void;
  onNotify: (message: string) => void;
  successMessage?: string;
}

type ModalMode = 'closed' | 'chooser' | 'requesting' | 'camera' | 'preview' | 'error';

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
        compressImageSource(img, img.naturalWidth || img.width, img.naturalHeight || img.height)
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

export default function PhotoCaptureField({
  label,
  value,
  alt,
  onChange,
  onNotify,
  successMessage = 'Photo selected. Save the form to keep it.',
}: PhotoCaptureFieldProps) {
  const [modalMode, setModalMode] = useState<ModalMode>('closed');
  const [processing, setProcessing] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied' | 'unknown'>('unknown');
  const [cameraError, setCameraError] = useState<string>('');
  const [capturedPreview, setCapturedPreview] = useState<string>('');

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

  // Attach live stream once the <video> element mounts in camera mode
  useEffect(() => {
    if (modalMode === 'camera' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {
        // Autoplay might wait briefly; muted + playsInline handles mobile browsers
      });
    }
  }, [modalMode]);

  // Cleanup camera tracks on unmount
  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  const checkCameraPermission = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      setPermissionState('unknown');
      return;
    }
    try {
      const status = await navigator.permissions.query({
        name: 'camera' as PermissionName,
      });
      setPermissionState(
        status.state === 'granted' || status.state === 'denied' || status.state === 'prompt'
          ? status.state
          : 'unknown'
      );
    } catch {
      setPermissionState('unknown');
    }
  }, []);

  const openChooser = useCallback(() => {
    setCameraError('');
    setCapturedPreview('');
    void checkCameraPermission();
    setModalMode('chooser');
  }, [checkCameraPermission]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setCameraError('');
      setModalMode('requesting');

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError('Live camera preview is not supported in this browser. You can use your device camera or choose from gallery.');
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
        setPermissionState('granted');
        setModalMode('camera');
      } catch (err) {
        const errName = err instanceof DOMException ? err.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError'
        ) {
          setPermissionState('denied');
          setCameraError(
            'Camera permission was denied or blocked. Allow camera access in your browser settings, or upload a photo from your gallery.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setCameraError(
            'No camera was detected on this device. Please upload a photo from your gallery.'
          );
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setCameraError(
            'Camera is currently busy or in use by another app. Close other camera apps and try again, or upload from gallery.'
          );
        } else {
          setCameraError(
            'Could not open the live camera. Try using your device camera button or upload from gallery.'
          );
        }
        setModalMode('error');
      }
    },
    [stopStream]
  );

  const handleFlipCamera = useCallback(() => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    void startCamera(next);
  }, [facingMode, startCamera]);

  const handleCaptureFrame = useCallback(async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      onNotify('Camera is still loading. Please try again.');
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await compressImageSource(video, video.videoWidth, video.videoHeight);
      stopStream();
      setCapturedPreview(dataUrl);
      setModalMode('preview');
    } catch {
      onNotify('Could not capture photo. Please try again.');
    } finally {
      setProcessing(false);
    }
  }, [onNotify, stopStream]);

  const handleUseCapturedPhoto = useCallback(() => {
    if (!capturedPreview) return;
    onChange(capturedPreview);
    onNotify(successMessage);
    closeModal();
  }, [capturedPreview, closeModal, onChange, onNotify, successMessage]);

  const handleFileChange = useCallback(
    async (file?: File) => {
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        onNotify('Please select an image file.');
        return;
      }
      setProcessing(true);
      try {
        const dataUrl = await compressFile(file);
        onChange(dataUrl);
        onNotify(successMessage);
        closeModal();
      } catch {
        onNotify('Could not process photo. Try a smaller image.');
      } finally {
        setProcessing(false);
      }
    },
    [closeModal, onChange, onNotify, successMessage]
  );

  const isLiveCameraOpen = modalMode === 'camera' || modalMode === 'preview';

  return (
    <div>
      <label className="block text-[14.5px] font-normal text-[#3C4043] mb-1.5">
        {label}
      </label>

      {!value ? (
        <button
          type="button"
          disabled={processing}
          onClick={openChooser}
          aria-label={`Add ${label}`}
          className="w-full h-[76px] bg-white border border-[#C4C7CC] hover:border-[#80868B] active:bg-[#F5F6F7] rounded-[4px] flex items-center justify-center transition-colors disabled:opacity-60 cursor-pointer"
        >
          {processing ? (
            <Loader2 className="w-6 h-6 text-[#5F6368] animate-spin" />
          ) : (
            <Camera className="w-[28px] h-[28px] text-[#5F6368] fill-[#5F6368] stroke-white stroke-[1.5]" />
          )}
        </button>
      ) : (
        <div className="relative w-full h-[168px] bg-[#FAFAFA] border border-[#C4C7CC] rounded-[4px] overflow-hidden group">
          <button
            type="button"
            onClick={openChooser}
            aria-label={`Replace ${label}`}
            className="w-full h-full block cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value}
              alt={alt}
              className="w-full h-full object-contain bg-[#F8F9FA]"
            />
          </button>

          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={openChooser}
              aria-label={`Change ${label}`}
              className="w-9 h-9 rounded-full bg-white/95 border border-[#DADCE0] text-[#3C4043] hover:text-[#2B73C7] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={`Remove ${label}`}
              className="w-9 h-9 rounded-full bg-white/95 border border-[#DADCE0] text-[#D93025] hover:bg-[#FCE8E6] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hidden inputs for Gallery upload & OS camera fallback */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        aria-label={`Upload ${label} from gallery`}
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
        aria-label={`Take ${label} with device camera`}
        className="sr-only"
        onChange={(e) => {
          void handleFileChange(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      <AnimatePresence>
        {modalMode !== 'closed' && !isLiveCameraOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={closeModal}
              className="absolute inset-0 bg-black/45"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`${label} options`}
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 28 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative w-full sm:max-w-[380px] bg-white rounded-t-[16px] sm:rounded-[12px] shadow-xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8EAED]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#EBF3FC] text-[#2B73C7] flex items-center justify-center shrink-0">
                    <Camera className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-medium text-[#202124] truncate">
                      {label}
                    </h3>
                    <p className="text-[12.5px] text-[#5F6368]">
                      {modalMode === 'requesting'
                        ? 'Requesting camera permission...'
                        : 'Take a photo or choose from gallery'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close photo options"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-[#5F6368] hover:bg-[#F1F3F4] transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-2.5">
                {modalMode === 'requesting' && (
                  <div className="py-6 flex flex-col items-center justify-center text-center gap-3">
                    <Loader2 className="w-8 h-8 text-[#2B73C7] animate-spin" />
                    <p className="text-[14px] text-[#3C4043] font-medium">
                      Allow camera permission to click photo
                    </p>
                    <p className="text-[12.5px] text-[#5F6368] max-w-[260px]">
                      Tap &ldquo;Allow&rdquo; when your browser asks for camera access.
                    </p>
                  </div>
                )}

                {modalMode === 'error' && (
                  <div className="p-3.5 rounded-[8px] bg-[#FCE8E6] border border-[#FAD2CF] flex items-start gap-2.5">
                    <AlertCircle className="w-5 h-5 text-[#D93025] shrink-0 mt-0.5" />
                    <p className="text-[13px] text-[#A50E0E] leading-relaxed">
                      {cameraError}
                    </p>
                  </div>
                )}

                {modalMode !== 'requesting' && (
                  <>
                    {permissionState === 'denied' && modalMode === 'chooser' && (
                      <div className="px-3.5 py-2.5 rounded-[8px] bg-[#FEF7E0] border border-[#FDE293] text-[12.5px] text-[#8D5B00]">
                        Camera access is blocked in browser settings. You can still use Device Camera or upload from Gallery.
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => void startCamera(facingMode)}
                      className="w-full min-h-[60px] px-4 py-3 rounded-[8px] border border-[#DADCE0] hover:border-[#2B73C7] hover:bg-[#F5F9FF] flex items-center gap-3.5 text-left transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#2B73C7] text-white flex items-center justify-center shrink-0">
                        <Camera className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-medium text-[#202124]">
                          {modalMode === 'error' ? 'Retry Camera Permission' : 'Take Photo (Camera)'}
                        </div>
                        <div className="text-[12.5px] text-[#5F6368]">
                          {permissionState === 'granted'
                            ? 'Open camera and click a photo'
                            : 'Ask camera permission and click photo'}
                        </div>
                      </div>
                    </button>

                    {modalMode === 'error' && (
                      <button
                        type="button"
                        disabled={processing}
                        onClick={() => nativeCameraInputRef.current?.click()}
                        className="w-full min-h-[54px] px-4 py-2.5 rounded-[8px] border border-[#DADCE0] hover:bg-[#F8F9FA] flex items-center gap-3.5 text-left transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-full bg-[#F1F3F4] text-[#3C4043] flex items-center justify-center shrink-0">
                          <Camera className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14.5px] font-medium text-[#202124]">
                            Open Device Camera
                          </div>
                          <div className="text-[12.5px] text-[#5F6368]">
                            Capture using your phone&apos;s camera app
                          </div>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={processing}
                      onClick={() => galleryInputRef.current?.click()}
                      className="w-full min-h-[60px] px-4 py-3 rounded-[8px] border border-[#DADCE0] hover:border-[#2B73C7] hover:bg-[#F5F9FF] flex items-center gap-3.5 text-left transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#F1F3F4] text-[#3C4043] flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-medium text-[#202124]">
                          Upload from Gallery
                        </div>
                        <div className="text-[12.5px] text-[#5F6368]">
                          Choose an existing photo from your phone
                        </div>
                      </div>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={closeModal}
                  className="w-full h-[46px] mt-1 rounded-[8px] text-[14.5px] font-medium text-[#5F6368] hover:bg-[#F1F3F4] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Full-screen live camera viewfinder & capture preview */}
        {isLiveCameraOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Camera capture for ${label}`}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            {/* Top controls */}
            <div className="h-[58px] px-4 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent text-white shrink-0 z-10">
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close camera"
                className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
              <span className="text-[15px] font-medium tracking-wide">{label}</span>
              {modalMode === 'camera' ? (
                <button
                  type="button"
                  onClick={handleFlipCamera}
                  aria-label="Switch camera"
                  className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <SwitchCamera className="w-5 h-5" />
                </button>
              ) : (
                <div className="w-10 h-10" />
              )}
            </div>

            {/* Viewfinder or captured image */}
            <div className="flex-1 relative flex items-center justify-center overflow-hidden bg-black">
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

            {/* Bottom shutter / confirm bar */}
            <div className="px-6 py-6 bg-black/90 flex items-center justify-around shrink-0">
              {modalMode === 'camera' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      closeModal();
                      galleryInputRef.current?.click();
                    }}
                    aria-label="Upload from gallery instead"
                    className="w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => void handleCaptureFrame()}
                    aria-label="Click photo"
                    className="w-[72px] h-[72px] rounded-full border-4 border-white flex items-center justify-center p-1 active:scale-95 transition-transform disabled:opacity-50 cursor-pointer"
                  >
                    <span className="w-full h-full rounded-full bg-white block" />
                  </button>

                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    aria-label="Flip camera"
                    className="w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    className="h-[48px] px-6 rounded-full bg-white/15 text-white text-[15px] font-medium flex items-center gap-2 hover:bg-white/25 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleUseCapturedPhoto}
                    className="h-[48px] px-7 rounded-full bg-[#2B73C7] text-white text-[15px] font-medium flex items-center gap-2 hover:bg-[#2361AA] transition-colors cursor-pointer"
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
