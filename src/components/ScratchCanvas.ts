/**
 * Simple zero-dependency touch + mouse scratchpad canvas for drawing waveforms/diagrams.
 * Not auto-graded — student compares their sketch with the revealed reference waveform.
 */
export function mountScratchCanvas(container: HTMLElement): void {
  container.innerHTML = `
    <div class="scratch-pad">
      <div class="scratch-bar">
        <span class="muted">Bảng vẽ nháp (so sánh tự chấm với đồ thị mẫu)</span>
        <div class="scratch-actions">
          <button type="button" class="btn-xs" data-scratch="grid">Lưới trục</button>
          <button type="button" class="btn-xs" data-scratch="undo">Hoàn tác</button>
          <button type="button" class="btn-xs" data-scratch="clear">Xóa</button>
        </div>
      </div>
      <canvas class="scratch-canvas" width="600" height="220"></canvas>
    </div>
  `;

  const canvas = container.querySelector<HTMLCanvasElement>('.scratch-canvas')!;
  const ctx = canvas.getContext('2d')!;
  let showGrid = true;
  let drawing = false;
  const strokes: Array<Array<{ x: number; y: number }>> = [];
  let currentStroke: Array<{ x: number; y: number }> = [];

  const redraw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (showGrid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      for (let x = 40; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 30; y < canvas.height; y += 30) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
      // Midline axis
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of strokes) {
      if (s.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(s[0].x, s[0].y);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
      ctx.stroke();
    }
    ctx.restore();
  };

  const getPos = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drawing = true;
    currentStroke = [getPos(e)];
    strokes.push(currentStroke);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    currentStroke.push(getPos(e));
    redraw();
  });

  const endDraw = () => {
    drawing = false;
  };
  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);

  container.querySelector('[data-scratch="grid"]')?.addEventListener('click', () => {
    showGrid = !showGrid;
    redraw();
  });
  container.querySelector('[data-scratch="undo"]')?.addEventListener('click', () => {
    strokes.pop();
    redraw();
  });
  container.querySelector('[data-scratch="clear"]')?.addEventListener('click', () => {
    strokes.length = 0;
    redraw();
  });

  redraw();
}
