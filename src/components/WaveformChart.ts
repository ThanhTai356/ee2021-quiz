import type { ComputedWaveform } from '../lib/waveformEngine';
import { escapeHtml } from '../lib/katexRender';
import { trimFloat } from '../lib/units';
import { formatAxisUnitLabel, formatSignalDisplay } from '../lib/notation';
import { formatWaveformLabel } from '../lib/questionCopy';

const TRACE_COLORS = [
  '#2563eb', // blue
  '#dc2626', // red
  '#059669', // emerald
  '#d97706', // amber
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#db2777', // pink
  '#4f46e5', // indigo
];

export interface WaveformChartOptions {
  /** Signals to display initially (defaults to first 4 signals if omitted). */
  visibleSignals?: string[];
  /** If set, hides this signal's real name as "Tín hiệu cần nhận diện (?)" (for waveform quiz!). */
  hiddenSignalName?: string;
  /** Optional extra reference signal (e.g. gate or us) shown alongside the hidden signal with real name */
  referenceSignals?: string[];
  /** Allow legend toggles and zoom modal */
  interactive?: boolean;
  /** Compact height for inline cards */
  compact?: boolean;
}

/**
 * Downsamples dense arrays while preserving sharp transitions and exact local extrema
 * so SVG rendering stays buttery smooth on mobile phones (even for 4327-point SPWM waveforms).
 */
function buildSvgPath(
  xs: number[],
  ys: number[],
  renderMode: 'step' | 'line' | 'segment',
  xMap: (x: number) => number,
  yMap: (y: number) => number,
  segments?: Array<[number, number]>,
): string {
  const n = xs.length;
  if (n === 0) return '';

  const buildRange = (start: number, end: number): string => {
    if (end < start) return '';
    const cmds: string[] = [];
    let prevPx = xMap(xs[start]);
    let prevPy = yMap(ys[start]);
    cmds.push(`M ${prevPx.toFixed(1)} ${prevPy.toFixed(1)}`);

    for (let i = start + 1; i <= end; i++) {
      const px = xMap(xs[i]);
      const py = yMap(ys[i]);
      if (renderMode === 'step') {
        // Step-after: horizontal from prevPx -> px at prevPy, then vertical to py
        if (Math.abs(py - prevPy) > 0.25 || i === end) {
          cmds.push(`H ${px.toFixed(1)} V ${py.toFixed(1)}`);
          prevPx = px;
          prevPy = py;
        }
      } else {
        // Skip near-identical subpixel points for speed unless value changed significantly
        if (Math.abs(px - prevPx) >= 0.6 || Math.abs(py - prevPy) >= 0.6 || i === end) {
          cmds.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
          prevPx = px;
          prevPy = py;
        }
      }
    }
    return cmds.join(' ');
  };

  if (renderMode === 'segment' && segments && segments.length > 0) {
    return segments.map(([s, e]) => buildRange(s, e)).join(' ');
  }
  return buildRange(0, n - 1);
}

/**
 * Renders a stacked multi-panel oscilloscope SVG (separate panels by signal unit/group so e.g. bit, V, A
 * are never crushed onto one unreadable Y axis!) with axis markers, legend toggle, and modal zoom.
 */
