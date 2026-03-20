'use client';

import { useRef, useEffect, useState } from 'react';

export function ScrollVideo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!video || !canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    function drawFrame() {
      if (!ctx || !video || !canvas) return;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    video.addEventListener('loadeddata', () => {
      setIsReady(true);
      drawFrame();
    });

    function onScroll() {
      if (!video || !container) return;

      const rect = container.getBoundingClientRect();
      const scrollHeight = container.scrollHeight - window.innerHeight;
      const scrollProgress = Math.max(0, Math.min(1, -rect.top / scrollHeight));

      video.currentTime = scrollProgress * (video.duration || 0);
      requestAnimationFrame(drawFrame);
    }

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  // Reduced motion fallback (SSR-safe)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  useEffect(() => {
    setPrefersReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  if (prefersReducedMotion) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-blue-950">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-white mb-4">GastroGuide AI</h1>
          <p className="text-xl text-blue-200">AI-Powered Gastric Cancer Clinical Guidelines</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="scroll-video-container">
      <div className="scroll-video-sticky">
        <video
          ref={videoRef}
          src="/videos/dna-animation.mp4"
          muted
          playsInline
          preload="auto"
          className="hidden"
        />
        <canvas
          ref={canvasRef}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${isReady ? 'opacity-100' : 'opacity-0'}`}
        />
        {!isReady && (
          <div className="absolute inset-0 bg-gray-950 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
