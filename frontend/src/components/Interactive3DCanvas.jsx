import React, { useEffect, useRef } from 'react';

export default function Interactive3DCanvas() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    // Generate 70 3D points
    const pointsCount = 70;
    const points = [];
    const focalLength = 350;
    const limit = 250; // boundary limit in 3D space

    for (let i = 0; i < pointsCount; i++) {
      points.push({
        x: (Math.random() - 0.5) * limit * 2,
        y: (Math.random() - 0.5) * limit * 2,
        z: (Math.random() - 0.5) * limit * 2,
        baseX: (Math.random() - 0.5) * 20, // minor random jitter speed
        baseY: (Math.random() - 0.5) * 20,
        size: Math.random() * 2 + 1
      });
    }

    // Handle mouse move
    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - width / 2;
      const y = e.clientY - rect.top - height / 2;
      mouseRef.current.targetX = x * 0.45;
      mouseRef.current.targetY = y * 0.45;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Track resize
    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    // Base rotation velocities
    let angleX = 0.0006;
    let angleY = 0.0009;

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse easing
      const mouse = mouseRef.current;
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      // Projection camera angles adjusted by mouse parallax
      const radX = angleX + mouse.y * 0.00003;
      const radY = angleY + mouse.x * 0.00003;

      const cosX = Math.cos(radX);
      const sinX = Math.sin(radX);
      const cosY = Math.cos(radY);
      const sinY = Math.sin(radY);

      // Rotate and project points
      const projected = [];
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];

        // Rotate Y
        let x1 = pt.x * cosY - pt.z * sinY;
        let z1 = pt.z * cosY + pt.x * sinY;

        // Rotate X
        let y2 = pt.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + pt.y * sinX;

        // Apply rotation back to points so they rotate continuously
        pt.x = x1;
        pt.y = y2;
        pt.z = z2;

        // Perspective projection calculation
        const scale = focalLength / (focalLength + z2);
        const projX = x1 * scale + width / 2 + mouse.x * 0.15;
        const projY = y2 * scale + height / 2 + mouse.y * 0.15;

        projected.push({
          x: projX,
          y: projY,
          z: z2,
          scale: scale,
          size: pt.size * scale
        });
      }

      // Draw connections (lines) between close points
      ctx.lineWidth = 0.55;
      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const p2 = projected[j];
          const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);

          // Only draw lines if they are close enough and not in front of focal length clip
          if (dist < 125 && p1.z > -focalLength && p2.z > -focalLength) {
            const alpha = (1 - dist / 125) * 0.16 * p1.scale * p2.scale;
            ctx.strokeStyle = `rgba(249, 115, 22, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes (points)
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        if (p.z > -focalLength) {
          const alpha = (p.z + limit) / (limit * 2) * 0.45 + 0.15;
          ctx.fillStyle = `rgba(249, 115, 22, ${alpha * p.scale * 0.75})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2);
          ctx.fill();

          // Add a subtle outer glow for closer nodes
          if (p.scale > 1.25) {
            ctx.fillStyle = `rgba(251, 146, 60, ${alpha * p.scale * 0.12})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      style={{ mixBlendMode: 'multiply', opacity: 0.85 }}
    />
  );
}
