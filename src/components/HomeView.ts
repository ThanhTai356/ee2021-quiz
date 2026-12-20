import type { ContentMode, DatasetBundle, Difficulty, FilterConfig, Priority, StoredAppState } from '../types';
import { filterQuestions, getAvailableChaptersAndTopologies, getWrongAndDueIds } from '../lib/filters';
import { CHAPTER_LABELS, METHOD_LABELS, MODE_LABELS, TOPOLOGY_LABELS } from '../lib/search';
import { computeDetailedStats } from '../lib/storage';
import { escapeHtml } from '../lib/katexRender';

export interface HomeCallbacks {
  onStartQuiz: (filter: FilterConfig) => void;
  onResumeSession: () => void;
  onStartWrongReview: () => void;
  onOpenReference: (initialTab?: string) => void;
  onOpenStats: () => void;
  onUpdateFilter: (filter: FilterConfig) => void;
}

const ORDERED_MODES: ContentMode[] = [
  'mixed',
  'formula_recall',
  'formula_mcq',
  'circuit_identification',
  'switching_state',
  'waveform',
  'theory',
  'quick_calculation',
  'source_exercise',
  'mistake',
];

export function renderHomeView(
  container: HTMLElement,
  dataset: DatasetBundle,
  state: StoredAppState,
  cb: HomeCallbacks,
): void {
  const filter = { ...state.filter };
  const matched = filterQuestions(dataset.allQuestions, filter);
  const wrongDueIds = getWrongAndDueIds(dataset, state.progress);
  const stats = computeDetailedStats(dataset, state.progress);
  const { chapters, topologiesByChapter, methods } = getAvailableChaptersAndTopologies(dataset);

  const hasSession =
    state.activeSession !== null &&
    state.activeSession.currentIndex < state.activeSession.queue.length;
  const sessionDone = state.activeSession
    ? Object.keys(state.activeSession.results).length
    : 0;
  const sessionTotal = state.activeSession ? state.activeSession.queue.length : 0;

  const actualCount =
    filter.sessionSize > 0 ? Math.min(filter.sessionSize, matched.length) : matched.length;

  container.innerHTML = `
    <section class="home-hero">
      <div class="hero-top">
        <div>
          <h1 class="hero-title">EE2021 – Cơ sở Điện tử Công suất</h1>
          <p class="hero-sub">Ôn thi cuối kỳ HCMUT • ${stats.overall.total} câu ôn tập • Học ngoại tuyến (Offline)</p>
        </div>
        <button type="button" class="btn btn-secondary" data-act="stats">
          Thống kê (${stats.overall.mastered}/${stats.overall.total})
        </button>
      </div>

      <div class="quick-actions">
        <button type="button" class="btn btn-primary btn-lg" data-act="start" ${matched.length === 0 ? 'disabled' : ''}>
          Bắt đầu ôn (${actualCount} câu)
        </button>
        ${
          hasSession
            ? `<button type="button" class="btn btn-accent btn-lg" data-act="resume">
                Tiếp tục (${sessionDone}/${sessionTotal})
              </button>`
            : ''
        }
        <button type="button" class="btn btn-warn btn-lg" data-act="wrong" ${wrongDueIds.length === 0 ? 'disabled' : ''}>
          Ôn sai / Đến hạn (${wrongDueIds.length})
        </button>
        <button type="button" class="btn btn-secondary btn-lg" data-act="reference">
          Tra cứu công thức & mạch
        </button>
      </div>
    </section>

    <section class="filter-card">
      <div class="filter-header">
        <h2>Bộ lọc độc lập</h2>
        <div class="filter-match-pill">Khớp: <strong>${matched.length}</strong> câu</div>
      </div>

      <!-- Filter 1: Content Mode -->
      <div class="filter-block">
        <label class="filter-label">1. Dạng câu hỏi ôn tập</label>
        <div class="chip-grid" role="radiogroup" aria-label="Loại nội dung">
          ${ORDERED_MODES.map((m) => {
            const cnt = filterQuestions(dataset.allQuestions, { ...filter, mode: m }).length;
            return `<button type="button" class="chip ${filter.mode === m ? 'active' : ''}" data-mode="${m}" aria-pressed="${filter.mode === m}">
              ${escapeHtml(MODE_LABELS[m] ?? m)} <span class="chip-cnt">${cnt}</span>
            </button>`;
          }).join('')}
        </div>
      </div>

      <!-- Filter 2: Chapter & Topology Multi-select -->
      <div class="filter-block">
        <div class="filter-row-head">
          <label class="filter-label">2. Chương &amp; Mạch biến đổi (chọn nhiều đồng thời)</label>
          ${
            filter.chapters.length > 0 || filter.topologies.length > 0
              ? `<button type="button" class="btn-link" data-act="clear-ch-top">Bỏ chọn tất cả</button>`
              : '<span class="muted small">Đang chọn tất cả</span>'
          }
        </div>
        <div class="chip-grid compact">
          ${chapters
            .map((ch) => {
              const active = filter.chapters.includes(ch);
              return `<button type="button" class="chip chip-chapter ${active ? 'active' : ''}" data-chapter="${escapeHtml(ch)}" aria-pressed="${active}">
                ${escapeHtml(CHAPTER_LABELS[ch] ?? ch)}
              </button>`;
            })
            .join('')}
        </div>

        <details class="topo-details" ${filter.topologies.length > 0 ? 'open' : ''}>
          <summary>Chọn chi tiết mạch biến đổi (${filter.topologies.length === 0 ? 'Tất cả' : `${filter.topologies.length} đã chọn`})</summary>
          <div class="topo-groups">
            ${chapters
              .filter((ch) => filter.chapters.length === 0 || filter.chapters.includes(ch))
              .map(
                (ch) => `
                <div class="topo-group">
                  <div class="topo-group-title">${escapeHtml(CHAPTER_LABELS[ch] ?? ch)}</div>
                  <div class="chip-grid compact">
                    ${(topologiesByChapter[ch] ?? [])
                      .map((t) => {
                        const active = filter.topologies.includes(t);
                        return `<button type="button" class="chip chip-sm ${active ? 'active' : ''}" data-topo="${escapeHtml(t)}" aria-pressed="${active}">
                          ${escapeHtml(TOPOLOGY_LABELS[t] ?? t)}
                        </button>`;
                      })
                      .join('')}
                  </div>
                </div>
              `,
              )
              .join('')}
          </div>
        </details>
      </div>

      <!-- Filter 3: Priority (P1/P2 default, P3 separate checkbox), Method, Difficulty, Session Size -->
      <div class="filter-subgrid">
        <div class="filter-block">
          <label class="filter-label">Mức ưu tiên (mặc định P1 + P2)</label>
          <div class="checkbox-row">
            <label class="check-pill">
              <input type="checkbox" data-prio="P1" ${filter.priorities.includes('P1') ? 'checked' : ''} />
              <span>P1 (Trọng tâm)</span>
            </label>
            <label class="check-pill">
              <input type="checkbox" data-prio="P2" ${filter.priorities.includes('P2') ? 'checked' : ''} />
              <span>P2 (Phạm vi)</span>
            </label>
            <label class="check-pill check-p3">
              <input type="checkbox" data-p3="1" ${filter.includeP3 ? 'checked' : ''} />
              <span>Mở P3 (Mở rộng)</span>
            </label>
          </div>
          <div class="checkbox-row" style="margin-top:6px">
            <label class="check-pill check-supp">
              <input type="checkbox" data-supp="1" ${filter.includeSupplementary !== false ? 'checked' : ''} />
              <span>Bao gồm câu tự sinh &amp; kiến thức bổ trợ</span>
            </label>
          </div>
          <div class="muted tiny">Chế độ ôn mặc định ưu tiên câu sát đề thi và bài giảng trước. Nội dung chưa kiểm chứng tách riêng ở Tra cứu → Cần kiểm chứng.</div>
        </div>

        <div class="filter-block">
          <label class="filter-label" for="sel-method">Phương pháp điều chế / Tải</label>
          <select id="sel-method" class="select-input">
            ${methods
              .map(
                (m) =>
                  `<option value="${escapeHtml(m)}" ${filter.method.toLowerCase() === m.toLowerCase() ? 'selected' : ''}>${escapeHtml(METHOD_LABELS[m] ?? m)}</option>`,
              )
              .join('')}
          </select>
        </div>

        <div class="filter-block">
          <label class="filter-label" for="sel-diff">Độ khó</label>
          <select id="sel-diff" class="select-input">
            <option value="all" ${filter.difficulty === 'all' ? 'selected' : ''}>Tất cả</option>
            <option value="easy" ${filter.difficulty === 'easy' ? 'selected' : ''}>Dễ</option>
            <option value="medium" ${filter.difficulty === 'medium' ? 'selected' : ''}>Trung bình</option>
            <option value="hard" ${filter.difficulty === 'hard' ? 'selected' : ''}>Khó</option>
          </select>
        </div>

        <div class="filter-block">
          <label class="filter-label">Số câu mỗi phiên</label>
          <div class="seg-group">
            ${([10, 20, 50, 0] as const)
              .map(
                (sz) =>
                  `<button type="button" class="seg-btn ${filter.sessionSize === sz ? 'active' : ''}" data-size="${sz}">${sz === 0 ? 'Tất cả' : sz}</button>`,
              )
              .join('')}
          </div>
        </div>
      </div>

      ${
        matched.length === 0
          ? `<div class="empty-warn">Không có câu hỏi nào khớp tổ hợp bộ lọc hiện tại. Hãy nới rộng phương pháp, mạch biến đổi hoặc bật thêm kiến thức bổ trợ / P3.</div>`
          : ''
      }
    </section>

    <section class="chapter-overview">
      <h3>Tiến độ nhanh theo chương</h3>
      <div class="mini-stats-grid">
        ${stats.byChapter
          .map((c) => {
            const pct = c.total > 0 ? Math.round((c.mastered / c.total) * 100) : 0;
            return `<div class="mini-stat-card">
              <div class="mini-stat-top">
                <strong>${escapeHtml(CHAPTER_LABELS[c.key] ?? c.key)}</strong>
                <span class="muted">${c.mastered}/${c.total}</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
              <div class="mini-stat-foot">
                <span>Đã làm: ${c.attempted}</span>
                ${c.wrongPending > 0 ? `<span class="text-danger">Sai: ${c.wrongPending}</span>` : ''}
              </div>
            </div>`;
          })
          .join('')}
      </div>
    </section>
  `;

  // Bind buttons
  container.querySelector('[data-act="start"]')?.addEventListener('click', () => cb.onStartQuiz(filter));
  container.querySelector('[data-act="resume"]')?.addEventListener('click', () => cb.onResumeSession());
  container.querySelector('[data-act="wrong"]')?.addEventListener('click', () => cb.onStartWrongReview());
  container.querySelector('[data-act="reference"]')?.addEventListener('click', () => cb.onOpenReference());
  container.querySelector('[data-act="stats"]')?.addEventListener('click', () => cb.onOpenStats());

  container.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      cb.onUpdateFilter({ ...filter, mode: btn.dataset.mode as ContentMode });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ch = btn.dataset.chapter!;
      const next = filter.chapters.includes(ch)
        ? filter.chapters.filter((x) => x !== ch)
        : [...filter.chapters, ch];
      cb.onUpdateFilter({ ...filter, chapters: next });
    });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-topo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.topo!;
      const next = filter.topologies.includes(t)
        ? filter.topologies.filter((x) => x !== t)
        : [...filter.topologies, t];
      cb.onUpdateFilter({ ...filter, topologies: next });
    });
  });

  container.querySelector('[data-act="clear-ch-top"]')?.addEventListener('click', () => {
    cb.onUpdateFilter({ ...filter, chapters: [], topologies: [] });
  });

  container.querySelectorAll<HTMLInputElement>('[data-prio]').forEach((chk) => {
    chk.addEventListener('change', () => {
      const p = chk.dataset.prio as Priority;
      const set = new Set<Priority>(filter.priorities);
      if (chk.checked) set.add(p);
      else set.delete(p);
      cb.onUpdateFilter({ ...filter, priorities: Array.from(set) });
    });
  });

  container.querySelector<HTMLInputElement>('[data-p3]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    cb.onUpdateFilter({ ...filter, includeP3: checked });
  });

  container.querySelector<HTMLInputElement>('[data-supp]')?.addEventListener('change', (e) => {
    const checked = (e.target as HTMLInputElement).checked;
    cb.onUpdateFilter({ ...filter, includeSupplementary: checked });
  });

  container.querySelector<HTMLSelectElement>('#sel-method')?.addEventListener('change', (e) => {
    cb.onUpdateFilter({ ...filter, method: (e.target as HTMLSelectElement).value });
  });

  container.querySelector<HTMLSelectElement>('#sel-diff')?.addEventListener('change', (e) => {
    cb.onUpdateFilter({ ...filter, difficulty: (e.target as HTMLSelectElement).value as 'all' | Difficulty });
  });

  container.querySelectorAll<HTMLButtonElement>('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sz = Number(btn.dataset.size) as 10 | 20 | 50 | 0;
      cb.onUpdateFilter({ ...filter, sessionSize: sz });
    });
  });
}
