import type {
  ActiveSession,
  AnyQuestion,
  CalculationTemplate,
  CircuitQuestion,
  DatasetBundle,
  Rating,
  SourceExerciseQuestion,
  SwitchingQuestion,
  TemplateInstance,
  WaveformQuestion,
  WaveformSampleRecord,
} from '../types';
import { escapeHtml, looksLikeLatex, renderLatex, renderOptionHtml, renderRichText } from '../lib/katexRender';
import { fisherYatesShuffle, instantiateTemplate } from '../lib/templateSolver';
import {
  checkNumericTolerance,
  formatEngineering,
  getUnitOptions,
  parseNumericWithUnit,
  resolveFieldUnit,
  trimFloat,
} from '../lib/units';
import { CHAPTER_LABELS, METHOD_BADGE_LABELS, MODE_LABELS, TOPOLOGY_LABELS } from '../lib/search';
import {
  buildOriginalExamNotationHint,
  formatFieldDisplay,
  formatLatexForDisplay,
  formatMcqOptionForDisplay,
  formatProseTerminology,
  formatSignalDisplay,
  formatSwitchingValueExpr,
  formatTemplateExprDisplay,
  getFormulaAliasNote,
  type NotationContext,
} from '../lib/notation';
import { FORMULA_DISPLAY_MAP, MISTAKE_DISPLAY_MAP } from '../lib/formulaCopy';
import {
  CIRCUIT_RECOGNITION_VI,
  formatSourceRefDisplay,
  formatSwitchingCurrentPathVi,
  getPolishedQuestionText,
  getRelevantTemplateStepKeys,
  polishTheoryAnswerDisplay,
  type PolishedQuestionText,
} from '../lib/questionCopy';
import { renderCircuitSvg } from './CircuitSvg';
import { mountWaveformChart } from './WaveformChart';
import { mountScratchCanvas } from './ScratchCanvas';
import { buildQx241Q4bWaveform, resolveWaveform } from '../lib/waveformEngine';
import { formatGateSummary, resolveSwitchingConduction, type PhaseSign } from '../lib/switchingHelper';

export interface QuizCallbacks {
  onRate: (questionId: string, rating: Rating) => void;
  onSkip: (questionId: string) => void;
  onNavigate: (newIndex: number) => void;
  onSaveTemplateInstance: (questionId: string, inst: TemplateInstance) => void;
  onExitHome: () => void;
  onRestartWrongFromSession: (ids: string[]) => void;
  getWaveformSamples: () => Promise<Map<string, WaveformSampleRecord> | null>;
}

interface QuestionLocalState {
  revealed: boolean;
  selectedOption: string | null;
  shuffledOptions: string[];
  mcqGradedCorrect: boolean | null;
  calcFeedback: Record<string, { ok: boolean; msg: string; userVal?: number }>;
  calcSubmitted: boolean;
  showScratch: boolean;
  phaseSigns: PhaseSign[];
  invertHk241Polarity: boolean;
}

function getQuestionNotationCtx(q: AnyQuestion): NotationContext {
  const preserveOriginalExam =
    q.type === 'source_exercise' ||
    q.type === 'exam_drill' ||
    (q.type === 'theory' && typeof q.original_number === 'number');
  return {
    chapter: q.chapter,
    topology: q.topology,
    preserveOriginalExam,
  };
}

export class QuizController {
  private container: HTMLElement;
  private dataset: DatasetBundle;
  private session: ActiveSession;
  private cb: QuizCallbacks;
  private localCache = new Map<string, QuestionLocalState>();
  private keyHandler: (e: KeyboardEvent) => void;

