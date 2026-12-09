import { useEffect, useRef } from 'react';

/**
 * Shared 3D perspective projection helper with clamped scale and depth ordering.
 */
function project3D(x, y, z, rotX, rotY, cx, cy, fov, scale) {
  const cyR = Math.cos(rotY);
  const syR = Math.sin(rotY);
  const cxR = Math.cos(rotX);
  const sxR = Math.sin(rotX);
  const x1 = x * cyR - z * syR;
  const z1 = x * syR + z * cyR;
  const y2 = y * cxR - z1 * sxR;
  const depth = y * sxR + z1 * cyR;
  const p = fov / Math.max(80, fov + depth);
  return { x: cx + x1 * scale * p, y: cy + y2 * scale * p, z: depth, p };
}

/**
 * Sequential IntersectionObserver scroll reveal that respects reduced-motion preferences.
 */
export function useScrollReveal(selector = '.spatial-reveal', depsKey = '') {
  useEffect(() => {
    const nodes = [...document.querySelectorAll(selector)];
    if (!nodes.length) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -3% 0px' }
    );
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [selector, depsKey]);
}

/**
 * Interactive 3D perspective signal lattice for the authentication showcase panel.
 * Respects reduced-motion preferences and cleans up observers on unmount.
 */
export function AuthLatticeScene({ register = false }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const nodes = [
      { label: 'GOALS', x: -120, y: -90, z: -45, active: !register },
      { label: 'SKILLS', x: 110, y: -75, z: 55, active: true },
      { label: 'TEAMS', x: 135, y: 42, z: -30, active: register },
      { label: 'PROJECTS', x: -10, y: 10, z: 0, core: true },
      { label: 'MENTORS', x: -125, y: 65, z: 45, active: false },
      { label: 'EVIDENCE', x: 18, y: 115, z: -50, active: true },
    ];
    const edges = [
      [0, 3], [1, 3], [2, 3], [4, 3], [5, 3],
      [0, 1], [1, 2], [2, 5], [5, 4], [4, 0],
    ];

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { x: 0, y: 0, tx: 0, ty: 0 };
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;

    const project = (node) => {
      const ry = motion.y * 0.24 + (register ? 0.14 : -0.1);
      const rx = -motion.x * 0.14 + 0.08;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const x1 = node.x * cosY - node.z * sinY;
      const z1 = node.x * sinY + node.z * cosY;
      const y2 = node.y * cosX - z1 * sinX;
      const depth = node.y * sinX + z1 * cosX;
      const perspective = 480 / (480 + depth);
      const scale = Math.min(width, height) / 340;
      return {
        x: width * 0.5 + x1 * scale * perspective,
        y: height * 0.52 + y2 * scale * perspective,
        depth,
        perspective,
      };
    };

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const projected = nodes.map(project);

      ctx.save();
      ctx.translate(width * 0.5, height * 0.52);
      ctx.scale(1, 0.36);
      [84, 132].forEach((radius, index) => {
        ctx.beginPath();
        ctx.arc(0, 0, (radius * Math.min(width, height)) / 340, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(126, 178, 227, ${0.2 - index * 0.06})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      ctx.restore();

      edges.forEach(([from, to], index) => {
        const a = projected[from];
        const b = projected[to];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = index < 5 ? 'rgba(104, 170, 240, 0.52)' : 'rgba(138, 174, 210, 0.22)';
        ctx.lineWidth = index < 5 ? 1.2 : 0.8;
        ctx.setLineDash(index >= 5 ? [3, 5] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      projected
        .map((point, index) => ({ point, node: nodes[index] }))
        .sort((a, b) => a.point.depth - b.point.depth)
        .forEach(({ point, node }) => {
          const r = (node.core ? 15 : node.active ? 9 : 7) * point.perspective;
          ctx.beginPath();
          ctx.arc(point.x, point.y, r + 5, 0, Math.PI * 2);
          ctx.strokeStyle = node.core ? 'rgba(128, 188, 255, 0.4)' : 'rgba(128, 188, 255, 0.2)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(point.x, point.y, r, 0, Math.PI * 2);
          ctx.fillStyle = node.core ? '#eef6ff' : node.active ? '#347ed4' : '#1b3d63';
          ctx.fill();
          ctx.strokeStyle = node.core ? '#ffffff' : '#8cbcff';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.font = '600 8px Inter, system-ui, sans-serif';
          ctx.fillStyle = node.core ? '#ffffff' : '#c6dcf1';
          ctx.fillText(node.label, point.x, point.y + r + 13);
        });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const animate = () => {
      motion.x += (motion.tx - motion.x) * 0.08;
      motion.y += (motion.ty - motion.y) * 0.08;
      draw();
      if (!reduced.matches && (Math.abs(motion.tx - motion.x) > 0.001 || Math.abs(motion.ty - motion.y) > 0.001)) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const onMove = (event) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      motion.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      motion.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const onLeave = () => {
      motion.tx = 0;
      motion.ty = 0;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    resize();

    return () => {
      observer.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [register]);

  return (
    <div className="auth-lattice" ref={hostRef} role="img" aria-label="Interactive 3D map of SkillMesh workspace signals">
      <canvas ref={canvasRef} />
      <span>SM / WORKSPACE TOPOLOGY</span>
    </div>
  );
}

/**
 * Interactive 3D team formation topology preview for TeamForge Studio.
 * Plots required skill anchors and highlights members of the selected arrangement.
 */
export function TeamForgeTopologyScene({ skills = [], selectedIds = [], memberLabels = {}, score = null }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const cleanSkills = (skills || []).map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean).slice(0, 6);
    const members = (selectedIds || []).slice(0, 8);
    const nodes = [
      ...cleanSkills.map((name, index, arr) => {
        const angle = (index / Math.max(arr.length, 1)) * Math.PI * 2 - Math.PI / 2;
        return {
          kind: 'skill',
          label: name,
          x: Math.cos(angle) * 124,
          y: Math.sin(angle) * 98,
          z: ((index % 2) - 0.5) * 44,
        };
      }),
      ...members.map((id, index, arr) => {
        const angle = (index / Math.max(arr.length, 1)) * Math.PI * 2 + 0.35;
        return {
          kind: 'member',
          label: memberLabels[id] || `Member ${index + 1}`,
          x: Math.cos(angle) * 60,
          y: Math.sin(angle) * 52,
          z: ((index % 3) - 1) * 32,
        };
      }),
    ];

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { x: 0, y: 0, tx: 0, ty: 0 };
    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;

    const project = (node) => {
      const ry = motion.y * 0.22;
      const rx = -motion.x * 0.14;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const x1 = node.x * cosY - node.z * sinY;
      const z1 = node.x * sinY + node.z * cosY;
      const y2 = node.y * cosX - z1 * sinX;
      const depth = node.y * sinX + z1 * cosX;
      const perspective = 520 / (520 + depth);
      const scale = Math.min(width, height) / 310;
      return {
        x: width * 0.5 + x1 * scale * perspective,
        y: height * 0.5 + y2 * scale * perspective,
        depth,
        perspective,
      };
    };

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.38);
      [75, 128].forEach((radius, index) => {
        ctx.beginPath();
        ctx.arc(0, 0, (radius * Math.min(width, height)) / 310, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(90, 163, 237, ${0.24 - index * 0.08})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      ctx.restore();

      const projected = nodes.map(project);
      const skillPts = projected.filter((_, index) => nodes[index].kind === 'skill');
      const memberPts = projected.filter((_, index) => nodes[index].kind === 'member');

      memberPts.forEach((mPt) => {
        skillPts.forEach((sPt) => {
          ctx.beginPath();
          ctx.moveTo(mPt.x, mPt.y);
          ctx.lineTo(sPt.x, sPt.y);
          ctx.strokeStyle = 'rgba(101, 169, 255, 0.22)';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        });
      });

      projected
        .map((point, index) => ({ point, node: nodes[index] }))
        .sort((a, b) => a.point.depth - b.point.depth)
        .forEach(({ point, node }) => {
          const isMember = node.kind === 'member';
          const radius = (isMember ? 8 : 6) * point.perspective;
          ctx.beginPath();
          ctx.arc(point.x, point.y, radius + 3.5, 0, Math.PI * 2);
          ctx.strokeStyle = isMember ? 'rgba(90, 163, 237, 0.45)' : 'rgba(168, 200, 230, 0.25)';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = isMember ? '#5aa3ed' : '#173b61';
          ctx.fill();
          ctx.strokeStyle = isMember ? '#e8f3ff' : '#84b6e8';
          ctx.lineWidth = 1;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.font = isMember ? '600 9px Inter, system-ui, sans-serif' : '500 8px Inter, system-ui, sans-serif';
          ctx.fillStyle = isMember ? '#ffffff' : '#b7d0e8';
          ctx.fillText(node.label, point.x, point.y + radius + 12);
        });

      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#0d2541';
      ctx.fill();
      ctx.strokeStyle = '#65a9ff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      ctx.fillStyle = '#eef6ff';
      ctx.fillText(score !== null ? `${Math.round(score)}` : 'TF', cx, cy);
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const animate = () => {
      motion.x += (motion.tx - motion.x) * 0.08;
      motion.y += (motion.ty - motion.y) * 0.08;
      draw();
      if (!reduced.matches && (Math.abs(motion.tx - motion.x) > 0.001 || Math.abs(motion.ty - motion.y) > 0.001)) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const onMove = (event) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      motion.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      motion.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const onLeave = () => {
      motion.tx = 0;
      motion.ty = 0;
      if (!frame) frame = requestAnimationFrame(animate);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    resize();

    return () => {
      observer.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [skills, selectedIds, memberLabels, score]);

  return (
    <div className="teamforge-topology" ref={hostRef} role="img" aria-label="Interactive 3D team formation skill coverage topology">
      <canvas ref={canvasRef} />
      <span>TEAMFORGE / CONSTRAINT TOPOLOGY</span>
    </div>
  );
}


/**
 * 1. Deadlines — Interactive 3D Chronos Milestone Helix.
 * Plots deadlines along a 3D cylindrical timeline; clicking any beacon filters by that date.
 */
export function DeadlineChronosScene({ weekDays = [], deadlines = [], selectedDayKey = '', onSelectDay }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const onSelectDayRef = useRef(onSelectDay);
  onSelectDayRef.current = onSelectDay;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 0.24, ry: -0.22, trx: 0.24, try: -0.22, drag: false, lastX: 0, lastY: 0, hoverKey: '' };
    let width = 0;
    let height = 0;
    let frame = 0;
    let hitNodes = [];

    const dayNodes = (weekDays || []).map((day, idx) => {
      const t = (idx / Math.max((weekDays || []).length - 1, 1)) - 0.5;
      const angle = t * 1.65;
      return {
        kind: 'day',
        key: day.key,
        label: day.label,
        sub: `${Number(day.hours.toFixed(1))}h`,
        count: day.count,
        x: Math.sin(angle) * 145,
        y: -18 - Math.min(day.hours, 10) * 6.5,
        z: -Math.cos(angle) * 110 + 40,
      };
    });

    const itemNodes = (deadlines || []).slice(0, 8).map((item, idx) => {
      const a = (idx / Math.max(Math.min((deadlines || []).length, 8), 1)) * Math.PI * 1.5 - Math.PI * 0.75;
      const isDone = item.status === 'Completed';
      const isHigh = item.importance === 'High';
      return {
        kind: 'item',
        label: item.title.slice(0, 14) + (item.title.length > 14 ? '…' : ''),
        dateKey: item.date,
        isDone,
        isHigh,
        x: Math.sin(a) * 98,
        y: isDone ? 44 : isHigh ? -52 : 6,
        z: Math.cos(a) * 86,
      };
    });

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.54;
      const sc = Math.min(width, height) / 270;
      hitNodes = [];

      // 3D temporal latitude grid
      [-45, 0, 45].forEach((yPlane, idx) => {
        ctx.beginPath();
        for (let step = 0; step <= 32; step += 1) {
          const theta = (step / 32) * Math.PI * 2;
          const p = project3D(Math.cos(theta) * 145, yPlane, Math.sin(theta) * 115, motion.rx, motion.ry, cx, cy, 520, sc);
          if (step === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = idx === 1 ? 'rgba(90, 163, 237, 0.28)' : 'rgba(138, 178, 218, 0.14)';
        ctx.lineWidth = idx === 1 ? 1.15 : 0.8;
        ctx.stroke();
      });

      // Chronological spine arc across the 7 days
      const pDays = dayNodes.map((n) => ({ n, pt: project3D(n.x, n.y, n.z, motion.rx, motion.ry, cx, cy, 520, sc) }));
      if (pDays.length > 1) {
        ctx.beginPath();
        pDays.forEach(({ pt }, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.strokeStyle = 'rgba(104, 170, 240, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Vertical capacity pillars for each day
      pDays.forEach(({ n, pt }) => {
        const basePt = project3D(n.x, 45, n.z, motion.rx, motion.ry, cx, cy, 520, sc);
        const active = selectedDayKey === n.key || motion.hoverKey === n.key;
        ctx.beginPath();
        ctx.moveTo(basePt.x, basePt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.strokeStyle = active ? '#68aaf0' : 'rgba(148, 195, 240, 0.34)';
        ctx.lineWidth = active ? 2.4 : 1.4;
        ctx.stroke();
      });

      const pItems = itemNodes.map((n) => ({ n, pt: project3D(n.x, n.y, n.z, motion.rx, motion.ry, cx, cy, 520, sc) }));

      [...pDays, ...pItems]
        .sort((a, b) => a.pt.z - b.pt.z)
        .forEach(({ n, pt }) => {
          if (n.kind === 'day') {
            const active = selectedDayKey === n.key || motion.hoverKey === n.key;
            const r = (active ? 9.5 : 7) * pt.p;
            hitNodes.push({ x: pt.x, y: pt.y, r: Math.max(16, r + 8), key: n.key });
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r + 4, 0, Math.PI * 2);
            ctx.strokeStyle = active ? 'rgba(104, 170, 240, 0.85)' : 'rgba(148, 195, 240, 0.28)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fillStyle = active ? '#68aaf0' : n.count > 0 ? '#2869b4' : '#163b63';
            ctx.fill();
            ctx.strokeStyle = '#e2f0ff';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.font = '700 9px Inter, system-ui, sans-serif';
            ctx.fillStyle = '#ffffff';
            ctx.fillText(n.label, pt.x, pt.y - r - 8);
            ctx.font = '600 8px Inter, system-ui, sans-serif';
            ctx.fillStyle = '#a8d0f3';
            ctx.fillText(n.sub, pt.x, pt.y + r + 11);
          } else {
            const r = (n.isHigh ? 6.5 : 5) * pt.p;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fillStyle = n.isDone ? '#22c55e' : n.isHigh ? '#ef4444' : '#5aa3ed';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 0.9;
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.font = '500 8px Inter, system-ui, sans-serif';
            ctx.fillStyle = '#d4e6f7';
            ctx.fillText(n.label, pt.x, pt.y + r + 10);
          }
        });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const animate = () => {
      motion.rx += (motion.trx - motion.rx) * 0.1;
      motion.ry += (motion.try - motion.ry) * 0.1;
      draw();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.002 || Math.abs(motion.try - motion.ry) > 0.002)) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };

    const trigger = () => {
      if (!frame) frame = requestAnimationFrame(animate);
    };

    let downX = 0;
    let downY = 0;
    const onDown = (e) => {
      motion.drag = true;
      motion.lastX = e.clientX;
      motion.lastY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
    };
    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hovered = hitNodes.find((h) => Math.hypot(h.x - px, h.y - py) <= h.r);
      motion.hoverKey = hovered ? hovered.key : '';
      host.style.cursor = hovered ? 'pointer' : motion.drag ? 'grabbing' : 'grab';
      if (reduced.matches) {
        draw();
        return;
      }
      if (motion.drag) {
        motion.try += (e.clientX - motion.lastX) * 0.008;
        motion.trx = Math.max(-0.55, Math.min(0.75, motion.trx + (e.clientY - motion.lastY) * 0.006));
        motion.lastX = e.clientX;
        motion.lastY = e.clientY;
      } else {
        const nx = (px / Math.max(rect.width, 1) - 0.5) * 2;
        const ny = (py / Math.max(rect.height, 1) - 0.5) * 2;
        motion.try = -0.22 + nx * 0.25;
        motion.trx = 0.24 - ny * 0.14;
      }
      trigger();
    };
    const onUp = (e) => {
      const rect = host.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (motion.drag) motion.drag = false;
      if (moved >= 6) return;
      const hit = hitNodes.find((h) => Math.hypot(h.x - px, h.y - py) <= h.r);
      if (hit && onSelectDayRef.current) onSelectDayRef.current(hit.key);
    };
    const onLeave = () => {
      motion.drag = false;
      motion.hoverKey = '';
      if (!reduced.matches) {
        motion.trx = 0.24;
        motion.try = -0.22;
        trigger();
      }
    };

    const obs = new ResizeObserver(resize);
    obs.observe(host);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointerleave', onLeave);
    resize();
    return () => {
      obs.disconnect();
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [weekDays, deadlines, selectedDayKey]);

  return (
    <div className="spatial-scene-box" ref={hostRef} role="img" aria-label="Interactive 3D timeline helix of upcoming deadlines">
      <canvas ref={canvasRef} />
      <span>CHRONOS 3D / DRAG TO ORBIT · CLICK DAY TO FILTER</span>
    </div>
  );
}

/**
 * 2. Action Plan — Interactive 3D Mission Trajectory Spiral.
 * Renders scheduled practice sessions as stepped 3D orbital waypoints.
 */
export function PlannerTrajectoryScene({ tasks = [], activeTaskId = '', onSelectTask }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const onSelectTaskRef = useRef(onSelectTask);
  onSelectTaskRef.current = onSelectTask;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 0.26, ry: 0.32, trx: 0.26, try: 0.32, drag: false, lx: 0, ly: 0 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let hitNodes = [];

    const waypoints = (tasks || []).slice(0, 8).map((task, idx, arr) => {
      const frac = idx / Math.max(arr.length - 1, 1);
      const angle = frac * Math.PI * 1.8 - Math.PI * 0.9;
      const radius = 112 - frac * 34;
      return {
        task,
        idx,
        x: Math.cos(angle) * radius,
        y: 66 - frac * 132,
        z: Math.sin(angle) * radius,
      };
    });

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const sc = Math.min(width, height) / 260;
      hitNodes = [];

      // Concentric target elevation plane
      [-55, 0, 55].forEach((yLvl) => {
        ctx.beginPath();
        for (let i = 0; i <= 28; i += 1) {
          const a = (i / 28) * Math.PI * 2;
          const p = project3D(Math.cos(a) * 116, yLvl, Math.sin(a) * 116, motion.rx, motion.ry, cx, cy, 520, sc);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(130, 178, 228, 0.14)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      });

      const projected = waypoints.map((w) => ({ w, pt: project3D(w.x, w.y, w.z, motion.rx, motion.ry, cx, cy, 520, sc) }));

      // Ascent trajectory spline
      if (projected.length > 1) {
        ctx.beginPath();
        projected.forEach(({ pt }, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.strokeStyle = 'rgba(104, 170, 240, 0.75)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      projected
        .slice()
        .sort((a, b) => a.pt.z - b.pt.z)
        .forEach(({ w, pt }) => {
          const isActive = activeTaskId ? w.task.id === activeTaskId : w.task.status !== 'COMPLETED' && w.idx === 0;
          const isDone = w.task.status === 'COMPLETED';
          const r = (isActive ? 11.5 : 8.5) * pt.p;
          hitNodes.push({ x: pt.x, y: pt.y, r: Math.max(15, r + 6), id: w.task.id });

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r + 4.5, 0, Math.PI * 2);
          ctx.strokeStyle = isActive ? '#68aaf0' : isDone ? 'rgba(52, 211, 153, 0.45)' : 'rgba(148, 195, 240, 0.25)';
          ctx.lineWidth = isActive ? 1.6 : 1;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = isDone ? '#10b981' : isActive ? '#347ed4' : '#123b65';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '700 8.5px Inter, system-ui, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(w.idx + 1).padStart(2, '0'), pt.x, pt.y);

          ctx.font = '600 8px Inter, system-ui, sans-serif';
          ctx.fillStyle = '#d4e8fc';
          ctx.fillText(w.task.skillName.slice(0, 14), pt.x, pt.y + r + 11);
        });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const animate = () => {
      motion.rx += (motion.trx - motion.rx) * 0.1;
      motion.ry += (motion.try - motion.ry) * 0.1;
      draw();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.002 || Math.abs(motion.try - motion.ry) > 0.002)) {
        frame = requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    };
    const trigger = () => { if (!frame) frame = requestAnimationFrame(animate); };

    let downX = 0;
    let downY = 0;
    const onDown = (e) => { motion.drag = true; motion.lx = e.clientX; motion.ly = e.clientY; downX = e.clientX; downY = e.clientY; };
    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const hovered = hitNodes.find((h) => Math.hypot(h.x - px, h.y - py) <= h.r);
      host.style.cursor = hovered ? 'pointer' : motion.drag ? 'grabbing' : 'grab';
      if (reduced.matches) return;
      if (motion.drag) {
        motion.try += (e.clientX - motion.lx) * 0.008;
        motion.trx = Math.max(-0.5, Math.min(0.75, motion.trx + (e.clientY - motion.ly) * 0.006));
        motion.lx = e.clientX;
        motion.ly = e.clientY;
      } else {
        motion.try = 0.32 + ((px / Math.max(rect.width, 1)) - 0.5) * 0.45;
        motion.trx = 0.26 - ((py / Math.max(rect.height, 1)) - 0.5) * 0.25;
      }
      trigger();
    };
    const onUp = (e) => {
      const rect = host.getBoundingClientRect();
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      motion.drag = false;
      if (moved >= 6) return;
      const hit = hitNodes.find((h) => Math.hypot(h.x - (e.clientX - rect.left), h.y - (e.clientY - rect.top)) <= h.r);
      if (hit && onSelectTaskRef.current) onSelectTaskRef.current(hit.id);
    };
    const onLeave = () => {
      motion.drag = false;
      if (!reduced.matches) {
        motion.trx = 0.26;
        motion.try = 0.32;
        trigger();
      }
    };

    const obs = new ResizeObserver(resize);
    obs.observe(host);
    host.addEventListener('pointerdown', onDown);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerup', onUp);
    host.addEventListener('pointerleave', onLeave);
    resize();
    return () => {
      obs.disconnect();
      host.removeEventListener('pointerdown', onDown);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerup', onUp);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [tasks, activeTaskId]);

  return (
    <div className="spatial-scene-box" ref={hostRef} role="img" aria-label="Interactive 3D orbital roadmap of practice sessions">
      <canvas ref={canvasRef} />
      <span>MISSION ORBIT / CLICK WAYPOINT TO LAUNCH QUIZ</span>
    </div>
  );
}

/**
 * 3. Coding Practice — Minimal Interactive 3D Code Frame Prism.
 * Renders a single understated 3-layer glass/navy code slab with soft lighting
 * and subtle cursor-driven 3D parallax tilt.
 */
export function CodingHoloStageScene({ problem = {}, running = false }) {
  const hostRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const slab = frameRef.current;
    if (!host || !slab) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 6, ry: -10, trx: 6, try: -10 };
    let raf = 0;

    const applyTransform = () => {
      slab.style.transform = `perspective(900px) rotateX(${motion.rx.toFixed(2)}deg) rotateY(${motion.ry.toFixed(2)}deg)`;
    };

    const tick = () => {
      motion.rx += (motion.trx - motion.rx) * 0.1;
      motion.ry += (motion.try - motion.ry) * 0.1;
      applyTransform();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.04 || Math.abs(motion.try - motion.ry) > 0.04)) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onMove = (e) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      motion.try = -10 + nx * 16;
      motion.trx = 6 - ny * 12;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      if (reduced.matches) return;
      motion.trx = 6;
      motion.try = -10;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    applyTransform();
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    return () => {
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const complexity = problem?.expectedComplexity || 'O(n)';
  return (
    <div className="coding-holo-stage coding-prism-stage" ref={hostRef} aria-hidden="true">
      <div className={`coding-prism ${running ? 'is-running' : ''}`} ref={frameRef}>
        <div className="coding-prism-back" />
        <div className="coding-prism-mid" />
        <div className="coding-prism-front">
          <div className="coding-prism-head">
            <span>Main.java</span>
            <small>{complexity}</small>
          </div>
          <div className="coding-prism-lines">
            <i style={{ width: '58%' }} />
            <i style={{ width: '82%', marginLeft: '10%' }} />
            <i style={{ width: '68%', marginLeft: '18%' }} />
            <i style={{ width: '74%', marginLeft: '18%' }} />
            <i style={{ width: '48%', marginLeft: '10%' }} />
            <i style={{ width: '28%' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 4. Challenges — Interactive 3D Skill Polyhedron & Progression Matrix.
 * Plots required skills orbiting the selected challenge hub and joined unlock status.
 */
export function ChallengeArenaScene({ challenge = null }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 0.2, ry: 0.35, trx: 0.2, try: 0.35 };
    let width = 0;
    let height = 0;
    let frame = 0;

    const skills = (challenge?.requiredSkills || []).slice(0, 6).map((s) => (typeof s === 'string' ? s : s.name));
    const joined = Boolean(challenge?.joined);
    const orbitNodes = (skills.length ? skills : ['Frontend', 'Backend', 'Architecture', 'Product']).map((name, i, arr) => {
      const a = (i / Math.max(arr.length, 1)) * Math.PI * 2;
      return {
        label: name,
        x: Math.cos(a) * 112,
        y: Math.sin(a * 1.5) * 44,
        z: Math.sin(a) * 112,
      };
    });

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.52;
      const sc = Math.min(width, height) / 250;

      // Wireframe Octahedron core around center
      const oct = [
        [0, -48, 0], [48, 0, 0], [0, 0, 48], [-48, 0, 0], [0, 0, -48], [0, 48, 0],
      ].map(([x, y, z]) => project3D(x, y, z, motion.rx, motion.ry, cx, cy, 500, sc));

      const octEdges = [[0, 1], [0, 2], [0, 3], [0, 4], [5, 1], [5, 2], [5, 3], [5, 4], [1, 2], [2, 3], [3, 4], [4, 1]];
      octEdges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(oct[a].x, oct[a].y);
        ctx.lineTo(oct[b].x, oct[b].y);
        ctx.strokeStyle = joined ? 'rgba(52, 211, 153, 0.65)' : 'rgba(104, 170, 240, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });

      // Required skill satellite polyhedron links
      const projected = orbitNodes.map((n) => ({ n, pt: project3D(n.x, n.y, n.z, motion.rx, motion.ry, cx, cy, 500, sc) }));
      projected.forEach(({ pt }, i) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(pt.x, pt.y);
        ctx.strokeStyle = 'rgba(148, 195, 240, 0.25)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
        const next = projected[(i + 1) % projected.length];
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(next.pt.x, next.pt.y);
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = 'rgba(104, 170, 240, 0.35)';
        ctx.stroke();
        ctx.setLineDash([]);
      });

      projected.sort((a, b) => a.pt.z - b.pt.z).forEach(({ n, pt }) => {
        const r = 7 * pt.p;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = joined ? '#10b981' : '#347ed4';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '600 8.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#e2f0ff';
        ctx.fillText(n.label, pt.x, pt.y + r + 11);
      });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const animate = () => {
      motion.rx += (motion.trx - motion.rx) * 0.1;
      motion.ry += (motion.try - motion.ry) * 0.1;
      draw();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.002 || Math.abs(motion.try - motion.ry) > 0.002)) frame = requestAnimationFrame(animate);
      else frame = 0;
    };
    const onMove = (e) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      motion.try = 0.35 + ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.7;
      motion.trx = 0.2 - ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.4;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const onLeave = () => {
      if (!reduced.matches) {
        motion.trx = 0.2;
        motion.try = 0.35;
        if (!frame) frame = requestAnimationFrame(animate);
      }
    };

    const obs = new ResizeObserver(resize);
    obs.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    resize();
    return () => {
      obs.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [challenge?.id, challenge?.joined, challenge?.requiredSkills]);

  return (
    <div className="spatial-scene-box" ref={hostRef} role="img" aria-label="Interactive 3D skill polyhedron for selected challenge">
      <canvas ref={canvasRef} />
      <span>COMPETENCY POLYHEDRON · CURSOR TO ORBIT</span>
    </div>
  );
}

/**
 * 5. Projects — Interactive 3D Isometric Stacked Delivery Layers.
 * Visualizes To Do, In Progress, Review, and Done slices in architectural perspective.
 */
export function ProjectArchitectureScene({ project = null }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 0.42, ry: 0.62, trx: 0.42, try: 0.62 };
    let width = 0;
    let height = 0;
    let frame = 0;

    const tasks = project?.tasks || [];
    const total = Math.max(tasks.length, 1);
    const layers = [
      { name: 'DONE / SHIPPED', y: -56, ratio: tasks.filter((t) => t.column === 'Done').length / total, fill: 'rgba(16, 185, 129, 0.24)', stroke: '#34d399' },
      { name: 'REVIEW GATE', y: -18, ratio: tasks.filter((t) => t.column === 'Review').length / total, fill: 'rgba(104, 170, 240, 0.24)', stroke: '#68aaf0' },
      { name: 'IN PROGRESS', y: 20, ratio: tasks.filter((t) => t.column === 'In Progress').length / total, fill: 'rgba(52, 126, 212, 0.28)', stroke: '#347ed4' },
      { name: 'BACKLOG SPEC', y: 58, ratio: tasks.filter((t) => t.column === 'To Do').length / total, fill: 'rgba(148, 184, 218, 0.16)', stroke: '#93c5fd' },
    ];

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.48;
      const cy = height * 0.5;
      const sc = Math.min(width, height) / 250;

      // Four vertical structural pillars connecting bottom plane to top plane
      const corners = [[-72, -72], [72, -72], [72, 72], [-72, 72]];
      corners.forEach(([x, z]) => {
        const top = project3D(x, -64, z, motion.rx, motion.ry, cx, cy, 520, sc);
        const bot = project3D(x, 66, z, motion.rx, motion.ry, cx, cy, 520, sc);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(bot.x, bot.y);
        ctx.strokeStyle = 'rgba(148, 195, 240, 0.22)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      });

      // Draw stacked architectural slabs bottom-to-top
      [...layers].reverse().forEach((layer) => {
        const pts = corners.map(([x, z]) => project3D(x, layer.y, z, motion.rx, motion.ry, cx, cy, 520, sc));
        ctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = layer.fill;
        ctx.fill();
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Inner progress bar plane along layer
        const span = -72 + Math.max(0.14, layer.ratio) * 144;
        const inner = [[-72, -62], [span, -62], [span, 62], [-72, 62]].map(([x, z]) => project3D(x, layer.y, z, motion.rx, motion.ry, cx, cy, 520, sc));
        ctx.beginPath();
        inner.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.closePath();
        ctx.fillStyle = layer.fill;
        ctx.fill();

        const lblPt = pts[1];
        ctx.font = '700 8px Inter, system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e2f0ff';
        ctx.fillText(layer.name, lblPt.x + 8, lblPt.y + 3);
      });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const animate = () => {
      motion.rx += (motion.trx - motion.rx) * 0.1;
      motion.ry += (motion.try - motion.ry) * 0.1;
      draw();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.002 || Math.abs(motion.try - motion.ry) > 0.002)) frame = requestAnimationFrame(animate);
      else frame = 0;
    };
    const onMove = (e) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      motion.try = 0.62 + ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.6;
      motion.trx = 0.42 - ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.35;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const onLeave = () => {
      if (!reduced.matches) {
        motion.trx = 0.42;
        motion.try = 0.62;
        if (!frame) frame = requestAnimationFrame(animate);
      }
    };

    const obs = new ResizeObserver(resize);
    obs.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    resize();
    return () => {
      obs.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [project?.id, project?.progress, project?.tasks]);

  return (
    <div className="spatial-scene-box" ref={hostRef} role="img" aria-label="Interactive 3D stacked delivery architecture model">
      <canvas ref={canvasRef} />
      <span>ISOMETRIC DELIVERY STACK · CURSOR TO TILT</span>
    </div>
  );
}

/**
 * 6. AI Project Mentor — Interactive 3D Neural System Blueprint Cube.
 * Shifts focal layer according to active mentor tool tab and completion progress.
 */
export function MentorBlueprintScene({ activeTab = 'overview', progress = 0 }) {
  const hostRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d', { alpha: true });
    if (!host || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = { rx: 0.34, ry: -0.42, trx: 0.34, try: -0.42 };
    let width = 0;
    let height = 0;
    let frame = 0;

    const nodes = [
      { id: 'architecture', label: 'ARCH', x: 0, y: -62, z: 0 },
      { id: 'overview', label: 'ROADMAP', x: -72, y: 8, z: 54 },
      { id: 'recommendations', label: 'IDEAS', x: 72, y: 8, z: 54 },
      { id: 'debug', label: 'DEBUG', x: 64, y: 12, z: -64 },
      { id: 'repository', label: 'REPO', x: -64, y: 12, z: -64 },
      { id: 'core', label: `${progress}%`, x: 0, y: 66, z: 0 },
    ];
    const edges = [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1], [5, 1], [5, 2], [5, 3], [5, 4]];

    const draw = () => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const sc = Math.min(width, height) / 210;

      const pts = nodes.map((n) => ({ n, pt: project3D(n.x, n.y, n.z, motion.rx, motion.ry, cx, cy, 460, sc) }));
      edges.forEach(([a, b]) => {
        const pa = pts[a].pt;
        const pb = pts[b].pt;
        const hit = pts[a].n.id === activeTab || pts[b].n.id === activeTab;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.strokeStyle = hit ? 'rgba(104, 170, 240, 0.85)' : 'rgba(168, 208, 243, 0.25)';
        ctx.lineWidth = hit ? 1.5 : 0.9;
        ctx.stroke();
      });

      pts.sort((a, b) => a.pt.z - b.pt.z).forEach(({ n, pt }) => {
        const focus = n.id === activeTab;
        const r = (focus ? 11 : n.id === 'core' ? 9 : 6.5) * pt.p;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = focus ? '#68aaf0' : n.id === 'core' ? '#10b981' : '#174878';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = focus ? 1.5 : 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.font = '700 7.5px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#e6f3ff';
        ctx.fillText(n.label, pt.x, pt.y + r + 10);
      });
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    const animate = () => {
      motion.rx += (motion.trx - motion.rx) * 0.12;
      motion.ry += (motion.try - motion.ry) * 0.12;
      draw();
      if (!reduced.matches && (Math.abs(motion.trx - motion.rx) > 0.002 || Math.abs(motion.try - motion.ry) > 0.002)) frame = requestAnimationFrame(animate);
      else frame = 0;
    };
    const onMove = (e) => {
      if (reduced.matches) return;
      const rect = host.getBoundingClientRect();
      motion.try = -0.42 + ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.8;
      motion.trx = 0.34 - ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.5;
      if (!frame) frame = requestAnimationFrame(animate);
    };
    const onLeave = () => {
      if (!reduced.matches) {
        motion.trx = 0.34;
        motion.try = -0.42;
        if (!frame) frame = requestAnimationFrame(animate);
      }
    };

    const obs = new ResizeObserver(resize);
    obs.observe(host);
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    resize();
    return () => {
      obs.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [activeTab, progress]);

  return (
    <div className="mentor-blueprint-scene" ref={hostRef} role="img" aria-label="Interactive 3D AI project mentor system graph">
      <canvas ref={canvasRef} />
      <span>AI SYSTEM MATRIX</span>
    </div>
  );
}
