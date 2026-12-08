'use client';

import React, { useEffect, useState } from 'react';
import { motion, useSpring } from 'framer-motion';

export const LusionCursor: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  const mouseX = useSpring(0, { stiffness: 600, damping: 30 });
  const mouseY = useSpring(0, { stiffness: 600, damping: 30 });
  const ringX = useSpring(0, { stiffness: 240, damping: 22 });
  const ringY = useSpring(0, { stiffness: 240, damping: 22 });

  useEffect(() => {
    if (typeof window === 'undefined' || window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      ringX.set(e.clientX);
      ringY.set(e.clientY);
      setCoords({ x: e.clientX, y: e.clientY });
      if (!isVisible) setIsVisible(true);
    };

    const handleMouseDown = () => setIsClicked(true);
    const handleMouseUp = () => setIsClicked(false);
    const handleMouseLeave = () => setIsVisible(false);

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest('button') ||
        target.closest('a') ||
        target.closest('canvas') ||
        target.closest('.interactive-cursor')
      ) {
        setIsHovered(true);
      } else {
        setIsHovered(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isVisible, mouseX, mouseY, ringX, ringY]);

  if (!isVisible) return null;

  return (
    <div style={{ pointerEvents: 'none', position: 'fixed', inset: 0, zIndex: 99999 }}>
      {/* Futuristic Trailing Outer Ring / Crosshair Target */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
          width: isHovered ? 64 : 36,
          height: isHovered ? 64 : 36,
          borderRadius: isHovered ? '20%' : '50%',
          border: isHovered ? '1.5px solid #d4af37' : '1px solid rgba(212, 175, 55, 0.45)',
          backgroundColor: isHovered ? 'rgba(212, 175, 55, 0.12)' : 'transparent',
          backdropFilter: isHovered ? 'blur(4px)' : 'none',
          boxShadow: isHovered
            ? '0 0 25px rgba(212, 175, 55, 0.5), inset 0 0 15px rgba(212, 175, 55, 0.3)'
            : '0 0 10px rgba(212, 175, 55, 0.15)',
          transition: 'width 0.25s ease, height 0.25s ease, border-radius 0.25s ease',
          scale: isClicked ? 0.8 : 1,
          rotate: isHovered ? 45 : 0,
        }}
      />

      {/* Futuristic 4 Corner Brackets (appears on hover) */}
      {isHovered && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            x: ringX,
            y: ringY,
            translateX: '-50%',
            translateY: '-50%',
            width: 76,
            height: 76,
            border: '1px dashed rgba(212, 175, 55, 0.6)',
            borderRadius: '50%',
            animation: 'spin 12s linear infinite',
          }}
        />
      )}

      {/* Central Snappy Dot */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          x: mouseX,
          y: mouseY,
          translateX: '-50%',
          translateY: '-50%',
          width: isHovered ? 6 : 8,
          height: isHovered ? 6 : 8,
          borderRadius: '50%',
          backgroundColor: isHovered ? '#f59e0b' : '#b45309',
          boxShadow: '0 0 10px rgba(245, 158, 11, 0.9)',
          scale: isClicked ? 1.6 : 1,
        }}
      />

      {/* Trailing Sci-Fi Telemetry Coordinates */}
      <motion.div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          x: mouseX,
          y: mouseY,
          translateX: 18,
          translateY: 18,
          fontFamily: 'monospace',
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: 1.2,
          color: '#b45309',
          opacity: 0.75,
          background: 'rgba(255, 255, 255, 0.7)',
          padding: '2px 6px',
          borderRadius: 4,
          border: '1px solid rgba(212, 175, 55, 0.3)',
          backdropFilter: 'blur(4px)',
          userSelect: 'none',
        }}
      >
        <span>[{coords.x} : {coords.y}]</span>
      </motion.div>
    </div>
  );
};
