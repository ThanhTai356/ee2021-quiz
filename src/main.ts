import 'katex/dist/katex.min.css';
import './styles/main.css';

import type { ActiveSession, DatasetBundle, FilterConfig, Rating, StoredAppState, TemplateInstance } from './types';
import { loadCoreDataset, loadWaveformSamples } from './lib/dataLoader';
import { buildSessionQueue, filterQuestions, getWrongAndDueIds } from './lib/filters';
import { applyRatingToProgress, createInitialState, loadAppState, saveAppState } from './lib/storage';
import { renderHomeView } from './components/HomeView';
import { QuizController } from './components/QuizView';
import { ReferenceController, type ReferenceTab } from './components/ReferenceView';
import { openStatsModal } from './components/StatsModal';

type ViewMode = 'home' | 'quiz' | 'reference';

interface OfflineStatus {
  swSupported: boolean;
  coreCached: boolean;
  waveformsCached: boolean;
  cachingNow: boolean;
}

class App {
  private root: HTMLElement;
  private mainSlot!: HTMLElement;
  private dataset: DatasetBundle | null = null;
  private state: StoredAppState;
  private view: ViewMode = 'home';
  private quizCtrl: QuizController | null = null;
  private refCtrl: ReferenceController | null = null;
  private offlineStatus: OfflineStatus = {
    swSupported: 'serviceWorker' in navigator,
    coreCached: false,
    waveformsCached: false,
    cachingNow: false,
  };

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = loadAppState();
    this.applyTheme(this.state.theme);
  }

  async init(): Promise<void> {
    this.renderShell();
    this.mainSlot.innerHTML = `<div class="loading-screen"><div class="spinner"></div><p>Đang nạp dữ liệu ôn thi EE2021...</p></div>`;

    try {
      this.dataset = await loadCoreDataset('./data');
    } catch (err) {
      this.mainSlot.innerHTML = `
        <div class="error-screen">
          <h2>Không thể nạp bộ dữ liệu JSON</h2>
          <p>${err instanceof Error ? err.message : String(err)}</p>
          <p class="muted">Hãy đảm bảo bạn đang mở ứng dụng qua HTTP server (vd: <code>npm run dev</code>, <code>npm run preview</code> hoặc GitHub Pages), không mở trực tiếp qua <code>file://</code>.</p>
        </div>
      `;
      return;
    }

    // Validate persisted activeSession against loaded dataset IDs
    if (this.state.activeSession) {
      const validQueue = this.state.activeSession.queue.filter((id) => this.dataset!.questionsById.has(id));
      if (validQueue.length === 0) {
        this.state.activeSession = null;
        this.persist();
      } else {
        this.state.activeSession.queue = validQueue;
      }
    }

    void this.registerServiceWorker();
    this.renderView();
  }

  private persist(): void {
    saveAppState(this.state);
  }

  private applyTheme(theme: StoredAppState['theme']): void {
    const rootEl = document.documentElement;
    if (theme === 'system') {
      rootEl.removeAttribute('data-theme');
    } else {
      rootEl.setAttribute('data-theme', theme);
    }
  }

  private cycleTheme(): void {
    const order: Array<StoredAppState['theme']> = ['system', 'light', 'dark'];
    const idx = order.indexOf(this.state.theme);
    this.state.theme = order[(idx + 1) % order.length];
    this.applyTheme(this.state.theme);
    this.persist();
    this.updateHeaderControls();
  }

  private renderShell(): void {
    this.root.innerHTML = `
      <header class="app-header">
        <div class="header-inner">
          <button type="button" class="brand-btn" data-hdr="home">
            <span class="brand-mark">⚡</span>
            <span class="brand-name">EE2021 <span class="muted small">HCMUT</span></span>
          </button>
          <div class="header-actions">
            <button type="button" class="btn-chip" data-hdr="offline" title="Trạng thái bộ nhớ đệm offline"></button>
            <button type="button" class="btn-chip" data-hdr="theme" title="Chuyển giao diện Sáng / Tối / Hệ thống"></button>
          </div>
        </div>
      </header>
      <main class="app-main" id="app-main"></main>
    `;

    this.mainSlot = this.root.querySelector<HTMLElement>('#app-main')!;

    this.root.querySelector('[data-hdr="home"]')?.addEventListener('click', () => {
      this.goHome();
    });
    this.root.querySelector('[data-hdr="theme"]')?.addEventListener('click', () => {
      this.cycleTheme();
    });
    this.root.querySelector('[data-hdr="offline"]')?.addEventListener('click', () => {
      void this.triggerOfflineFullCache();
    });

    this.updateHeaderControls();
  }

  private updateHeaderControls(): void {
    const themeBtn = this.root.querySelector<HTMLButtonElement>('[data-hdr="theme"]');
    if (themeBtn) {
      const label =
        this.state.theme === 'dark' ? '🌙 Tối' : this.state.theme === 'light' ? '☀ Sáng' : '◐ Hệ thống';
      themeBtn.textContent = label;
    }

    const offBtn = this.root.querySelector<HTMLButtonElement>('[data-hdr="offline"]');
    if (offBtn) {
      if (!this.offlineStatus.swSupported) {
        offBtn.textContent = 'Offline: không hỗ trợ SW';
        offBtn.disabled = true;
      } else if (this.offlineStatus.cachingNow) {
        offBtn.textContent = '⏳ Đang lưu Offline...';
        offBtn.disabled = true;
      } else if (this.offlineStatus.coreCached && this.offlineStatus.waveformsCached) {
        offBtn.textContent = '✓ Offline đầy đủ';
        offBtn.classList.add('offline-ok');
        offBtn.disabled = false;
      } else if (this.offlineStatus.coreCached) {
        offBtn.textContent = '↓ Lưu sóng Offline';
        offBtn.classList.remove('offline-ok');
        offBtn.disabled = false;
      } else {
        offBtn.textContent = '↓ Chuẩn bị Offline';
        offBtn.classList.remove('offline-ok');
        offBtn.disabled = false;
      }
    }
  }

  private async registerServiceWorker(): Promise<void> {
    if (!('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadingForUpdate = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloadingForUpdate) {
        reloadingForUpdate = true;
        // New versioned SW took over: reload cleanly while preserving localStorage progress
        window.location.reload();
      }
    });

    try {
      const reg = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none',
      });
      // Proactively check for updated deployments on load and when returning to foreground
      const checkUpdate = () => {
        if (navigator.onLine) {
          void reg.update().catch(() => undefined);
        }
      };
      checkUpdate();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkUpdate();
      });
      await this.refreshOfflineStatus();
    } catch {
      // Dev server or insecure context may reject SW; fail gracefully
      await this.refreshOfflineStatus();
    }
  }

  private async refreshOfflineStatus(): Promise<void> {
    if (!('caches' in window)) return;
    try {
      const keys = await caches.keys();
      let coreCached = false;
      let waveformsCached = false;
      for (const k of keys) {
        if (!k.startsWith('ee2021-')) continue;
        const cache = await caches.open(k);
        const reqs = await cache.keys();
        const urls = reqs.map((r) => r.url);
        if (urls.some((u) => u.endsWith('/formulas.json'))) coreCached = true;
        if (urls.some((u) => u.endsWith('/waveform_samples.json'))) waveformsCached = true;
      }
      this.offlineStatus.coreCached = coreCached;
      this.offlineStatus.waveformsCached = waveformsCached;
      this.updateHeaderControls();
    } catch {
      // ignore
    }
  }

  private async triggerOfflineFullCache(): Promise<void> {
    if (!('caches' in window)) return;
    this.offlineStatus.cachingNow = true;
    this.updateHeaderControls();
    try {
      const swCtrl = navigator.serviceWorker?.controller;
      if (swCtrl) {
        // Delegate caching to the active versioned Service Worker so old caches stay clean
        await new Promise<void>((resolve, reject) => {
          const ch = new MessageChannel();
          ch.port1.onmessage = (ev) => {
            if (ev.data?.ok) resolve();
            else reject(new Error(ev.data?.error ?? 'SW cache failed'));
          };
          swCtrl.postMessage({ type: 'CACHE_ALL_OFFLINE' }, [ch.port2]);
          setTimeout(() => resolve(), 15000);
        });
      } else {
        // Fallback before SW first controls the page: reuse active ee2021-shell-* version suffix if present
        const keys = await caches.keys();
        const shellKey = keys.find((k) => k.startsWith('ee2021-shell-'));
        const dataCacheName = shellKey
          ? shellKey.replace('ee2021-shell-', 'ee2021-data-')
          : 'ee2021-data-offline';
        const cache = await caches.open(dataCacheName);
        const coreFiles = [
          './data/formulas.json',
          './data/circuits.json',
          './data/switching_states.json',
          './data/waveforms.json',
          './data/harmonic_tables.json',
          './data/theory_questions.json',
          './data/formula_questions.json',
          './data/circuit_questions.json',
          './data/switching_questions.json',
          './data/waveform_questions.json',
          './data/source_exercises.json',
          './data/calculation_templates.json',
          './data/personal_mistakes.json',
          './data/sources.json',
          './data/unverified_notes.json',
          './data/validation_summary.json',
          './data/waveform_samples.json',
        ];
        await cache.addAll(coreFiles);
      }
      // Also warm in-memory waveform samples
      await loadWaveformSamples('./data');
    } catch {
      // Offline or fetch error
    } finally {
      this.offlineStatus.cachingNow = false;
      await this.refreshOfflineStatus();
    }
  }

  private teardownView(): void {
    if (this.quizCtrl) {
      this.quizCtrl.destroy();
      this.quizCtrl = null;
    }
    this.refCtrl = null;
  }

  private goHome(): void {
    this.teardownView();
    this.view = 'home';
    this.renderView();
  }

  private startSessionFromIds(ids: string[], filter: FilterConfig, isWrongReview: boolean): void {
    if (ids.length === 0) return;
    const session: ActiveSession = {
      id: `sess-${Date.now()}`,
      createdAt: Date.now(),
      filter: { ...filter },
      isWrongReview,
      queue: ids,
      retryIds: [],
      currentIndex: 0,
      results: {},
      skipped: [],
      templateInstances: {},
    };
    this.state.activeSession = session;
    this.persist();
    this.teardownView();
    this.view = 'quiz';
    this.renderView();
  }

  private renderView(): void {
    if (!this.dataset) return;
    const dataset = this.dataset;

    if (this.view === 'home') {
      renderHomeView(this.mainSlot, dataset, this.state, {
        onUpdateFilter: (nextFilter) => {
          this.state.filter = nextFilter;
          this.persist();
          this.renderView();
        },
        onStartQuiz: (filter) => {
          this.state.filter = filter;
          const matched = filterQuestions(dataset.allQuestions, filter);
          const queue = buildSessionQueue(matched, this.state.progress, filter.sessionSize);
          this.startSessionFromIds(queue, filter, false);
        },
        onResumeSession: () => {
          if (this.state.activeSession) {
            this.teardownView();
            this.view = 'quiz';
            this.renderView();
          }
        },
        onStartWrongReview: () => {
          const ids = getWrongAndDueIds(dataset, this.state.progress);
          this.startSessionFromIds(ids, this.state.filter, true);
        },
        onOpenReference: (tab) => {
          this.teardownView();
          this.view = 'reference';
          this.refCtrl = new ReferenceController(
            this.mainSlot,
            dataset,
            {
              onExitHome: () => this.goHome(),
              onPracticeQuestionId: (qId) => {
                this.startSessionFromIds([qId], this.state.filter, false);
              },
              getWaveformSamples: async () => {
                try {
                  return await loadWaveformSamples('./data');
                } catch {
                  return null;
                }
              },
            },
            (tab as ReferenceTab) ?? 'formulas',
          );
          this.refCtrl.render();
        },
        onOpenStats: () => {
          openStatsModal(dataset, this.state, {
            onImportProgress: (nextProgress) => {
              this.state.progress = nextProgress;
              this.persist();
              this.renderView();
            },
            onResetProgress: () => {
              const theme = this.state.theme;
              this.state = createInitialState();
              this.state.theme = theme;
              this.persist();
              this.renderView();
            },
          });
        },
      });
      return;
    }

    if (this.view === 'quiz' && this.state.activeSession) {
      const sess = this.state.activeSession;
      if (!this.quizCtrl) {
        this.quizCtrl = new QuizController(this.mainSlot, dataset, sess, {
          onRate: (qId, rating: Rating) => {
            const q = dataset.questionsById.get(qId);
            const active = this.state.activeSession;
            if (!q || !active) return;

            active.results[qId] = rating;
            this.state.progress[qId] = applyRatingToProgress(this.state.progress[qId], q, rating);

            // Spaced repetition in-session rule: wrong/unknown repeats once at end of session!
            if ((rating === 'wrong' || rating === 'unknown') && !active.retryIds.includes(qId)) {
              active.retryIds.push(qId);
              active.queue.push(qId);
            }
            this.persist();
          },
          onSkip: (qId) => {
            const active = this.state.activeSession;
            if (!active) return;
            // Skip NEVER counts as wrong
            if (!active.skipped.includes(qId)) active.skipped.push(qId);
            active.currentIndex = Math.min(active.queue.length, active.currentIndex + 1);
            this.persist();
            this.quizCtrl?.updateSession(active);
          },
          onNavigate: (newIndex) => {
            const active = this.state.activeSession;
            if (!active) return;
            active.currentIndex = Math.max(0, Math.min(active.queue.length, newIndex));
            this.persist();
            this.quizCtrl?.updateSession(active);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
          onSaveTemplateInstance: (qId, inst: TemplateInstance) => {
            const active = this.state.activeSession;
            if (!active) return;
            active.templateInstances[qId] = inst;
            this.persist();
          },
          onExitHome: () => this.goHome(),
          onRestartWrongFromSession: (ids) => {
            this.startSessionFromIds(ids, this.state.filter, true);
          },
          getWaveformSamples: async () => {
            try {
              return await loadWaveformSamples('./data');
            } catch {
              return null;
            }
          },
        });
      }
      this.quizCtrl.updateSession(sess);
    }
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  const app = new App(appRoot);
  void app.init();
}
