import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  colorBase: string;
  alpha: number;
  decay: number;
  glowColor: string;
}

export const AntigravityCursor: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const particles: Particle[] = [];
    const mouse = { x: -100, y: -100, active: false };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;

      // Spawn particles on movement
      createParticles(e.clientX, e.clientY, 3);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        mouse.x = touch.clientX;
        mouse.y = touch.clientY;
        mouse.active = true;
        createParticles(touch.clientX, touch.clientY, 3);
      }
    };

    const colors = [
      { base: "rgba(20, 184, 166, ", glow: "#14b8a6" },  // Teal
      { base: "rgba(99, 102, 241, ", glow: "#6366f1" },  // Indigo
      { base: "rgba(139, 92, 246, ", glow: "#8b5cf6" },  // Violet
      { base: "rgba(236, 72, 153, ", glow: "#ec4899" }   // Pink
    ];

    const createParticles = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const size = Math.random() * 4 + 2;
        const colorSet = colors[Math.floor(Math.random() * colors.length)];
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 2,
          vy: -Math.random() * 2 - 0.8, // Float upwards (antigravity!)
          size,
          colorBase: colorSet.base,
          glowColor: colorSet.glow,
          alpha: 1,
          decay: Math.random() * 0.02 + 0.015
        });
      }
    };

    // Ambient floating particles spawning from the bottom
    const spawnAmbient = () => {
      if (Math.random() < 0.1) {
        const x = Math.random() * width;
        const y = height + 10;
        const size = Math.random() * 3 + 1;
        const colorSet = colors[Math.floor(Math.random() * colors.length)];
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -Math.random() * 1.2 - 0.3, // Slowly floating up
          size,
          colorBase: colorSet.base,
          glowColor: colorSet.glow,
          alpha: Math.random() * 0.6 + 0.4,
          decay: Math.random() * 0.008 + 0.004
        });
      }
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      spawnAmbient();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy; // Anti-gravity: moves up
        p.alpha -= p.decay;

        if (p.alpha <= 0 || p.y < -10) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        
        // Soft glowing particle effect
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.glowColor;
        ctx.fillStyle = `${p.colorBase}${p.alpha})`;
        ctx.fill();
        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50"
      style={{ mixBlendMode: "screen" }}
    />
  );
};
