'use client';

import { useEffect } from 'react';

declare global {
  interface Window {
    FinisherHeader?: new (config: any) => unknown;
    __finisherInitialized?: boolean;
  }
}

export default function FinisherInit() {
  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 40;

    const tryInit = () => {
      const target = document.querySelector('.app-finisher-bg');
      if (!target || !window.FinisherHeader) {
        attempts += 1;
        if (attempts >= maxAttempts) {
          console.warn('FinisherHeader init timeout: script or target missing.');
          clearInterval(timer);
        }
        return;
      }

      if (window.__finisherInitialized) {
        clearInterval(timer);
        return;
      }

      const existingCanvas = target.querySelector('#finisher-canvas');
      if (existingCanvas) {
        existingCanvas.remove();
      }

      new window.FinisherHeader({
        className: 'app-finisher-bg',
        count: 18,
        size: { min: 1300, max: 1500, pulse: 0 },
        speed: {
          x: { min: 0.2, max: 0.9 },
          y: { min: 0.2, max: 0.9 },
        },
        colors: {
          background: '#8f2035',
          particles: ['#f24458', '#5e1a27', '#c92d4b', '#9f3146', '#ff4d5f'],
        },
        blending: 'overlay',
        opacity: { center: 0.72, edge: 0.18 },
        skew: -2,
        shapes: ['c'],
      });

      window.__finisherInitialized = true;
      clearInterval(timer);
    };

    const timer = window.setInterval(tryInit, 150);
    tryInit();

    return () => {
      clearInterval(timer);
      window.__finisherInitialized = false;
    };
  }, []);

  return null;
}
