import type { DatasetBundle, ProgressRecord, StoredAppState } from '../types';
import {
  computeDetailedStats,
  exportProgressJson,
  mergeProgressMaps,
  validateImportProgressJson,
} from '../lib/storage';
import { CHAPTER_LABELS, MODE_LABELS, TOPOLOGY_LABELS } from '../lib/search';
import { escapeHtml } from '../lib/katexRender';

export interface StatsModalCallbacks {
  onImportProgress: (nextProgress: Record<string, ProgressRecord>) => void;
  onResetProgress: () => void;
}

export function openStatsModal(
  dataset: DatasetBundle,
  state: StoredAppState,
  cb: StatsModalCallbacks,
): void {
  const stats = computeDetailedStats(dataset, state.progress);
  const validIds = new Set(dataset.allQuestions.map((q) => q.id));

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const renderRows = (rows: typeof stats.byChapter, labelMap: Record<string, string>) =>
    rows
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(labelMap[r.key] ?? r.key)}</td>
        <td class="num">${r.attempted}/${r.total}</td>
        <td class="num text-ok">${r.mastered}</td>
        <td class="num text-danger">${r.wrongPending}</td>
        <td class="num">${r.due}</td>
      </tr>
    `,
      )
      .join('');

  overlay.innerHTML = `
    <div class="modal-dialog modal-wide" role="dialog" aria-modal="true" aria-label="Thống kê & Tiến độ">
      <div class="modal-header">
        <strong>Thống kê &amp; Quản lý tiến độ</strong>
        <button type="button" class="btn-icon modal-close" aria-label="Đóng">✕</button>
      </div>
      <div class="modal-body stats-body">
        <div class="stats-kpi-row">
          <div class="kpi"><span class="kpi-val">${stats.overall.attempted}</span><span class="kpi-lbl">Đã làm / ${stats.overall.total}</span></div>
          <div class="kpi"><span class="kpi-val text-ok">${stats.overall.mastered}</span><span class="kpi-lbl">Đã nắm vững</span></div>
          <div class="kpi"><span class="kpi-val text-danger">${stats.overall.wrongPending}</span><span class="kpi-lbl">Sai / Chưa thuộc</span></div>
          <div class="kpi"><span class="kpi-val text-warn">${stats.overall.due}</span><span class="kpi-lbl">Đến hạn ôn</span></div>
        </div>

        <div class="stats-io-box">
          <p class="muted small">Tiến độ lưu cục bộ (offline) trên trình duyệt này. Để chuyển giữa điện thoại và laptop, hãy Xuất / Nhập file JSON.</p>
          <div class="stats-io-btns">
            <button type="button" class="btn btn-primary" data-io="export">Xuất tiến độ (JSON)</button>
            <label class="btn btn-secondary file-btn">
              Nhập tiến độ (JSON)
              <input type="file" accept=".json,application/json" hidden data-io="import-file" />
            </label>
            <button type="button" class="btn btn-danger-outline" data-io="reset">Xóa toàn bộ tiến độ</button>
          </div>
          <div class="io-feedback" aria-live="polite"></div>
        </div>

        <div class="stats-tables">
          <h4>Theo Chương</h4>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Chương</th><th class="num">Đã làm</th><th class="num">Thuộc</th><th class="num">Sai</th><th class="num">Đến hạn</th></tr></thead>
              <tbody>${renderRows(stats.byChapter, CHAPTER_LABELS)}</tbody>
            </table>
          </div>

          <h4>Theo Mức ưu tiên (P1 / P2 / P3)</h4>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Ưu tiên</th><th class="num">Đã làm</th><th class="num">Thuộc</th><th class="num">Sai</th><th class="num">Đến hạn</th></tr></thead>
              <tbody>${renderRows(stats.byPriority, { P1: 'P1 – Trọng tâm', P2: 'P2 – Phạm vi', P3: 'P3 – Mở rộng' })}</tbody>
            </table>
          </div>

          <h4>Theo Loại câu hỏi</h4>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Loại</th><th class="num">Đã làm</th><th class="num">Thuộc</th><th class="num">Sai</th><th class="num">Đến hạn</th></tr></thead>
              <tbody>${renderRows(stats.byMode, MODE_LABELS)}</tbody>
            </table>
          </div>

          <h4>Theo Mạch biến đổi</h4>
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Mạch biến đổi</th><th class="num">Đã làm</th><th class="num">Thuộc</th><th class="num">Sai</th><th class="num">Đến hạn</th></tr></thead>
              <tbody>${renderRows(stats.byTopology, TOPOLOGY_LABELS)}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  const feedback = overlay.querySelector<HTMLElement>('.io-feedback')!;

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

  overlay.querySelector('[data-io="export"]')?.addEventListener('click', () => {
    const json = exportProgressJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ee2021-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    feedback.innerHTML = `<span class="text-ok">Đã tải xuống file tiến độ JSON (${Object.keys(state.progress).length} mục).</span>`;
  });

  overlay.querySelector<HTMLInputElement>('[data-io="import-file"]')?.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = validateImportProgressJson(text, validIds);
    if (!res.ok) {
      feedback.innerHTML = `<span class="text-danger">${escapeHtml(res.error)}</span>`;
      return;
    }

    feedback.innerHTML = `
      <div class="confirm-box">
        <div>Tìm thấy <strong>${res.count}</strong> bản ghi hợp lệ${res.skippedUnknown > 0 ? ` (bỏ qua ${res.skippedUnknown} ID lạ)` : ''}. Chọn cách nhập:</div>
        <div class="confirm-btns">
          <button type="button" class="btn btn-primary btn-sm" data-confirm-import="merge">Gộp tiến độ</button>
          <button type="button" class="btn btn-warn btn-sm" data-confirm-import="replace">Thay thế toàn bộ</button>
          <button type="button" class="btn btn-secondary btn-sm" data-confirm-import="cancel">Hủy</button>
        </div>
      </div>
    `;

    feedback.querySelector('[data-confirm-import="merge"]')?.addEventListener('click', () => {
      cb.onImportProgress(mergeProgressMaps(state.progress, res.progress));
      close();
    });
    feedback.querySelector('[data-confirm-import="replace"]')?.addEventListener('click', () => {
      cb.onImportProgress(res.progress);
      close();
    });
    feedback.querySelector('[data-confirm-import="cancel"]')?.addEventListener('click', () => {
      feedback.innerHTML = '';
    });
  });

  overlay.querySelector('[data-io="reset"]')?.addEventListener('click', () => {
    feedback.innerHTML = `
      <div class="confirm-box">
        <div class="text-danger"><strong>Xác nhận xóa toàn bộ lịch sử học &amp; phiên đang làm?</strong> Hành động này không thể hoàn tác (nên Xuất JSON trước).</div>
        <div class="confirm-btns">
          <button type="button" class="btn btn-danger btn-sm" data-confirm-reset="yes">Xác nhận xóa</button>
          <button type="button" class="btn btn-secondary btn-sm" data-confirm-reset="no">Hủy</button>
        </div>
      </div>
    `;
    feedback.querySelector('[data-confirm-reset="yes"]')?.addEventListener('click', () => {
      cb.onResetProgress();
      close();
    });
    feedback.querySelector('[data-confirm-reset="no"]')?.addEventListener('click', () => {
      feedback.innerHTML = '';
    });
  });
}
