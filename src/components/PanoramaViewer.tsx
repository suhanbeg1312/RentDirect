import { useCallback, useEffect, useId, useRef, useState } from 'react';
import 'pannellum/build/pannellum.js';
import {
  Compass,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PanoramaScene } from '../shared/types.ts';

interface PannellumViewerInstance {
  destroy: () => void;
  setHfov: (hfov: number) => void;
  getHfov: () => number;
  setPitch: (pitch: number) => void;
  setYaw: (yaw: number) => void;
  getYaw: () => number;
  toggleFullscreen: () => void;
  on: (event: string, cb: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    pannellum?: {
      viewer: (
        container: HTMLElement | string,
        config: Record<string, unknown>,
      ) => PannellumViewerInstance;
    };
  }
}

interface PanoramaViewerProps {
  scenes: PanoramaScene[];
  propertyName: string;
}

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export function PanoramaViewer({ scenes, propertyName }: PanoramaViewerProps) {
  const viewerId = useId().replace(/:/g, '_');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const pnlmContainerRef = useRef<HTMLDivElement | null>(null);
  const pnlmInstanceRef = useRef<PannellumViewerInstance | null>(null);

  // Canvas 360 fallback refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startYaw: 0,
    startPitch: 0,
  });

  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [useCanvasEngine, setUseCanvasEngine] = useState<boolean>(true);
  const [yawDeg, setYawDeg] = useState(0);
  const [pitchPct, setPitchPct] = useState(0);
  const [zoomScale, setZoomScale] = useState(1.18);
  const [autoRotate, setAutoRotate] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const activeScene = scenes[activeSceneIndex] || scenes[0];

  useEffect(() => {
    setActiveSceneIndex(0);
  }, [propertyName, scenes.length]);

  // Initialize Pannellum when WebGL engine is selected
  useEffect(() => {
    if (!activeScene || useCanvasEngine || !pnlmContainerRef.current) return;

    if (!window.pannellum || !hasWebGLSupport()) {
      setUseCanvasEngine(true);
      return;
    }

    let cancelled = false;
    let loaded = false;

    try {
      if (pnlmInstanceRef.current) {
        pnlmInstanceRef.current.destroy();
        pnlmInstanceRef.current = null;
      }

      const viewer = window.pannellum.viewer(pnlmContainerRef.current, {
        type: 'equirectangular',
        panorama: activeScene.imageUrl,
        autoLoad: true,
        autoRotate: autoRotate ? -2 : 0,
        showControls: false,
        compass: true,
        hfov: 95,
        minHfov: 45,
        maxHfov: 120,
        pitch: 0,
        yaw: 0,
      });

      pnlmInstanceRef.current = viewer;

      viewer.on('load', () => {
        loaded = true;
      });

      viewer.on('error', () => {
        if (!cancelled) {
          setUseCanvasEngine(true);
        }
      });

      // Safety net: if WebGL texture fails silently or stalls, switch to Canvas 360 engine
      const timer = window.setTimeout(() => {
        if (!cancelled && !loaded) {
          setUseCanvasEngine(true);
        }
      }, 3500);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
        if (pnlmInstanceRef.current) {
          try {
            pnlmInstanceRef.current.destroy();
          } catch {
            // ignore cleanup errors
          }
          pnlmInstanceRef.current = null;
        }
      };
    } catch {
      setUseCanvasEngine(true);
    }
  }, [activeScene, autoRotate, useCanvasEngine]);

  // Load image for Canvas 360 engine
  useEffect(() => {
    if (!activeScene) return;
    setImageLoaded(false);
    setImageError(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImageLoaded(true);
    };
    img.onerror = () => {
      setImageError(true);
    };
    img.src = activeScene.imageUrl;
  }, [activeScene]);

  // Render Canvas 360 seamless cylindrical projection
  const drawCanvasFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imageLoaded) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(320, Math.round(rect.width * dpr));
    const targetH = Math.max(240, Math.round(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Seamless 360 horizontal wraparound drawing
    const drawHeight = canvas.height * zoomScale;
    const aspect = img.width / img.height;
    const drawWidth = Math.max(canvas.width * 1.8, drawHeight * aspect);

    const normalizedYaw = ((yawDeg % 360) + 360) % 360;
    const offsetX = -((normalizedYaw / 360) * drawWidth);

    const maxPanY = Math.max(0, (drawHeight - canvas.height) / 2);
    const offsetY = -maxPanY + (pitchPct / 100) * maxPanY;

    // Draw seamlessly wrapped tiles (alternating horizontal mirror prevents hard seam edges)
    let tileIndex = Math.floor(-offsetX / drawWidth) - 1;
    let x = offsetX + tileIndex * drawWidth;
    while (x < canvas.width) {
      if (x + drawWidth > 0) {
        const mirror = Math.abs(tileIndex) % 2 === 1;
        if (mirror) {
          ctx.save();
          ctx.translate(x + drawWidth, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(img, 0, offsetY, drawWidth, drawHeight);
          ctx.restore();
        } else {
          ctx.drawImage(img, x, offsetY, drawWidth, drawHeight);
        }
      }
      tileIndex += 1;
      x += drawWidth;
    }
  }, [imageLoaded, pitchPct, yawDeg, zoomScale]);

  useEffect(() => {
    if (!useCanvasEngine) return;
    drawCanvasFrame();
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      drawCanvasFrame();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [drawCanvasFrame, useCanvasEngine]);

  // Gentle auto-pan animation when enabled in Canvas 360 mode
  useEffect(() => {
    if (!useCanvasEngine || !autoRotate || !imageLoaded) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!dragRef.current.active) {
        setYawDeg((prev) => (prev + dt * 10) % 360);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoRotate, imageLoaded, useCanvasEngine]);

  if (!scenes || scenes.length === 0) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center">
        <Compass className="w-8 h-8 text-slate-400 mx-auto mb-3" strokeWidth={1.5} />
        <h3 className="text-base font-semibold text-slate-900">
          No 360° Virtual Tour Uploaded
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          The property owner has not uploaded equirectangular 360° panorama
          imagery for {propertyName} yet. Standard property photographs are
          shown above.
        </p>
      </div>
    );
  }

  const handleZoom = (delta: number) => {
    if (!useCanvasEngine && pnlmInstanceRef.current) {
      const current = pnlmInstanceRef.current.getHfov();
      pnlmInstanceRef.current.setHfov(Math.max(45, Math.min(120, current + delta)));
      return;
    }
    setZoomScale((prev) =>
      Math.max(1.0, Math.min(2.2, prev + (delta < 0 ? 0.18 : -0.18))),
    );
  };

  const handleReset = () => {
    if (!useCanvasEngine && pnlmInstanceRef.current) {
      pnlmInstanceRef.current.setPitch(0);
      pnlmInstanceRef.current.setYaw(0);
      pnlmInstanceRef.current.setHfov(95);
      return;
    }
    setYawDeg(0);
    setPitchPct(0);
    setZoomScale(1.15);
  };

  const handleFullscreen = () => {
    if (!useCanvasEngine && pnlmInstanceRef.current) {
      pnlmInstanceRef.current.toggleFullscreen();
      return;
    }
    if (!wrapperRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void wrapperRef.current.requestFullscreen?.();
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yawDeg,
      startPitch: pitchPct,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setYawDeg((dragRef.current.startYaw - dx * 0.22 + 360) % 360);
    setPitchPct(Math.max(-90, Math.min(90, dragRef.current.startPitch + dy * 0.35)));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="space-y-3" id="virtual-tour-section">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            360° Panorama Tour
          </h3>
          <p className="text-xs text-slate-500">
            {activeScene?.isSampleDemo
              ? 'Sample 360° panoramic room tour — drag to pan 360° and zoom (photo panorama viewer, not a full 3D model).'
              : 'Owner-provided 360° panorama — drag to pan 360° and zoom (photo panorama viewer, not a full 3D model).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scenes.length > 1 && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {scenes.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActiveSceneIndex(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    idx === activeSceneIndex
                      ? 'bg-[#29101b] text-[#fff6f8] border border-[#5e2239] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {scene.title}
                </button>
              ))}
            </div>
          )}

          {hasWebGLSupport() && (
            <button
              type="button"
              onClick={() => setUseCanvasEngine((prev) => !prev)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {useCanvasEngine ? 'Try WebGL Sphere' : 'Use Smooth 360° Pan'}
            </button>
          )}
        </div>
      </div>

      <div
        ref={wrapperRef}
        className="relative border border-slate-200 rounded-xl overflow-hidden bg-[#0d0609] select-none"
      >
        {!useCanvasEngine ? (
          <div
            id={`pano-${viewerId}`}
            ref={pnlmContainerRef}
            className="w-full h-[360px] sm:h-[440px]"
          />
        ) : imageError ? (
          <div className="h-[360px] sm:h-[440px] flex flex-col items-center justify-center text-[#d8bec8] p-6 text-center">
            <Compass className="w-8 h-8 text-[#a48490] mb-2" />
            <p className="text-sm font-medium">
              Unable to load panorama image for this scene.
            </p>
          </div>
        ) : (
          <div className="relative w-full h-[360px] sm:h-[440px]">
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onWheel={(e) => {
                e.preventDefault();
                handleZoom(e.deltaY > 0 ? 15 : -15);
              }}
              className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
            />
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0d0609] text-xs text-[#d8bec8]">
                Loading 360° scene...
              </div>
            )}
          </div>
        )}

        {/* Top Scene Label + Yaw Readout */}
        <div className="absolute top-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#080305]/80 text-[#fff6f8] border border-white/10 text-xs font-medium pointer-events-none">
          <span>{activeScene.title}</span>
          {useCanvasEngine && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#f7b9cc]">
                {Math.round(yawDeg)}°
              </span>
            </>
          )}
        </div>

        {/* Drag Hint */}
        <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-md bg-[#080305]/75 text-[#ecd8df] text-xs pointer-events-none hidden sm:block">
          Drag horizontally to look around 360°
        </div>

        {/* Viewer Controls */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 bg-[#080305]/85 backdrop-blur-sm p-1.5 rounded-lg border border-white/10">
          <button
            type="button"
            onClick={() => setAutoRotate((prev) => !prev)}
            aria-label={autoRotate ? 'Pause auto-pan' : 'Start auto-pan'}
            title={autoRotate ? 'Pause auto-pan' : 'Auto-pan 360°'}
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            {autoRotate ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-15)}
            aria-label="Zoom in panorama"
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(15)}
            aria-label="Zoom out panorama"
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset camera view"
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label="Toggle fullscreen"
            className="p-2 text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