  constructor(
    container: HTMLElement,
    dataset: DatasetBundle,
    session: ActiveSession,
    cb: QuizCallbacks,
  ) {
    this.container = container;
    this.dataset = dataset;
    this.session = session;
    this.cb = cb;

    this.keyHandler = (e: KeyboardEvent) => this.handleKeydown(e);
    window.addEventListener('keydown', this.keyHandler);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.keyHandler);
  }

  updateSession(session: ActiveSession): void {
    this.session = session;
    this.render();
  }

  private isTypingTarget(el: EventTarget | null): boolean {
    if (!(el instanceof HTMLElement)) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  private handleKeydown(e: KeyboardEvent): void {
    if (this.isTypingTarget(e.target)) return;
    if (document.querySelector('.modal-overlay')) return;
    if (this.session.currentIndex >= this.session.queue.length) return;

    const qId = this.session.queue[this.session.currentIndex];
    const q = this.dataset.questionsById.get(qId);
    if (!q) return;
    const st = this.getLocalState(q);

    // 1..4 for MCQ options (before answered)
    if (['1', '2', '3', '4'].includes(e.key) && this.isMcqMode(q) && !st.revealed) {
      const idx = Number(e.key) - 1;
      if (idx < st.shuffledOptions.length) {
        e.preventDefault();
        this.selectMcqOption(q, st.shuffledOptions[idx]);
      }
      return;
    }

    // Space: reveal answer
    if (e.code === 'Space' && !st.revealed) {
      e.preventDefault();
      st.revealed = true;
      this.render();
      return;
    }

    // Enter: next question (after reveal, or skip/advance)
    if (e.key === 'Enter' && st.revealed) {
      e.preventDefault();
      this.goNext();
      return;
    }

    // Left / Right arrows
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.goPrev();
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (st.revealed) this.goNext();
      else this.cb.onSkip(q.id);
    }
  }

  private isMcqMode(q: AnyQuestion): boolean {
    if (this.session.filter.mode === 'formula_recall' && q.type === 'formula') {
      return false; // Explicitly in Formula Recall mode -> flashcard/scratch, not MCQ
    }
    return 'options' in q && Array.isArray(q.options) && q.options.length > 0;
  }

  private getLocalState(q: AnyQuestion): QuestionLocalState {
    const key = `${this.session.currentIndex}:${q.id}`;
    let st = this.localCache.get(key);
    if (!st) {
      const opts = 'options' in q && Array.isArray(q.options) ? fisherYatesShuffle(q.options) : [];
      st = {
        revealed: false,
        selectedOption: null,
        shuffledOptions: opts,
        mcqGradedCorrect: null,
        calcFeedback: {},
        calcSubmitted: false,
        showScratch: false,
        phaseSigns: [1, -1, -1],
        invertHk241Polarity: q.id === 'QX241-3',
      };
      this.localCache.set(key, st);
    }
    return st;
  }

  private goPrev(): void {
    if (this.session.currentIndex > 0) {
      this.cb.onNavigate(this.session.currentIndex - 1);
    }
  }

  private goNext(): void {
    if (this.session.currentIndex < this.session.queue.length) {
      this.cb.onNavigate(this.session.currentIndex + 1);
    }
  }

  private selectMcqOption(q: AnyQuestion, optionText: string): void {
    const st = this.getLocalState(q);
    if (st.revealed) return;
    const expected = typeof q.answer === 'string' ? q.answer : '';
    st.selectedOption = optionText;
    st.revealed = true;
    st.mcqGradedCorrect = optionText === expected;
    this.cb.onRate(q.id, st.mcqGradedCorrect ? 'correct' : 'wrong');
    this.render();
  }

  render(): void {
    if (this.session.currentIndex >= this.session.queue.length) {
      this.renderSessionComplete();
      return;
    }

    const qId = this.session.queue[this.session.currentIndex];
    const q = this.dataset.questionsById.get(qId);
    if (!q) {
      this.goNext();
      return;
    }

    const st = this.getLocalState(q);
    const total = this.session.queue.length;
    const cur = this.session.currentIndex + 1;
    const pct = Math.round((cur / total) * 100);
    const isRetrySlot = this.session.retryIds.includes(q.id) && this.session.currentIndex >= total - this.session.retryIds.length;

    // Anti-spoiler rule: hide topology & method tags until reveal on identification questions (esp. circuit_identification & waveform in Mixed!)
    const hideIdentityTags =
      !st.revealed && (q.type === 'circuit_identification');
    const isMcq = this.isMcqMode(q);

    // Ensure calculation template has a valid instance saved in session
    let tmplInst: TemplateInstance | null = null;
    if (q.type === 'calculation_template') {
      tmplInst = this.session.templateInstances[q.id] ?? null;
      if (!tmplInst) {
        tmplInst = instantiateTemplate(q);
        this.cb.onSaveTemplateInstance(q.id, tmplInst);
      }
    }

    const stateObj = q.type === 'switching_state' ? this.dataset.statesById.get(q.state_id) : undefined;
    const polished = getPolishedQuestionText(q, stateObj);

    const modeBadge =
      q.type === 'mistake'
        ? MODE_LABELS.mistake
        : q.type === 'exam_drill'
          ? 'Đề thi cũ'
          : isMcq && q.type === 'formula'
            ? MODE_LABELS.formula_mcq
            : MODE_LABELS[q.modes[0] ?? q.type] ?? q.type;

    const methodBadge = METHOD_BADGE_LABELS[q.method] ?? q.method;
    const suppBadge = polished.relevance.isSupplementary
      ? `<span class="badge badge-supp" title="${escapeHtml(polished.relevance.reason ?? '')}">${escapeHtml(polished.relevance.badgeLabel)}</span>`
      : '';

    const tagsHtml = hideIdentityTags
      ? `<span class="badge badge-mode">${escapeHtml(modeBadge)}</span>
         <span class="badge badge-muted">Tên mạch ẩn cho đến khi trả lời</span>
         <span class="badge badge-prio">${q.priority}</span>
         ${suppBadge}`
      : `<span class="badge badge-mode">${escapeHtml(modeBadge)}</span>
         <span class="badge badge-ch">${escapeHtml(CHAPTER_LABELS[q.chapter] ?? q.chapter)}</span>
         <span class="badge badge-top">${escapeHtml(TOPOLOGY_LABELS[q.topology] ?? q.topology)}</span>
         ${q.method !== 'general' ? `<span class="badge badge-method">${escapeHtml(methodBadge)}</span>` : ''}
         <span class="badge badge-prio">${q.priority}</span>
         ${suppBadge}
         ${isRetrySlot ? `<span class="badge badge-retry">Lặp lại câu sai</span>` : ''}`;

    this.container.innerHTML = `
      <div class="quiz-shell">
        <div class="quiz-topbar">
          <button type="button" class="btn-ghost" data-nav="home">← Trang chủ</button>
          <div class="quiz-progress-wrap">
            <span class="quiz-counter"><strong>${cur}</strong> / ${total}</span>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
          <span class="kbd-hint desktop-only">1-4 chọn · Space lật · Enter tiếp · ←/→</span>
        </div>

        <article class="quiz-card" data-q-id="${escapeHtml(q.id)}" data-q-type="${escapeHtml(q.type)}" data-session-mode="${escapeHtml(this.session.filter.mode)}">
          <div class="quiz-tags">${tagsHtml}</div>
          <div class="quiz-prompt">${this.renderPromptHtml(q, tmplInst, polished)}</div>
          ${polished.conditions && !hideIdentityTags ? `<div class="quiz-cond">Điều kiện: ${renderRichText(polished.conditions)}</div>` : ''}

          <div class="quiz-visual-slot" data-slot="visual"></div>

          <div class="quiz-interaction-slot">
            ${this.renderInteractionHtml(q, st, isMcq, tmplInst)}
          </div>

          ${st.revealed ? this.renderAnswerRevealHtml(q, st, tmplInst, polished) : ''}
        </article>

        <!-- Thumb-friendly sticky bottom bar (44px+ targets) -->
        <div class="quiz-bottom-bar">
          <button type="button" class="btn btn-secondary touch-btn" data-nav="prev" ${this.session.currentIndex === 0 ? 'disabled' : ''}>
            ← Trước
          </button>

          ${
            !st.revealed
              ? `<button type="button" class="btn btn-primary touch-btn flex-grow" data-act="reveal">
                  Lật đáp án (Space)
                </button>
                <button type="button" class="btn btn-ghost touch-btn" data-act="skip">
                  Bỏ qua →
                </button>`
              : `<div class="rate-bar-inline">
                  ${
                    !isMcq && !(q.type === 'calculation_template' && st.calcSubmitted)
                      ? `<button type="button" class="btn btn-ok touch-btn" data-rate="correct">Đúng</button>
                         <button type="button" class="btn btn-guess touch-btn" data-rate="guessed">Đoán</button>
                         <button type="button" class="btn btn-warn touch-btn" data-rate="unknown">Chưa thuộc</button>
                         <button type="button" class="btn btn-danger touch-btn" data-rate="wrong">Sai</button>`
                      : `${
                          q.type === 'calculation_template' && st.calcSubmitted
                            ? `<button type="button" class="btn btn-guess touch-btn" data-rate="guessed" title="Đánh dấu là đoán đúng">Đoán</button>`
                            : ''
                        }<button type="button" class="btn btn-primary touch-btn flex-grow" data-nav="next">
                           ${cur < total ? 'Câu tiếp theo (Enter) →' : 'Hoàn thành phiên ✓'}
                         </button>`
                  }
                </div>`
          }
        </div>
      </div>
    `;

    this.mountVisuals(q, st);
    this.bindEvents(q, st, isMcq, tmplInst);
  }

  private renderPromptHtml(
    q: AnyQuestion,
    tmplInst: TemplateInstance | null,
    polished: PolishedQuestionText,
  ): string {
    if (q.type === 'calculation_template' && tmplInst) {
      const paramChips = Object.entries(tmplInst.vars)
        .map(([k, v]) => {
          const u = resolveFieldUnit(k);
          const fDisp = formatFieldDisplay(k, { chapter: q.chapter, topology: q.topology });
          return `<span class="param-chip" title="${escapeHtml(fDisp.labelVi)}"><strong>${fDisp.symbolHtml}</strong> = ${escapeHtml(formatEngineering(v, u))}</span>`;
        })
        .join('');
      return `
        <div>${renderRichText(polished.prompt)}</div>
        <div class="param-grid">${paramChips}</div>
      `;
    }
    const origNum =
      'original_number' in q && typeof q.original_number === 'number'
        ? `<span class="orig-num">Câu #${q.original_number}</span> `
        : '';
    const examNotationHint = polished.preserveOriginalExam
      ? buildOriginalExamNotationHint(polished.prompt, q.chapter)
      : null;
    return `
      <div>${origNum}${renderRichText(polished.prompt)}</div>
      ${examNotationHint ? `<div class="notation-hint">${escapeHtml(examNotationHint)}</div>` : ''}
    `;
  }

  private renderInteractionHtml(
    q: AnyQuestion,
    st: QuestionLocalState,
    isMcq: boolean,
    tmplInst: TemplateInstance | null,
  ): string {
    // 1. MCQ (formula_mcq, circuit_identification, waveform, mistake)
    if (isMcq) {
      const expected = typeof q.answer === 'string' ? q.answer : '';
      const dispCtx: NotationContext = { chapter: q.chapter, topology: q.topology };
      const displayOptions = st.shuffledOptions.map((opt) => formatMcqOptionForDisplay(opt, q.type, dispCtx));
      const siblingHasLatex = q.type !== 'waveform' && displayOptions.some((o) => looksLikeLatex(o));
      return `
        <div class="mcq-list">
          ${st.shuffledOptions
            .map((opt, idx) => {
              let cls = 'mcq-opt';
              if (st.revealed) {
                if (opt === expected) cls += ' opt-correct';
                else if (opt === st.selectedOption) cls += ' opt-wrong';
                else cls += ' opt-dim';
              }
              return `<button type="button" class="${cls}" data-opt-idx="${idx}" ${st.revealed ? 'disabled' : ''}>
                <span class="opt-key">${idx + 1}</span>
                <span class="opt-text">${renderOptionHtml(displayOptions[idx], siblingHasLatex)}</span>
              </button>`;
            })
            .join('')}
        </div>
      `;
    }

    // 2. Quick Calculation Template
    if (q.type === 'calculation_template' && tmplInst) {
      return this.renderNumericInputFields(
        [{ key: q.target, expected: tmplInst.expected, unit: tmplInst.unit }],
        st,
        q.tolerance,
        { chapter: q.chapter, topology: q.topology },
      );
    }

    // 3. Source Exercise / Exam Drill (multi-field numeric + non-numeric rubric + optional sketch canvas)
    if (q.type === 'source_exercise' || q.type === 'exam_drill') {
      const numericFields: Array<{ key: string; expected: number; unit: string }> = [];
      const nonNumericKeys: string[] = [];

      for (const [k, v] of Object.entries(q.answer)) {
        if (typeof v === 'number') {
          numericFields.push({
            key: k,
            expected: v,
            unit: resolveFieldUnit(k, q.numeric_units),
          });
        } else {
          nonNumericKeys.push(k);
        }
      }

      const needsSketch =
        q.prompt.toLowerCase().includes('vẽ') ||
        (q.waveform_ids && q.waveform_ids.length > 0) ||
        q.id === 'QX241-4b';

      const ctx = getQuestionNotationCtx(q);
      const nonNumericLabels = nonNumericKeys.map((k) => formatFieldDisplay(k, ctx).plainSymbol);

      return `
        ${numericFields.length > 0 ? this.renderNumericInputFields(numericFields, st, q.tolerance, ctx) : ''}
        ${
          nonNumericKeys.length > 0
            ? `<div class="rubric-hint muted small">Bài có ${nonNumericKeys.length} ý định tính hoặc chuỗi giá trị (${escapeHtml(nonNumericLabels.join(', '))}) — đối chiếu đáp án chuẩn sau khi lật đáp án.</div>`
            : ''
        }
        ${
          needsSketch
            ? `<div class="sketch-toggle-row">
                <button type="button" class="btn btn-secondary btn-sm" data-act="toggle-scratch">
                  ${st.showScratch ? 'Ẩn bảng vẽ nháp' : 'Mở bảng vẽ nháp (tùy chọn)'}
                </button>
              </div>
              <div class="scratch-slot" data-slot="scratch"></div>`
            : ''
        }
      `;
    }

    // 4. Formula Recall (optional draft notepad, NO strict LaTeX string match)
    if (q.type === 'formula') {
      return `
        <div class="recall-box">
          <textarea class="draft-input" rows="2" placeholder="Viết nháp công thức hoặc suy luận của bạn (không so sánh chuỗi LaTeX tuyệt đối)..."></textarea>
        </div>
      `;
    }

    // 5. Switching State interactive phase-current sign selector (for 1ph half / 3ph legs)
    if (q.type === 'switching_state') {
      const stateObj = this.dataset.statesById.get(q.state_id);
      const isParametric =
        stateObj &&
        typeof stateObj.gate === 'object' &&
        stateObj.gate !== null &&
        'upper_bits' in stateObj.gate;
      if (isParametric && stateObj) {
        const phases = stateObj.topology === 'inv_half' ? ['A'] : ['A', 'B', 'C'];
        return `
          <div class="phase-sign-box">
            <div class="small"><strong>Chọn chiều dòng pha (quy ước dương: đi ra khỏi cực A/B/C):</strong></div>
            <div class="phase-sign-row">
              ${phases
                .map(
                  (ph, idx) => `
                  <button type="button" class="chip ${st.phaseSigns[idx] > 0 ? 'active' : ''}" data-phase-toggle="${idx}">
                    i<sub>${ph}</sub> ${st.phaseSigns[idx] > 0 ? '> 0 (ra cực)' : '< 0 (vào cực)'}
                  </button>
                `,
                )
                .join('')}
            </div>
          </div>
        `;
      }
      return '';
    }

    // 6. Theory flashcard
    return `<div class="muted small">Tự trình bày ý chính trong đầu hoặc ra giấy, sau đó nhấn <strong>Lật đáp án</strong> để đối chiếu và tự đánh giá.</div>`;
  }

  private renderNumericInputFields(
    fields: Array<{ key: string; expected: number; unit: string }>,
    st: QuestionLocalState,
    _tol: { relative: number; absolute: number },
    ctx: NotationContext = {},
  ): string {
    return `
      <form class="calc-form" data-calc-form="1">
        <div class="calc-grid">
          ${fields
            .map((f) => {
              const unitOpts = getUnitOptions(f.unit);
              const fb = st.calcFeedback[f.key];
              const cls = fb ? (fb.ok ? 'field-ok' : 'field-bad') : '';
              const fDisp = formatFieldDisplay(f.key, ctx);
              const showOldTag =
                ctx.preserveOriginalExam && fDisp.oldAlias && fDisp.oldAlias !== fDisp.plainSymbol;
              return `
                <div class="calc-field ${cls}">
                  <label class="calc-label" for="inp-${escapeHtml(f.key)}" title="${escapeHtml(fDisp.labelVi)}">
                    <span>
                      <strong>${fDisp.symbolHtml}</strong>
                      ${showOldTag ? `<span class="alias-tag">(đề: ${escapeHtml(fDisp.oldAlias!)})</span>` : ''}
                    </span>
                    ${f.unit ? `<span class="unit-tag">${escapeHtml(f.unit)}</span>` : '<span class="unit-tag muted">không thứ nguyên</span>'}
                  </label>
                  <div class="calc-input-row">
                    <input
                      id="inp-${escapeHtml(f.key)}"
                      type="text"
                      inputmode="decimal"
                      class="text-input"
                      data-field-key="${escapeHtml(f.key)}"
                      placeholder="Nhập số${f.unit ? ` (${f.unit})` : ''}..."
                      autocomplete="off"
                    />
                    ${
                      unitOpts.length > 1
                        ? `<select class="unit-select" data-unit-for="${escapeHtml(f.key)}" aria-label="Đơn vị cho ${escapeHtml(f.key)}">
                            ${unitOpts
                              .map((u, idx) => `<option value="${u.factor}" ${idx === 0 ? 'selected' : ''}>${escapeHtml(u.label)}</option>`)
                              .join('')}
                          </select>`
                        : f.unit
                          ? `<span class="unit-static">${escapeHtml(f.unit)}</span>`
                          : ''
                    }
                  </div>
                  ${fb ? `<div class="field-fb ${fb.ok ? 'text-ok' : 'text-danger'}">${escapeHtml(fb.msg)}</div>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="calc-submit-row">
          <button type="submit" class="btn btn-primary btn-sm">Kiểm tra kết quả</button>
          <span class="muted tiny">Hỗ trợ tiền tố đơn vị (vd: 225 uH, 11.34 mA, 2.5 kHz)</span>
        </div>
      </form>
    `;
  }

  private renderAnswerRevealHtml(
    q: AnyQuestion,
    st: QuestionLocalState,
    tmplInst: TemplateInstance | null,
    polished: PolishedQuestionText,
  ): string {
    const parts: string[] = [];
    let suppressExplanation = false;

    // Non-official answer disclaimer when official_answer === false
    if (q.official_answer === false) {
      parts.push(
        `<div class="unofficial-banner">Lưu ý: Lời giải tham khảo đã được kiểm chứng lại bằng tính toán — không phải bản đáp án chính thức do giảng viên phát hành.</div>`,
      );
    }

    // Specific answer rendering per type
    const dispCtx: NotationContext = { chapter: q.chapter, topology: q.topology };
    if (q.type === 'formula') {
      const fRec = q.formula_id ? this.dataset.formulasById.get(q.formula_id) : undefined;
      const fCopy = fRec ? FORMULA_DISPLAY_MAP[fRec.id] : undefined;
      const formattedAns = formatLatexForDisplay(q.answer, dispCtx);
      const aliasNote = getFormulaAliasNote(q.answer, formattedAns);
      parts.push(`<div class="answer-latex-box">${renderLatex(formattedAns, true)}</div>`);
      if (aliasNote) {
        parts.push(`<div class="formula-alias-note">${escapeHtml(aliasNote)}</div>`);
      }
      if (fRec) {
        const signText = fCopy?.signConvention ?? formatProseTerminology(fRec.sign_convention, dispCtx);
        const timeText = fCopy?.timeBasis ?? formatProseTerminology(fRec.time_basis, dispCtx);
        parts.push(`
          <div class="meta-detail-grid">
            <div><strong>Quy ước dấu:</strong> ${renderRichText(signText)}</div>
            <div><strong>Cơ sở thời gian:</strong> ${renderRichText(timeText)}</div>
          </div>
        `);
      }
    } else if (q.type === 'theory' || q.type === 'mistake' || q.type === 'circuit_identification' || q.type === 'waveform') {
      const dispAns =
        q.type === 'theory'
          ? polishTheoryAnswerDisplay(q.id, String(q.answer), { chapter: q.chapter, topology: q.topology })
          : formatMcqOptionForDisplay(String(q.answer), q.type, dispCtx);
      parts.push(
        `<div class="answer-main"><strong>Đáp án:</strong> ${
          q.type === 'theory' ? renderRichText(dispAns) : renderOptionHtml(dispAns)
        }</div>`,
      );
      if (q.type === 'theory' && polished.explanation.trim() === dispAns.trim()) {
        suppressExplanation = true;
      }
      if (q.type === 'circuit_identification') {
        const c = this.dataset.circuitsById.get((q as CircuitQuestion).circuit_id);
        if (c) {
          const cInfo = CIRCUIT_RECOGNITION_VI[c.id];
          parts.push(`<div class="small"><strong>${escapeHtml(cInfo?.displayName ?? c.name)}</strong> (${escapeHtml(c.english)})</div>`);
        }
      }
    } else if (q.type === 'switching_state') {
      const sq = q as SwitchingQuestion;
      const stateObj = this.dataset.statesById.get(sq.state_id);
      if (stateObj) {
        const resolved = resolveSwitchingConduction(stateObj, st.phaseSigns);
        const valsHtml = Object.entries(stateObj.values)
          .map(([k, v]) => {
            const sigDisp = formatSignalDisplay(k);
            const exprDisp = formatSwitchingValueExpr(k, v, stateObj.topology);
            return `<tr><td title="${escapeHtml(sigDisp.nameVi)}"><strong>${sigDisp.symbolHtml}</strong> <span class="muted tiny">(${escapeHtml(sigDisp.nameVi)})</span></td><td>${renderRichText(exprDisp)}</td></tr>`;
          })
          .join('');
        parts.push(`
          <div class="sw-answer-block">
            <div><strong>Trạng thái xung kích:</strong> ${escapeHtml(formatGateSummary(stateObj.gate))}</div>
            <div><strong>Linh kiện thực sự dẫn:</strong> ${
              resolved.conductingDevices.length > 0
                ? resolved.conductingDevices.map((d) => `<span class="badge badge-ok">${escapeHtml(d)}</span>`).join(' ')
                : '<span class="muted">Không có linh kiện bán dẫn dẫn (i_L = 0)</span>'
            }</div>
            ${resolved.notes.length > 0 ? `<ul class="sw-notes">${resolved.notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>` : ''}
            <div><strong>Đường dòng:</strong> ${renderRichText(formatSwitchingCurrentPathVi(stateObj.current_path, stateObj.id))}</div>
            ${valsHtml ? `<div class="table-scroll"><table class="data-table compact"><thead><tr><th>Đại lượng tức thời</th><th>Biểu thức (theo quy ước chuẩn EE2021)</th></tr></thead><tbody>${valsHtml}</tbody></table></div>` : ''}
          </div>
        `);
      }
    } else if (q.type === 'calculation_template' && tmplInst) {
      const relevantKeys = new Set(getRelevantTemplateStepKeys(q as CalculationTemplate));
      const stepsHtml = Object.entries(tmplInst.computed)
        .filter(([k]) => relevantKeys.has(k))
        .map(([k, v]) => {
          const rawExpr = (q as CalculationTemplate).expressions.find(([name]) => name === k)?.[1] ?? '';
          const dispExpr = formatTemplateExprDisplay(rawExpr, q.topology);
          const fDisp = formatFieldDisplay(k, dispCtx);
          const unit = resolveFieldUnit(k);
          const isTarget = k === (q as CalculationTemplate).target;
          return `<tr class="${isTarget ? 'row-highlight' : ''}">
            <td title="${escapeHtml(fDisp.labelVi)}"><strong>${fDisp.symbolHtml}</strong></td>
            <td><code>${escapeHtml(dispExpr)}</code></td>
            <td class="num">${escapeHtml(formatEngineering(v, unit))}</td>
          </tr>`;
        })
        .join('');
      const targetDisp = formatFieldDisplay(q.target, dispCtx);
      parts.push(`
        <div class="answer-main">
          <strong>Kết quả (${targetDisp.symbolHtml}):</strong>
          <span class="ans-val-big">${escapeHtml(formatEngineering(tmplInst.expected, tmplInst.unit))}</span>
        </div>
        <details class="steps-details" open>
          <summary>Các bước thế số (hệ SI)</summary>
          <div class="table-scroll">
            <table class="data-table compact">
              <thead><tr><th>Đại lượng</th><th>Biểu thức</th><th class="num">Giá trị</th></tr></thead>
              <tbody>${stepsHtml}</tbody>
            </table>
          </div>
        </details>
      `);
    } else if (q.type === 'source_exercise' || q.type === 'exam_drill') {
      const se = q as SourceExerciseQuestion;
      const seCtx = getQuestionNotationCtx(q);
      const rows = Object.entries(se.answer)
        .map(([k, v]) => {
          const u = resolveFieldUnit(k, se.numeric_units);
          const fDisp = formatFieldDisplay(k, seCtx);
          const showOldTag = polished.preserveOriginalExam && fDisp.oldAlias && fDisp.oldAlias !== fDisp.plainSymbol;
          const formatted =
            typeof v === 'number'
              ? formatEngineering(v, u)
              : Array.isArray(v)
                ? v.map((x) => (typeof x === 'number' ? trimFloat(x, 4) : String(x))).join(', ')
                : String(v);
          return `<tr><td title="${escapeHtml(fDisp.labelVi)}"><strong>${fDisp.symbolHtml}</strong>${showOldTag ? ` <span class="alias-tag">(${escapeHtml(fDisp.oldAlias!)})</span>` : ''}</td><td>${escapeHtml(formatted)}</td></tr>`;
        })
        .join('');
      parts.push(`
        <div class="table-scroll">
          <table class="data-table compact">
            <thead><tr><th>Đại lượng</th><th>Giá trị kiểm chứng</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      `);
      const summaryText = polished.officialKeySummary ?? (se.official_key_summary ? formatProseTerminology(se.official_key_summary, seCtx) : undefined);
      if (summaryText) {
        parts.push(`<div class="official-note"><strong>Tóm tắt đáp án đề gốc:</strong> ${renderRichText(summaryText)}</div>`);
      }
      if (se.complete_model_values) {
        const modelRows = Object.entries(se.complete_model_values)
          .map(([k, v]) => {
            const u = resolveFieldUnit(k, se.numeric_units);
            const fDisp = formatFieldDisplay(k, seCtx);
            return `<tr><td title="${escapeHtml(fDisp.labelVi)}">${fDisp.symbolHtml} <span class="muted tiny">(${escapeHtml(fDisp.labelVi)})</span></td><td class="num">${typeof v === 'number' ? escapeHtml(formatEngineering(v, u)) : escapeHtml(String(v))}</td></tr>`;
          })
          .join('');
        parts.push(`
          <details class="steps-details">
            <summary>Toàn bộ thông số mô hình chi tiết</summary>
            <div class="table-scroll">
              <table class="data-table compact"><tbody>${modelRows}</tbody></table>
            </div>
          </details>
        `);
      }
      if ((se.waveform_ids && se.waveform_ids.length > 0) || se.id === 'QX241-4b') {
        parts.push(`
          <div class="reveal-wf-box">
            <div class="reveal-wf-head">
              <strong>Đồ thị tham chiếu theo đúng bộ số đề bài</strong>
              ${
                se.id === 'QX241-3'
                  ? `<label class="check-pill small"><input type="checkbox" data-act="hk241-pol" ${st.invertHk241Polarity ? 'checked' : ''} /> <span>Quy ước HK241 Hình 3 (u<sub>o</sub> = O − A)</span></label>`
                  : ''
              }
            </div>
            <div data-slot="reveal-waveform"></div>
          </div>
        `);
      }
    }

    // Explanation
    if (polished.explanation && !suppressExplanation) {
      parts.push(`<div class="explanation-box"><strong>Giải thích:</strong> ${renderRichText(polished.explanation)}</div>`);
    }

    // Mistake warnings (no raw M-* IDs)
    if (q.mistake_ids && q.mistake_ids.length > 0) {
      const mCards = q.mistake_ids
        .map((mid) => this.dataset.mistakesById.get(mid))
        .filter(Boolean)
        .map((m) => {
          const mCopy = MISTAKE_DISPLAY_MAP[m!.id];
          const title = mCopy?.title ?? formatProseTerminology(m!.title);
          const rem = mCopy?.remediation ?? formatProseTerminology(m!.remediation);
          return `<div class="mistake-pill"><strong>⚠ Lưu ý dễ nhầm – ${renderRichText(title)}:</strong> ${renderRichText(rem)}</div>`;
        })
        .join('');
      if (mCards) parts.push(`<div class="mistakes-wrap">${mCards}</div>`);
    }

    // Source badges (human-readable Vietnamese, subtle, AFTER answer reveal!)
    if (q.sources && q.sources.length > 0) {
      const badges = q.sources
        .map((s) => {
          const doc = this.dataset.sourcesById.get(s.source_id);
          const srcDisp = formatSourceRefDisplay(s, doc);
          return `<span class="source-badge" title="${escapeHtml(srcDisp.title)}">${escapeHtml(srcDisp.label)}</span>`;
        })
        .join(' ');
      parts.push(`<div class="source-row"><span class="muted tiny">Nguồn:</span> ${badges}</div>`);
    }

    return `<div class="answer-reveal">${parts.join('')}</div>`;
  }

  private async mountVisuals(q: AnyQuestion, st: QuestionLocalState): Promise<void> {
    const visualSlot = this.container.querySelector<HTMLElement>('[data-slot="visual"]');
    if (!visualSlot) return;

    // 1. Circuit Identification SVG (hide title & recognition until reveal!)
    if (q.type === 'circuit_identification') {
      const c = this.dataset.circuitsById.get(q.circuit_id);
      if (c) {
        visualSlot.innerHTML = renderCircuitSvg(c, { hideTitle: !st.revealed });
      }
      return;
    }

    // 2. Switching State SVG (highlight conducting devices AFTER reveal!)
    if (q.type === 'switching_state') {
      const c = this.dataset.circuitsById.get(q.circuit_id);
      const s = this.dataset.statesById.get(q.state_id);
      if (c && s) {
        const resolved = resolveSwitchingConduction(s, st.phaseSigns);
        visualSlot.innerHTML = renderCircuitSvg(c, {
          hideTitle: false,
          gated: resolved.gatedSwitches,
          conducting: st.revealed ? resolved.conductingDevices : [],
          conventionNote:
            st.revealed && resolved.gatedSwitches.length > 0
              ? 'Xanh lá: linh kiện thực sự dẫn dòng | Viền vàng (G): có xung gate nhưng không dẫn theo chiều dòng.'
              : 'Viền vàng (G): khóa được cấp xung gate (chưa hiển thị linh kiện dẫn cho đến khi lật đáp án).',
        });
      }
      return;
    }

    // 3. Waveform Quiz
    if (q.type === 'waveform') {
      const wq = q as WaveformQuestion;
      const wfDef = this.dataset.waveformsById.get(wq.waveform_id);
      if (!wfDef) {
        visualSlot.innerHTML = `<div class="empty-warn">Thiếu định nghĩa dạng sóng ${escapeHtml(wq.waveform_id)}.</div>`;
        return;
      }
      visualSlot.innerHTML = `<div class="loading-inline">Đang dựng đồ thị dạng sóng...</div>`;
      const samplesMap = await this.cb.getWaveformSamples();
      const computed = resolveWaveform(wfDef, samplesMap);
      // Determine reference signal(s) to accompany hidden signal
      const refSigs: string[] = [];
      if (computed.signals.gate) refSigs.push('gate');
      else if (computed.signals.sA && wq.signal !== 'sA') refSigs.push('sA');
      else if (computed.signals.us && wq.signal !== 'us') refSigs.push('us');

      const hideName = !st.revealed && wq.answer === wq.signal ? wq.signal : undefined;
      const visible = st.revealed
        ? Object.keys(computed.signals).slice(0, 5)
        : Array.from(new Set([...refSigs, wq.signal]));

      mountWaveformChart(visualSlot, computed, {
        visibleSignals: visible,
        hiddenSignalName: hideName,
        interactive: true,
      });
      return;
    }

    // 4. Scratchpad canvas + Reveal waveform for Source Exercises / Exam Drills
    if (q.type === 'source_exercise' || q.type === 'exam_drill') {
      const scratchSlot = this.container.querySelector<HTMLElement>('[data-slot="scratch"]');
      if (scratchSlot && st.showScratch) {
        mountScratchCanvas(scratchSlot);
      }

      if (st.revealed) {
        const wfSlot = this.container.querySelector<HTMLElement>('[data-slot="reveal-waveform"]');
        if (wfSlot) {
          const se = q as SourceExerciseQuestion;
          if (se.id === 'QX241-4b') {
            const bps = (se.answer.breakpoints as number[]) ?? [];
            const bits = (se.answer.bits as string[]) ?? [];
            const uan = (se.answer.uAN_over_Ud as number[]) ?? [];
            const computed = buildQx241Q4bWaveform(bps, bits, uan);
            mountWaveformChart(wfSlot, computed, {
              visibleSignals: ['carrier', 'refA', 'refB', 'refC', 'sA', 'sB', 'sC', 'uAN/Ud'],
              interactive: true,
            });
          } else if (se.waveform_ids && se.waveform_ids.length > 0) {
            const wfDef = this.dataset.waveformsById.get(se.waveform_ids[0]);
            if (wfDef) {
              wfSlot.innerHTML = `<div class="loading-inline">Đang dựng đồ thị...</div>`;
              const samplesMap = await this.cb.getWaveformSamples();
              const computed = resolveWaveform(wfDef, samplesMap, se.parameters, {
                invertHalfBridgePolarity: st.invertHk241Polarity,
              });
              const defaultVis = wfDef.id.includes('-ccm')
                ? ['gate', 'vL', 'iL', 'iC']
                : wfDef.id.includes('inv_3y')
                  ? ['sA', 'uAO', 'uAN', 'uAB']
                  : wfDef.id.includes('inv_h')
                    ? ['sA', 'sB', 'uAB']
                    : wfDef.id.includes('inv_half')
                      ? ['carrier', 'refA', 'sA', 'uo']
                      : Object.keys(computed.signals).slice(0, 4);
              mountWaveformChart(wfSlot, computed, {
                visibleSignals: defaultVis.filter((k) => k in computed.signals),
                interactive: true,
              });
            }
          }
        }
      }
    }
  }

  private bindEvents(
    q: AnyQuestion,
    st: QuestionLocalState,
    isMcq: boolean,
    tmplInst: TemplateInstance | null,
  ): void {
    this.container.querySelector('[data-nav="home"]')?.addEventListener('click', () => this.cb.onExitHome());
    this.container.querySelector('[data-nav="prev"]')?.addEventListener('click', () => this.goPrev());
    this.container.querySelector('[data-nav="next"]')?.addEventListener('click', () => this.goNext());

    this.container.querySelector('[data-act="reveal"]')?.addEventListener('click', () => {
      st.revealed = true;
      this.render();
    });

    this.container.querySelector('[data-act="skip"]')?.addEventListener('click', () => {
      this.cb.onSkip(q.id);
    });

    // Self-rating buttons (non-MCQ)
    this.container.querySelectorAll<HTMLButtonElement>('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rating = btn.dataset.rate as Rating;
        this.cb.onRate(q.id, rating);
        this.goNext();
      });
    });

    // MCQ options
    if (isMcq) {
      this.container.querySelectorAll<HTMLButtonElement>('[data-opt-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.optIdx);
          this.selectMcqOption(q, st.shuffledOptions[idx]);
        });
      });
    }

    // Phase current sign toggles (switching state)
    this.container.querySelectorAll<HTMLButtonElement>('[data-phase-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.phaseToggle);
        st.phaseSigns[idx] = st.phaseSigns[idx] > 0 ? -1 : 1;
        this.render();
      });
    });

    // Toggle scratch canvas
    this.container.querySelector('[data-act="toggle-scratch"]')?.addEventListener('click', () => {
      st.showScratch = !st.showScratch;
      this.render();
    });

    // HK241 Q3 polarity checkbox
    this.container.querySelector<HTMLInputElement>('[data-act="hk241-pol"]')?.addEventListener('change', (e) => {
      st.invertHk241Polarity = (e.target as HTMLInputElement).checked;
      this.render();
    });

    // Numeric calculation form check
    const form = this.container.querySelector<HTMLFormElement>('[data-calc-form="1"]');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const inputs = form.querySelectorAll<HTMLInputElement>('[data-field-key]');
        const tol = 'tolerance' in q ? q.tolerance : { relative: 0.01, absolute: 1e-4 };
        let allCorrect = true;
        let checkedCount = 0;

        inputs.forEach((inp) => {
          const key = inp.dataset.fieldKey!;
          const unitSel = form.querySelector<HTMLSelectElement>(`[data-unit-for="${key}"]`);
          const factor = unitSel ? Number(unitSel.value) : 1;

          let expected = NaN;
          let baseUnit = '';
          if (q.type === 'calculation_template' && tmplInst) {
            expected = tmplInst.expected;
            baseUnit = tmplInst.unit;
          } else if (q.type === 'source_exercise' || q.type === 'exam_drill') {
            const rawVal = q.answer[key];
            if (typeof rawVal === 'number') expected = rawVal;
            baseUnit = resolveFieldUnit(key, q.numeric_units);
          }

          const parsed = parseNumericWithUnit(inp.value, baseUnit, factor);
          checkedCount++;
          if (!parsed.ok) {
            allCorrect = false;
            st.calcFeedback[key] = { ok: false, msg: parsed.error ?? 'Lỗi nhập liệu' };
          } else {
            const ok = checkNumericTolerance(parsed.value, expected, tol);
            if (!ok) allCorrect = false;
            st.calcFeedback[key] = {
              ok,
              userVal: parsed.value,
              msg: ok
                ? `Chính xác! (Đáp án: ${formatEngineering(expected, baseUnit)})`
                : `Chưa khớp (Bạn nhập: ${formatEngineering(parsed.value, baseUnit)} | Đáp án: ${formatEngineering(expected, baseUnit)})`,
            };
          }
        });

        st.calcSubmitted = true;
        st.revealed = true;
        if (checkedCount > 0 && q.type === 'calculation_template') {
          this.cb.onRate(q.id, allCorrect ? 'correct' : 'wrong');
        }
        this.render();
      });
    }
  }

  private renderSessionComplete(): void {
    const counts = { correct: 0, guessed: 0, unknown: 0, wrong: 0 };
    const wrongIds: string[] = [];
    for (const [id, r] of Object.entries(this.session.results)) {
      counts[r]++;
      if (r === 'wrong' || r === 'unknown') wrongIds.push(id);
    }
    const skippedCount = this.session.skipped.length;

    this.container.innerHTML = `
      <section class="complete-card">
        <h2>Hoàn thành phiên ôn!</h2>
        <div class="stats-kpi-row">
          <div class="kpi"><span class="kpi-val text-ok">${counts.correct}</span><span class="kpi-lbl">Đúng</span></div>
          <div class="kpi"><span class="kpi-val text-guess">${counts.guessed}</span><span class="kpi-lbl">Đoán</span></div>
          <div class="kpi"><span class="kpi-val text-warn">${counts.unknown}</span><span class="kpi-lbl">Chưa thuộc</span></div>
          <div class="kpi"><span class="kpi-val text-danger">${counts.wrong}</span><span class="kpi-lbl">Sai</span></div>
        </div>
        ${skippedCount > 0 ? `<p class="muted">Đã bỏ qua ${skippedCount} câu (không tính sai).</p>` : ''}
        <div class="complete-actions">
          ${
            wrongIds.length > 0
              ? `<button type="button" class="btn btn-warn btn-lg" data-end="retry-wrong">Ôn lại ${wrongIds.length} câu sai/chưa thuộc</button>`
              : ''
          }
          <button type="button" class="btn btn-primary btn-lg" data-end="home">Quay về trang chủ</button>
        </div>
      </section>
    `;

    this.container.querySelector('[data-end="home"]')?.addEventListener('click', () => this.cb.onExitHome());
    this.container.querySelector('[data-end="retry-wrong"]')?.addEventListener('click', () => {
      this.cb.onRestartWrongFromSession(wrongIds);
    });
  }
}