export function mountWaveformChart(
  container: HTMLElement,
  wf: ComputedWaveform,
  options: WaveformChartOptions = {},
): void {
  const allSignalKeys = Object.keys(wf.signals);
  const activeSet = new Set<string>(
    options.visibleSignals && options.visibleSignals.length > 0
      ? options.visibleSignals.filter((k) => k in wf.signals)
      : allSignalKeys.slice(0, 4),
  );
  if (activeSet.size === 0 && allSignalKeys.length > 0) {
    activeSet.add(allSignalKeys[0]);
  }

  let zoomX: [number, number] = [wf.axisValues[0] ?? 0, wf.axisValues[wf.axisValues.length - 1] ?? 1];

  const renderInner = (target: HTMLElement, isModal: boolean) => {
    const selected = allSignalKeys.filter((k) => activeSet.has(k));
    const width = isModal ? 920 : 620;
    const padL = 56;
    const padR = 18;
    const padT = 24;
    const padB = 38;

    // Group panels: if hiddenSignalName mode, stack reference signal(s) on top panel, mystery signal on main panel
    interface PanelSpec {
      title: string;
      unit: string;
      keys: string[];
      height: number;
    }

    const panels: PanelSpec[] = [];
    if (options.hiddenSignalName) {
      const refKeys = selected.filter((k) => k !== options.hiddenSignalName);
      if (refKeys.length > 0) {
        const refNames = refKeys.map((rk) => formatSignalDisplay(rk).symbol).join(', ');
        panels.push({
          title: `Mốc tham chiếu (${refNames})`,
          unit: wf.signals[refKeys[0]].unit,
          keys: refKeys,
          height: isModal ? 120 : 85,
        });
      }
      if (activeSet.has(options.hiddenSignalName)) {
        const sig = wf.signals[options.hiddenSignalName];
        panels.push({
          title: `Tín hiệu cần nhận diện (?) — Đơn vị: ${sig.unit}`,
          unit: sig.unit,
          keys: [options.hiddenSignalName],
          height: isModal ? 220 : 165,
        });
      }
    } else {
      // Group compatible signals onto panels: (carrier+ref*), bits, voltages (V/pu), currents (A)
      const groups: Array<{ title: string; keys: string[]; unit: string }> = [];
      const addToGroup = (title: string, key: string, unit: string) => {
        let g = groups.find((x) => x.title === title);
        if (!g) {
          g = { title, keys: [], unit };
          groups.push(g);
        }
        g.keys.push(key);
      };

      for (const k of selected) {
        const u = wf.signals[k].unit;
        if (u === 'norm') addToGroup('Sóng mang & Sóng điều khiển (chuẩn hóa)', k, u);
        else if (u === 'bit') addToGroup('Xung kích / Trạng thái khóa (bit)', k, u);
        else if (u === 'V' || u === 'pu') addToGroup(`Điện áp tức thời (${u})`, k, u);
        else if (u === 'A') addToGroup('Dòng điện tức thời (A)', k, u);
        else addToGroup(u || 'Tín hiệu', k, u);
      }

      for (const g of groups) {
        panels.push({
          title: g.title,
          unit: g.unit,
          keys: g.keys,
          height: isModal ? 165 : options.compact ? 115 : 132,
        });
      }
    }

    const panelGap = 32;
    const totalHeight =
      panels.reduce((acc, p) => acc + p.height + panelGap, padT) + padB;

    const [xMin, xMax] = zoomX;
    const xSpan = Math.max(1e-9, xMax - xMin);
    const plotW = width - padL - padR;
    const xMap = (x: number) => padL + ((x - xMin) / xSpan) * plotW;

    // Slice indices inside zoom window
    let idxStart = 0;
    let idxEnd = wf.axisValues.length - 1;
    for (let i = 0; i < wf.axisValues.length; i++) {
      if (wf.axisValues[i] >= xMin) {
        idxStart = Math.max(0, i - 1);
        break;
      }
    }
    for (let i = wf.axisValues.length - 1; i >= 0; i--) {
      if (wf.axisValues[i] <= xMax) {
        idxEnd = Math.min(wf.axisValues.length - 1, i + 1);
        break;
      }
    }
    const subX = wf.axisValues.slice(idxStart, idxEnd + 1);

    let yCursor = padT;
    const panelSvgs: string[] = [];

    for (const panel of panels) {
      let yMin = Infinity;
      let yMax = -Infinity;
      for (const k of panel.keys) {
        const vals = wf.signals[k].values;
        for (let i = idxStart; i <= idxEnd; i++) {
          const v = vals[i];
          if (v < yMin) yMin = v;
          if (v > yMax) yMax = v;
        }
      }
      if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
        yMin = -1;
        yMax = 1;
      }
      if (panel.unit === 'bit') {
        yMin = -0.15;
        yMax = 1.2;
      } else if (Math.abs(yMax - yMin) < 1e-6) {
        const pad = Math.max(1, Math.abs(yMax) * 0.2);
        yMin -= pad;
        yMax += pad;
      } else {
        const pad = (yMax - yMin) * 0.12;
        yMin -= pad;
        yMax += pad;
      }

      const topY = yCursor;
      const botY = yCursor + panel.height;
      const yMap = (y: number) => botY - ((y - yMin) / (yMax - yMin)) * panel.height;

      // Grid lines (Y ticks: min, 0 if in range, max)
      const yTicks = panel.unit === 'bit' ? [0, 1] : [yMin, (yMin + yMax) / 2, yMax];
      if (yMin < 0 && yMax > 0 && panel.unit !== 'bit') {
        yTicks.push(0);
      }

      const gridLines = yTicks
        .map((tv) => {
          const py = yMap(tv);
          const isZero = Math.abs(tv) < 1e-9;
          return `
            <line x1="${padL}" y1="${py.toFixed(1)}" x2="${width - padR}" y2="${py.toFixed(1)}" class="${isZero ? 'wf-zero-line' : 'wf-grid'}" />
            <text x="${padL - 6}" y="${py.toFixed(1)}" text-anchor="end" dominant-baseline="central" class="wf-tick">${escapeHtml(trimFloat(tv, 3))}</text>
          `;
        })
        .join('');

      // Vertical markers
      const markerLines = wf.markers
        .filter((m) => m.x >= xMin - 1e-9 && m.x <= xMax + 1e-9)
        .map((m) => {
          const px = xMap(m.x);
          return `<line x1="${px.toFixed(1)}" y1="${topY}" x2="${px.toFixed(1)}" y2="${botY}" class="wf-marker-line" />`;
        })
        .join('');

      // Traces
      const tracesSvg = panel.keys
        .map((k) => {
          const sig = wf.signals[k];
          const colorIdx = allSignalKeys.indexOf(k) % TRACE_COLORS.length;
          const color = TRACE_COLORS[colorIdx];
          const subY = sig.values.slice(idxStart, idxEnd + 1);
          const adjSegs = sig.segments
            ?.map(([s, e]): [number, number] => [Math.max(0, s - idxStart), Math.min(subX.length - 1, e - idxStart)])
            .filter(([s, e]) => e >= s);
          const d = buildSvgPath(subX, subY, sig.render ?? 'line', xMap, yMap, adjSegs);
          return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${isModal ? 2.2 : 1.9}" stroke-linejoin="round" />`;
        })
        .join('');

      panelSvgs.push(`
        <g class="wf-panel">
          <text x="${padL}" y="${topY - 7}" class="wf-panel-title">${escapeHtml(panel.title)}</text>
          <rect x="${padL}" y="${topY}" width="${plotW}" height="${panel.height}" class="wf-bg" />
          ${gridLines}
          ${markerLines}
          <clipPath id="clip-${wf.waveformId}-${topY}-${isModal ? 'm' : 'i'}">
            <rect x="${padL}" y="${topY}" width="${plotW}" height="${panel.height}" />
          </clipPath>
          <g clip-path="url(#clip-${wf.waveformId}-${topY}-${isModal ? 'm' : 'i'})">${tracesSvg}</g>
        </g>
      `);

      yCursor = botY + panelGap;
    }

    // Bottom X-axis labels
    const axisY = yCursor - panelGap + 16;
    const xLabels = wf.markers
      .filter((m) => m.x >= xMin - 1e-9 && m.x <= xMax + 1e-9)
      .map((m) => {
        const px = xMap(m.x);
        return `<text x="${px.toFixed(1)}" y="${axisY}" text-anchor="middle" class="wf-tick">${escapeHtml(m.label)}</text>`;
      })
      .join('');

    const axisTitle = `<text x="${width - padR}" y="${axisY + 14}" text-anchor="end" class="wf-axis-unit">Trục ngang: ${escapeHtml(formatAxisUnitLabel(wf.axisUnit))}</text>`;

    // Legend buttons (display standardized EE2021 signal symbols while keeping data-sig = raw key)
    const legendHtml =
      options.interactive !== false && !options.hiddenSignalName
        ? `<div class="wf-legend">
            ${allSignalKeys
              .map((k, idx) => {
                const active = activeSet.has(k);
                const color = TRACE_COLORS[idx % TRACE_COLORS.length];
                const sigDisp = formatSignalDisplay(k);
                return `<button type="button" class="wf-legend-btn ${active ? 'active' : ''}" data-sig="${escapeHtml(k)}" title="${escapeHtml(sigDisp.nameVi)}${sigDisp.oldAlias ? ` (ký hiệu cũ: ${sigDisp.oldAlias})` : ''}">
                  <span class="wf-swatch" style="background:${color}"></span><span>${sigDisp.symbolHtml}</span> <span class="muted">(${escapeHtml(wf.signals[k].unit)})</span>
                </button>`;
              })
              .join('')}
          </div>`
        : '';

    const annotationsHtml =
      !options.hiddenSignalName && wf.annotations.length > 0
        ? `<div class="wf-annotations">${wf.annotations.map((a) => `<div>${escapeHtml(a)}</div>`).join('')}</div>`
        : '';

    const zoomToolbar =
      options.interactive !== false
        ? `<div class="wf-toolbar">
            <span class="wf-source-tag">${wf.source === 'sample' ? 'Dạng sóng mẫu' : wf.source === 'exam_override' ? 'Mốc đề thi' : 'Dạng sóng giải tích'}</span>
            <div class="wf-zoom-btns">
              <button type="button" class="btn-xs" data-action="zoom-in" title="Phóng to trục X">Phóng to +</button>
              <button type="button" class="btn-xs" data-action="zoom-out" title="Thu nhỏ">Thu nhỏ −</button>
              <button type="button" class="btn-xs" data-action="zoom-reset">100%</button>
              ${!isModal ? `<button type="button" class="btn-xs btn-primary-outline" data-action="open-modal">Mở lớn</button>` : ''}
            </div>
          </div>`
        : '';

    target.innerHTML = `
      <div class="wf-wrap">
        ${zoomToolbar}
        <svg viewBox="0 0 ${width} ${totalHeight}" class="wf-svg" role="img" aria-label="Đồ thị ${escapeHtml(formatWaveformLabel(wf.waveformId))}">
          ${panelSvgs.join('')}
          ${xLabels}
          ${axisTitle}
        </svg>
        ${legendHtml}
        ${annotationsHtml}
      </div>
    `;

    // Bind events
    target.querySelectorAll<HTMLButtonElement>('.wf-legend-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sig = btn.dataset.sig!;
        if (activeSet.has(sig)) {
          if (activeSet.size > 1) activeSet.delete(sig);
        } else {
          activeSet.add(sig);
        }
        renderInner(target, isModal);
      });
    });

    const fullMin = wf.axisValues[0] ?? 0;
    const fullMax = wf.axisValues[wf.axisValues.length - 1] ?? 1;

    target.querySelector<HTMLButtonElement>('[data-action="zoom-in"]')?.addEventListener('click', () => {
      const mid = 0.5 * (zoomX[0] + zoomX[1]);
      const half = 0.25 * (zoomX[1] - zoomX[0]);
      if (half > (fullMax - fullMin) * 0.02) {
        zoomX = [mid - half, mid + half];
        renderInner(target, isModal);
      }
    });
    target.querySelector<HTMLButtonElement>('[data-action="zoom-out"]')?.addEventListener('click', () => {
      const mid = 0.5 * (zoomX[0] + zoomX[1]);
      const half = Math.min(0.5 * (fullMax - fullMin), zoomX[1] - zoomX[0]);
      zoomX = [Math.max(fullMin, mid - half), Math.min(fullMax, mid + half)];
      renderInner(target, isModal);
    });
    target.querySelector<HTMLButtonElement>('[data-action="zoom-reset"]')?.addEventListener('click', () => {
      zoomX = [fullMin, fullMax];
      renderInner(target, isModal);
    });
    target.querySelector<HTMLButtonElement>('[data-action="open-modal"]')?.addEventListener('click', () => {
      openWaveformModal(wf, Array.from(activeSet), options);
    });
  };

  renderInner(container, false);
}

function openWaveformModal(
  wf: ComputedWaveform,
  visibleSignals: string[],
  origOptions: WaveformChartOptions,
): void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal-dialog modal-wide" role="dialog" aria-modal="true" aria-label="Phóng to dạng sóng">
      <div class="modal-header">
        <strong>${origOptions.hiddenSignalName ? 'Phóng to dạng sóng (ẩn tên)' : escapeHtml(formatWaveformLabel(wf.waveformId))}</strong>
        <button type="button" class="btn-icon modal-close" aria-label="Đóng">✕</button>
      </div>
      <div class="modal-body wf-modal-mount"></div>
    </div>
  `;
  document.body.appendChild(overlay);
  const mount = overlay.querySelector<HTMLElement>('.wf-modal-mount')!;

  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  overlay.querySelector('.modal-close')?.addEventListener('click', close);

  // Render full interactive modal view
  mountWaveformChart(mount, wf, {
    ...origOptions,
    visibleSignals,
    compact: false,
  });
  // Hide "Mở lớn" button inside modal
  mount.querySelector('[data-action="open-modal"]')?.remove();
}
