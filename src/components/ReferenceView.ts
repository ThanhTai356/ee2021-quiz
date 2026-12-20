import type {
  CircuitRecord,
  DatasetBundle,
  HarmonicTableRecord,
  WaveformSampleRecord,
} from '../types';
import { escapeHtml, renderLatex, renderRichText } from '../lib/katexRender';
import { CHAPTER_LABELS, matchesSearchQuery, TOPOLOGY_LABELS } from '../lib/search';
import {
  filterRelevantFormulaVars,
  formatFormulaVarEntry,
  formatLatexForDisplay,
  formatProseTerminology,
  formatSignalDisplay,
  formatSwitchingValueExpr,
  getFormulaAliasNote,
  NOTATION_GLOSSARY,
  type NotationGlossaryEntry,
} from '../lib/notation';
import { FORMULA_DISPLAY_MAP, MISTAKE_DISPLAY_MAP } from '../lib/formulaCopy';
import {
  CIRCUIT_RECOGNITION_VI,
  formatSourceRefDisplay,
  formatSwitchingCurrentPathVi,
  formatSwitchingIntervalVi,
  formatSwitchingStateLabel,
  formatWaveformLabel,
  getFormulaRelevance,
} from '../lib/questionCopy';
import {
  convertHarmonicCoeff,
  getHarmonicTableDisplayMeta,
  HARMONIC_TABLE_COMPARISON,
  TABLE_4_2_SLIDE_REFERENCE,
} from '../lib/harmonicReference';
import { renderCircuitSvg } from './CircuitSvg';
import { mountWaveformChart } from './WaveformChart';
import { resolveWaveform } from '../lib/waveformEngine';
import { formatGateSummary, resolveSwitchingConduction, type PhaseSign } from '../lib/switchingHelper';

export type ReferenceTab = 'formulas' | 'glossary' | 'compare' | 'harmonics' | 'circuits' | 'mistakes' | 'unverified';

export interface ReferenceCallbacks {
  onExitHome: () => void;
  onPracticeQuestionId: (questionId: string) => void;
  getWaveformSamples: () => Promise<Map<string, WaveformSampleRecord> | null>;
}

export class ReferenceController {
  private container: HTMLElement;
  private dataset: DatasetBundle;
  private cb: ReferenceCallbacks;
  private activeTab: ReferenceTab;
  private searchQuery = '';
  private glossaryQuery = '';
  private glossaryCategory: 'all' | NotationGlossaryEntry['category'] = 'all';
  private showP3 = false;
  private selectedCircuitId: string;
  private selectedStateId: string | null = null;
  private selectedWaveformId: string | null = null;
  private phaseSigns: PhaseSign[] = [1, -1, -1];
  private tableCalcState: Record<string, { maIdx: number; rowKey: string; ud: number }> = {};

  constructor(
    container: HTMLElement,
    dataset: DatasetBundle,
    cb: ReferenceCallbacks,
    initialTab: ReferenceTab = 'formulas',
  ) {
    this.container = container;
    this.dataset = dataset;
    this.cb = cb;
    this.activeTab = initialTab;
    const firstCircuit = dataset.circuits.find((c) => c.status !== 'UNVERIFIED') ?? dataset.circuits[0];
    this.selectedCircuitId = firstCircuit?.id ?? '';
    this.syncCircuitSelection(this.selectedCircuitId);

    for (const ht of [...dataset.harmonic_tables, TABLE_4_2_SLIDE_REFERENCE]) {
      const firstRow = Object.keys(ht.rows)[0] ?? '1';
      this.tableCalcState[ht.id] = { maIdx: Math.min(3, ht.ma.length - 1), rowKey: firstRow, ud: 400 };
    }
  }

  private syncCircuitSelection(circuitId: string): void {
    this.selectedCircuitId = circuitId;
    const c = this.dataset.circuitsById.get(circuitId);
    if (!c) return;
    const states = this.dataset.switching_states.filter((s) => s.topology === c.topology);
    this.selectedStateId = states[0]?.id ?? null;
    const wfs = this.dataset.waveforms.filter((w) => w.topology === c.topology);
    this.selectedWaveformId = wfs[0]?.id ?? null;
  }

  render(): void {
    const tabs: Array<{ id: ReferenceTab; label: string }> = [
      { id: 'formulas', label: 'Công thức' },
      { id: 'glossary', label: 'Quy ước & Ký hiệu' },
      { id: 'compare', label: 'So sánh' },
      { id: 'harmonics', label: 'Bảng hài SinPWM (4.1–4.3)' },
      { id: 'circuits', label: 'Mạch & Sóng' },
      { id: 'mistakes', label: 'Lỗi thường gặp (18)' },
      { id: 'unverified', label: 'Cần kiểm chứng' },
    ];

    this.container.innerHTML = `
      <div class="ref-shell">
        <div class="ref-topbar">
          <button type="button" class="btn-ghost" data-ref="home">← Trang chủ</button>
          <h2>Tra cứu chuyên môn EE2021</h2>
        </div>

        <div class="ref-tabs" role="tablist">
          ${tabs
            .map(
              (t) =>
                `<button type="button" role="tab" aria-selected="${this.activeTab === t.id}" class="tab-btn ${this.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">${escapeHtml(t.label)}</button>`,
            )
            .join('')}
        </div>

        <div class="ref-content" data-ref-body="1">
          ${this.renderTabBody()}
        </div>
      </div>
    `;

    this.bindEvents();
    if (this.activeTab === 'circuits') {
      void this.mountCircuitWaveform();
    }
  }

  private renderTabBody(): string {
    switch (this.activeTab) {
      case 'formulas':
        return this.renderFormulasTab();
      case 'glossary':
        return this.renderGlossaryTab();
      case 'compare':
        return this.renderCompareTab();
      case 'harmonics':
        return this.renderHarmonicsTab();
      case 'circuits':
        return this.renderCircuitsTab();
      case 'mistakes':
        return this.renderMistakesTab();
      case 'unverified':
        return this.renderUnverifiedTab();
    }
  }

  private renderFormulasTab(): string {
    const filtered = this.dataset.formulas.filter((f) => {
      if (f.status === 'UNVERIFIED') return false;
      if (!this.showP3 && f.priority === 'P3') return false;
      const ctx = { chapter: f.chapter, topology: f.topology };
      const fCopy = FORMULA_DISPLAY_MAP[f.id];
      const topoLabel = TOPOLOGY_LABELS[f.topology] ?? f.topology;
      const stdLatex = formatLatexForDisplay(f.latex, ctx);
      const stdTitle = fCopy?.title ?? formatProseTerminology(f.title, ctx);
      const stdCond = fCopy?.conditions ?? formatProseTerminology(f.conditions, ctx);
      const stdExpl = fCopy?.explanation ?? formatProseTerminology(f.explanation, ctx);
      const varText = Object.entries(f.variables)
        .map(([k, v]) => `${k} ${v}`)
        .join(' ');
      return matchesSearchQuery(
        this.searchQuery,
        f.id,
        f.title,
        stdTitle,
        f.latex,
        stdLatex,
        f.topology,
        topoLabel,
        f.chapter,
        f.conditions,
        stdCond,
        f.explanation,
        stdExpl,
        varText,
      );
    });

    return `
      <div class="ref-search-bar">
        <input
          type="search"
          class="text-input search-input"
          data-ref-search="1"
          value="${escapeHtml(this.searchQuery)}"
          placeholder="Tìm tiếng Việt (có/không dấu), tiếng Anh (reverse blocking, ripple, switch stress), ký hiệu cũ (Vs, Vo, vL) hoặc mới (Ud, Uo, uL)..."
          aria-label="Tìm kiếm công thức"
        />
        <label class="check-pill">
          <input type="checkbox" data-ref-p3="1" ${this.showP3 ? 'checked' : ''} />
          <span>Hiện mục nâng cao (P3)</span>
        </label>
        <span class="muted small">${filtered.length} công thức</span>
      </div>

      <div class="formula-grid">
        ${filtered
          .map((f) => {
            const ctx = { chapter: f.chapter, topology: f.topology };
            const fCopy = FORMULA_DISPLAY_MAP[f.id];
            const rel = getFormulaRelevance(f);
            const stdLatex = formatLatexForDisplay(f.latex, ctx);
            const aliasNote = getFormulaAliasNote(f.latex, stdLatex);
            const stdTitle = fCopy?.title ?? formatProseTerminology(f.title, ctx);
            const condText = fCopy?.conditions ?? formatProseTerminology(f.conditions, ctx);
            const explText = fCopy?.explanation ?? formatProseTerminology(f.explanation, ctx);
            const signText = fCopy?.signConvention ?? formatProseTerminology(f.sign_convention, ctx);
            const timeText = fCopy?.timeBasis ?? formatProseTerminology(f.time_basis, ctx);

            const mistakePills = f.mistake_ids
              .map((mid) => this.dataset.mistakesById.get(mid))
              .filter(Boolean)
              .map((m) => {
                const mCopy = MISTAKE_DISPLAY_MAP[m!.id];
                const title = mCopy?.title ?? formatProseTerminology(m!.title, ctx);
                const rem = mCopy?.remediation ?? formatProseTerminology(m!.remediation, ctx);
                return `<div class="mistake-pill compact">⚠ <strong>${renderRichText(title)}:</strong> ${renderRichText(rem)}</div>`;
              })
              .join('');

            const srcBadges = f.sources
              .map((s) => {
                const doc = this.dataset.sourcesById.get(s.source_id);
                const srcDisp = formatSourceRefDisplay(s, doc);
                return `<span class="source-badge" title="${escapeHtml(srcDisp.title)}">${escapeHtml(srcDisp.label)}</span>`;
              })
              .join(' ');

            const relevantVars = filterRelevantFormulaVars(f.latex, f.variables);
            const varsHtml = relevantVars
              .slice(0, 12)
              .map(([k, v]) => {
                const fv = formatFormulaVarEntry(k, v, ctx);
                return `<span><code>${escapeHtml(fv.displayKey)}</code>: ${escapeHtml(fv.displayDesc)}</span>`;
              })
              .join(' · ');

            return `
              <article class="formula-card">
                <div class="formula-head">
                  <div>
                    <strong>${renderRichText(stdTitle)}</strong>
                  </div>
                  <div class="formula-badges">
                    <span class="badge badge-ch">${escapeHtml(CHAPTER_LABELS[f.chapter] ?? f.chapter)}</span>
                    <span class="badge badge-top">${escapeHtml(TOPOLOGY_LABELS[f.topology] ?? f.topology)}</span>
                    <span class="badge badge-prio">${f.priority}</span>
                    <span class="badge ${rel.isSupplementary ? 'badge-supp' : 'badge-core'}" ${rel.reason ? `title="${escapeHtml(rel.reason)}"` : ''}>${escapeHtml(rel.badgeLabel)}</span>
                  </div>
                </div>
                <div class="formula-math">${renderLatex(stdLatex, true)}</div>
                ${aliasNote ? `<div class="formula-alias-note">${escapeHtml(aliasNote)}</div>` : ''}
                <div class="formula-meta">
                  <div><strong>Điều kiện:</strong> ${renderRichText(condText)}</div>
                  <div><strong>Giải thích:</strong> ${renderRichText(explText)}</div>
                  <div><strong>Quy ước dấu:</strong> ${renderRichText(signText)}</div>
                  <div><strong>Cơ sở thời gian:</strong> ${renderRichText(timeText)}</div>
                  <details class="vars-details">
                    <summary>Ký hiệu biến trong công thức (${relevantVars.length})</summary>
                    <div class="vars-list">${varsHtml}</div>
                  </details>
                </div>
                ${mistakePills}
                <div class="source-row">${srcBadges}</div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private renderGlossaryTab(): string {
    const catLabels: Array<{ id: 'all' | NotationGlossaryEntry['category']; label: string }> = [
      { id: 'all', label: 'Tất cả' },
      { id: 'source_output', label: 'Nguồn & Đầu ra' },
      { id: 'value_type', label: 'TB / RMS / Biên độ' },
      { id: 'blocking_stress', label: 'Áp ngược có dấu vs Độ lớn' },
      { id: 'modulation_angle', label: 'Điều chế & Góc pha' },
      { id: 'terminology', label: 'Thuật ngữ Việt hóa' },
      { id: 'convention', label: 'Sơ đồ & Đánh số khóa' },
    ];

    const filtered = NOTATION_GLOSSARY.filter((entry) => {
      if (this.glossaryCategory !== 'all' && entry.category !== this.glossaryCategory) return false;
      return matchesSearchQuery(
        this.glossaryQuery,
        entry.standardSymbol,
        entry.oldSymbols.join(' '),
        entry.nameVi,
        entry.englishTerms.join(' '),
        entry.physicalContext,
        entry.sourceRef,
        entry.confusionWarning,
        entry.searchAliases.join(' '),
      );
    });

    return `
      <div class="glossary-wrap">
        <div class="unofficial-banner">
          <strong>Quy ước hiển thị chuẩn hóa EE2021 (HCMUT):</strong> Toàn bộ công thức, sơ đồ, dạng sóng và nhãn đại lượng hiển thị được thống nhất qua lớp hiển thị tập trung (đối chiếu trực tiếp slide PPTX GS.TS Lê Minh Phương, Slide Chương 3–5 PDF và đáp án đề thi HK241 / CK182 / CK231). <strong>Dữ liệu JSON gốc, ID, biến nội bộ solver và nguyên văn đề thi gốc được giữ nguyên tuyệt đối.</strong>
        </div>

        <div class="ref-search-bar">
          <input
            type="search"
            class="text-input search-input"
            data-glossary-search="1"
            value="${escapeHtml(this.glossaryQuery)}"
            placeholder="Tra bảng ánh xạ: nhập tiếng Anh (reverse blocking, switch stress, ripple), tiếng Việt (nhap nho, khoa nguoc) hoặc ký hiệu (Vs, Ud, vD_AK, ma, mf)..."
            aria-label="Tìm kiếm trong bảng quy ước ký hiệu"
          />
          <span class="muted small">${filtered.length} / ${NOTATION_GLOSSARY.length} mục</span>
        </div>

        <div class="chip-grid compact" style="margin-bottom:12px">
          ${catLabels
            .map(
              (c) =>
                `<button type="button" class="chip chip-sm ${this.glossaryCategory === c.id ? 'active' : ''}" data-glossary-cat="${c.id}">${escapeHtml(c.label)}</button>`,
            )
            .join('')}
        </div>

        <div class="table-scroll" style="margin-bottom:16px">
          <table class="data-table compact">
            <thead>
              <tr>
                <th>Ký hiệu / Thuật ngữ cũ</th>
                <th>Chuẩn EE2021 hiển thị</th>
                <th>Tên tiếng Việt &amp; Ý nghĩa vật lý</th>
                <th>Đơn vị</th>
              </tr>
            </thead>
            <tbody>
              ${filtered
                .map(
                  (e) => `
                  <tr>
                    <td><code>${escapeHtml(e.oldSymbols.join(', '))}</code></td>
                    <td>${e.standardLatex ? renderLatex(e.standardLatex, false) : `<strong>${escapeHtml(e.standardSymbol)}</strong>`}</td>
                    <td>
                      <div><strong>${escapeHtml(e.nameVi)}</strong> <span class="muted tiny">(${escapeHtml(e.englishTerms.join(' / '))})</span></div>
                      <div class="tiny muted">${escapeHtml(e.physicalContext)}</div>
                      ${e.confusionWarning ? `<div class="confusion-note">⚠ ${escapeHtml(e.confusionWarning)}</div>` : ''}
                      <div class="tiny muted" style="margin-top:2px"><em>Nguồn đối chiếu: ${escapeHtml(e.sourceRef)}</em></div>
                    </td>
                    <td class="tiny">${escapeHtml(e.unit)}</td>
                  </tr>
                `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  private renderCompareTab(): string {
    const fLatex = (id: string) => {
      const f = this.dataset.formulasById.get(id);
      if (!f) return '—';
      return renderLatex(formatLatexForDisplay(f.latex, { chapter: f.chapter, topology: f.topology }), false);
    };

    return `
      <div class="compare-section">
        <h3>1. So sánh DC–DC cơ bản (Lý tưởng, CCM, tải R, độ nhấp nhô áp nhỏ; nguồn U<sub>d</sub>, độ lớn áp ra |U<sub>o</sub>|, I<sub>o</sub> = |U<sub>o</sub>|/R)</h3>
        <div class="table-scroll">
          <table class="data-table compare-table">
            <thead>
              <tr>
                <th>Đại lượng</th>
                <th>Buck (Giảm áp)</th>
                <th>Boost (Tăng áp)</th>
                <th>Buck–Boost (Đảo cực)</th>
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Điện áp đầu ra U<sub>o</sub> (CCM)</strong></td><td>${fLatex('F-buck-gain')}</td><td>${fLatex('F-boost-gain')}</td><td>${fLatex('F-buckboost-gain')}</td></tr>
              <tr><td><strong>Dòng L trung bình I<sub>L</sub></strong></td><td>${fLatex('F-buck-il')}</td><td>${fLatex('F-boost-il')}</td><td>${fLatex('F-buckboost-il')}</td></tr>
              <tr><td><strong>Dòng nguồn &amp; dòng trung bình van</strong></td><td>${fLatex('F-buck-in')}</td><td>${fLatex('F-boost-in')}</td><td>${fLatex('F-buckboost-in')}</td></tr>
              <tr><td><strong>Độ nhấp nhô dòng Δi<sub>L</sub> (đỉnh–đỉnh)</strong></td><td>${fLatex('F-buck-rip')}</td><td>${fLatex('F-boost-rip')}</td><td>${fLatex('F-buckboost-rip')}</td></tr>
              <tr><td><strong>Độ nhấp nhô áp ΔU<sub>o</sub> (bỏ ESR)</strong></td><td>${fLatex('F-buck-vr')}</td><td>${fLatex('F-boost-vr')}</td><td>${fLatex('F-buckboost-vr')}</td></tr>
              <tr><td><strong>R<sub>crit</sub> (CCM khi R ≤ R<sub>crit</sub>)</strong></td><td>${fLatex('F-buck-crit')}</td><td>${fLatex('F-boost-crit')}</td><td>${fLatex('F-buckboost-crit')}</td></tr>
              <tr><td><strong>L<sub>crit</sub> / L<sub>min</sub> (CCM khi L ≥ L<sub>crit</sub>)</strong></td><td>${fLatex('F-buck-lcrit')}</td><td>${fLatex('F-boost-lcrit')}</td><td>${fLatex('F-buckboost-lcrit')}</td></tr>
              <tr><td><strong>Áp khóa cực đại / độ lớn áp khóa ngược diode</strong></td><td>${fLatex('F-buck-stress')}</td><td>${fLatex('F-boost-stress')}</td><td>${fLatex('F-buckboost-stress')}</td></tr>
              <tr><td><strong>Dòng tụ tức thời i<sub>C</sub></strong></td><td>${fLatex('F-buck-ic')}</td><td>${fLatex('F-boost-ic')}</td><td>${fLatex('F-buckboost-ic')}</td></tr>
              <tr><td><strong>Hệ số truyền đạt DCM M (K = 2Lf<sub>s</sub>/R)</strong></td><td>${fLatex('F-buck-dcm')}</td><td>${fLatex('F-boost-dcm')}</td><td>${fLatex('F-buckboost-dcm')}</td></tr>
            </tbody>
          </table>
        </div>

        <h3 style="margin-top:1.5rem">2. So sánh Nghịch lưu DC–AC (Cùng đại lượng &amp; chuẩn hóa rõ ràng: RMS từ DC bus U<sub>d</sub>)</h3>
        <p class="muted small">Lưu ý: Mọi giá trị dưới đây ghi rõ <strong>RMS cơ bản</strong> so với <strong>RMS toàn phần</strong>, và <strong>áp pha (U<sub>AN</sub>)</strong> so với <strong>áp dây (U<sub>AB</sub>)</strong> — tuyệt đối không trộn chuẩn hóa.</p>
        <div class="table-scroll">
          <table class="data-table compare-table">
            <thead>
              <tr>
                <th>Tiêu chí</th>
                <th>1 pha Bán cầu</th>
                <th>1 pha Cầu H</th>
                <th>3 pha Six-step (180°, tải Y nổi)</th>
                <th>3 pha SinPWM (tuyến tính m<sub>a</sub>≤1, Y nổi)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Mức áp ngõ ra tức thời</strong></td>
                <td>±U<sub>d</sub>/2</td>
                <td>Bipolar: ±U<sub>d</sub><br/>Unipolar: +U<sub>d</sub>, 0, −U<sub>d</sub></td>
                <td>Pha u<sub>AN</sub>: ±U<sub>d</sub>/3, ±2U<sub>d</sub>/3<br/>Dây u<sub>AB</sub>: ±U<sub>d</sub>, 0</td>
                <td>Pha u<sub>AN</sub>: 0, ±U<sub>d</sub>/3, ±2U<sub>d</sub>/3<br/>Dây u<sub>AB</sub>: ±U<sub>d</sub>, 0</td>
              </tr>
              <tr>
                <td><strong>RMS hài cơ bản (áp tải / áp pha)</strong></td>
                <td>Vuông: ${renderLatex('U_{1,rms}=\\frac{\\sqrt2 U_d}{\\pi}', false)}<br/>SPWM: ${fLatex('F-inv_half-pwm')}</td>
                <td>Vuông: ${renderLatex('U_{1,rms}=\\frac{2\\sqrt2 U_d}{\\pi}', false)}<br/>SPWM: ${fLatex('F-inv_h-pwm')}</td>
                <td>Pha: ${renderLatex('U_{AN,1}=\\frac{\\sqrt2 U_d}{\\pi}', false)}</td>
                <td>Pha: ${fLatex('F-inv_3y-pwm')}</td>
              </tr>
              <tr>
                <td><strong>RMS hài cơ bản áp dây (3 pha)</strong></td>
                <td>— (1 pha)</td>
                <td>— (1 pha)</td>
                <td>${renderLatex('U_{AB,1}=\\frac{\\sqrt6 U_d}{\\pi}', false)}</td>
                <td>${fLatex('F-pwm-line')}</td>
              </tr>
              <tr>
                <td><strong>RMS toàn phần (cả chu kỳ T<sub>1</sub>)</strong></td>
                <td>${fLatex('F-half-rms')} (hai mức ±U<sub>d</sub>/2)</td>
                <td>Bipolar: ${fLatex('F-bip-rms')}<br/>Unipolar cục bộ (1 T<sub>s</sub>): ${fLatex('F-unip-local')}</td>
                <td>Pha: ${renderLatex('U_{AN,rms}=\\frac{\\sqrt2}{3}U_d', false)}<br/>Dây: ${renderLatex('U_{AB,rms}=\\sqrt{\\frac{2}{3}}U_d', false)}</td>
                <td>Phụ thuộc m<sub>a</sub>, m<sub>f</sub>; dùng tích phân từng khoảng T<sub>s</sub> (${fLatex('F-three-local')})</td>
              </tr>
              <tr>
                <td><strong>Bậc hài tồn tại</strong></td>
                <td>Vuông: lẻ (1,3,5...)<br/>SPWM: 1, m<sub>f</sub>, m<sub>f</sub>±2...</td>
                <td>Vuông/Bipolar: lẻ<br/>Unipolar: triệt nhóm m<sub>f</sub>, còn 2m<sub>f</sub>±1...</td>
                <td>Chỉ n = 6k±1 (5,7,11,13...); triệt chẵn &amp; bội 3</td>
                <td>Áp dây triệt triplen (khi m<sub>f</sub> bội 3 lẻ); xem Bảng 4.3</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  private renderHarmonicsTab(): string {
    const byId = new Map(this.dataset.harmonic_tables.map((t) => [t.id, t]));
    const orderedTables: HarmonicTableRecord[] = [
      byId.get('HT-half-slide'),
      byId.get('HT-half241'),
      TABLE_4_2_SLIDE_REFERENCE,
      byId.get('HT-three68'),
    ].filter((t): t is HarmonicTableRecord => Boolean(t));

    return `
      <div class="harmonics-wrap">
        <div class="unofficial-banner">
          <strong>Quy tắc bắt buộc khi tra 3 bảng sóng hài SinPWM (Bảng 4.1, 4.2 và 4.3):</strong> Ba bảng có <strong>chuẩn hóa hoàn toàn khác nhau</strong> — tuyệt đối không áp dụng chung một công thức đổi sang RMS cho cả ba bảng. Ô ghi <code>—</code> là chưa liệt kê trong bảng gốc (không tự gán bằng 0); không nội suy m<sub>a</sub> mặc định.
        </div>

        <section class="harmonic-card harmonic-compare-card">
          <h3>Phân biệt chuẩn hóa 3 bảng hài SinPWM trong giáo trình EE2021</h3>
          <div class="table-scroll">
            <table class="data-table compact">
              <thead>
                <tr>
                  <th>Bảng tra</th>
                  <th>Mạch áp dụng</th>
                  <th>Định nghĩa hệ số k<sub>h</sub></th>
                  <th>Công thức đổi sang RMS</th>
                  <th>Lưu ý tránh nhầm</th>
                </tr>
              </thead>
              <tbody>
                ${HARMONIC_TABLE_COMPARISON.map(
                  (row) => `
                  <tr>
                    <td><strong>${escapeHtml(row.name)}</strong></td>
                    <td>${renderRichText(row.topologyVi)}</td>
                    <td>${renderLatex(row.normLatex, false)}</td>
                    <td>${renderLatex(row.rmsLatex, false)}</td>
                    <td class="small">${renderRichText(row.noteVi)}</td>
                  </tr>
                `,
                ).join('')}
              </tbody>
            </table>
          </div>
        </section>

        ${orderedTables.map((ht) => this.renderSingleHarmonicTable(ht)).join('')}
      </div>
    `;
  }

  private renderSingleHarmonicTable(ht: HarmonicTableRecord): string {
    const calc = this.tableCalcState[ht.id];
    const rowKeys = Object.keys(ht.rows);
    const kVal = ht.rows[calc.rowKey]?.[calc.maIdx] ?? null;
    const meta = getHarmonicTableDisplayMeta(ht);

    let calcResultHtml = '';
    if (kVal === null) {
      calcResultHtml = `<span class="text-warn">Ô (hàng <strong>${escapeHtml(calc.rowKey)}</strong>, m<sub>a</sub> = ${ht.ma[calc.maIdx]}) chưa được liệt kê trong bảng gốc — không tự gán bằng 0.</span>`;
    } else {
      const conv = convertHarmonicCoeff(meta.kind, kVal, calc.ud);
      if (meta.kind === 'table_4_3_three_line_rms') {
        calcResultHtml = `
          <span>k<sub>h</sub> = <strong>${kVal}</strong> → </span>
          <span>U<sub>LL,h,rms</sub> = k<sub>h</sub>·U<sub>d</sub> = <strong>${conv.rmsV.toFixed(3)} V</strong> (đã là RMS, KHÔNG chia √2)</span> ·
          <span>U<sub>pha,h,rms</sub> = U<sub>LL</sub>/√3 = <strong>${(conv.phaseRmsV ?? 0).toFixed(3)} V</strong> (tải sao cân bằng, bậc không chia hết cho 3)</span>
        `;
      } else if (meta.kind === 'table_4_2_full_peak') {
        calcResultHtml = `
          <span>k<sub>h</sub> = <strong>${kVal}</strong> → </span>
          <span>Biên độ Û<sub>o,h</sub> = k<sub>h</sub>·U<sub>d</sub> = <strong>${conv.peakV.toFixed(3)} V</strong></span> ·
          <span>U<sub>o,h,rms</sub> = k<sub>h</sub>·U<sub>d</sub>/√2 = <strong>${conv.rmsV.toFixed(3)} V</strong></span>
        `;
      } else {
        calcResultHtml = `
          <span>k<sub>h</sub> = <strong>${kVal}</strong> → </span>
          <span>Biên độ Û<sub>Ao,h</sub> = k<sub>h</sub>·(U<sub>d</sub>/2) = <strong>${conv.peakV.toFixed(3)} V</strong></span> ·
          <span>U<sub>Ao,h,rms</sub> = k<sub>h</sub>·U<sub>d</sub>/(2√2) = <strong>${conv.rmsV.toFixed(3)} V</strong></span>
        `;
      }
    }

    const formulaCaption = renderLatex(meta.formulaLatex, false);

    return `
      <section class="harmonic-card">
        <div class="harmonic-head">
          <div>
            <h3>${escapeHtml(meta.titleVi)}</h3>
            <div class="norm-caption">Chuẩn hóa: <strong>${renderRichText(meta.normalizationVi)}</strong> &nbsp;|&nbsp; ${formulaCaption}</div>
          </div>
          <span class="badge badge-core">Đã đối chiếu slide</span>
        </div>
        <div class="muted small">Điều kiện: ${renderRichText(meta.conditionsVi)}</div>
        <div class="harmonic-caution small">⚠ ${renderRichText(meta.cautionVi)}</div>

        <div class="table-scroll">
          <table class="data-table harmonic-table">
            <thead>
              <tr>
                <th>Bậc hài h</th>
                ${ht.ma.map((m) => `<th class="num">m<sub>a</sub> = ${m.toFixed(1)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rowKeys
                .map(
                  (rk) => `
                  <tr class="${rk === calc.rowKey ? 'row-highlight' : ''}">
                    <td><strong>${escapeHtml(rk)}</strong></td>
                    ${ht.rows[rk]
                      .map((v, idx) => {
                        const isSel = rk === calc.rowKey && idx === calc.maIdx;
                        return `<td class="num ${isSel ? 'cell-selected' : ''} ${v === null ? 'cell-null' : ''}">${v === null ? '—' : v}</td>`;
                      })
                      .join('')}
                  </tr>
                `,
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="harmonic-calc" data-ht-id="${escapeHtml(ht.id)}">
          <div class="hcalc-inputs">
            <label>Hàng h:
              <select class="select-input sm" data-ht-row="${escapeHtml(ht.id)}">
                ${rowKeys.map((rk) => `<option value="${escapeHtml(rk)}" ${rk === calc.rowKey ? 'selected' : ''}>${escapeHtml(rk)}</option>`).join('')}
              </select>
            </label>
            <label>Cột m<sub>a</sub> (không nội suy):
              <select class="select-input sm" data-ht-ma="${escapeHtml(ht.id)}">
                ${ht.ma.map((m, idx) => `<option value="${idx}" ${idx === calc.maIdx ? 'selected' : ''}>${m.toFixed(1)}</option>`).join('')}
              </select>
            </label>
            <label>U<sub>d</sub> (V):
              <input type="number" class="text-input sm" style="width:92px" data-ht-ud="${escapeHtml(ht.id)}" value="${calc.ud}" step="10" min="1" />
            </label>
          </div>
          <div class="hcalc-out">${calcResultHtml}</div>
        </div>

        <div class="source-row">
          <span class="source-badge">${escapeHtml(meta.sourceLabelVi)}</span>
        </div>
      </section>
    `;
  }

  private renderCircuitsTab(): string {
    const circuits = this.dataset.circuits.filter((c) => c.status !== 'UNVERIFIED');
    const selected: CircuitRecord | undefined = this.dataset.circuitsById.get(this.selectedCircuitId) ?? circuits[0];
    if (!selected) return '';

    const states = this.dataset.switching_states.filter((s) => s.topology === selected.topology);
    const activeState = states.find((s) => s.id === this.selectedStateId) ?? states[0] ?? null;
    const wfs = this.dataset.waveforms.filter((w) => w.topology === selected.topology);

    const resolved = activeState ? resolveSwitchingConduction(activeState, this.phaseSigns) : null;
    const isParametric =
      activeState &&
      typeof activeState.gate === 'object' &&
      activeState.gate !== null &&
      'upper_bits' in activeState.gate;

    const svgHtml = renderCircuitSvg(selected, {
      hideTitle: false,
      conducting: resolved?.conductingDevices ?? [],
      gated: resolved?.gatedSwitches ?? [],
      conventionNote: selected.notes
        ? formatProseTerminology(selected.notes, { chapter: selected.chapter, topology: selected.topology })
        : undefined,
    });

    const pinSummary = selected.components
      .map((comp) => {
        const compName = comp.id === 'Vdc' ? 'U_d' : comp.id === 'AC' ? 'u_s' : comp.id;
        return `${compName}: nút ${comp.terminals[0]} → ${comp.terminals[1]}${comp.dot ? ` (cực chấm ở ${comp.dot})` : ''}`;
      })
      .join(' · ');
    const cInfo = CIRCUIT_RECOGNITION_VI[selected.id];

    return `
      <div class="circuit-explorer">
        <div class="circuit-picker-row">
          <label for="sel-circuit"><strong>Chọn mạch biến đổi (${circuits.length} mạch trong chương trình):</strong></label>
          <select id="sel-circuit" class="select-input">
            ${circuits
              .map(
                (c) =>
                  `<option value="${escapeHtml(c.id)}" ${c.id === selected.id ? 'selected' : ''}>[${escapeHtml(CHAPTER_LABELS[c.chapter] ?? c.chapter)}] ${escapeHtml(CIRCUIT_RECOGNITION_VI[c.id]?.displayName ?? c.name)} (${escapeHtml(c.english)}) – ${c.priority}</option>`,
              )
              .join('')}
          </select>
        </div>

        ${svgHtml}

        <div class="circuit-info-box">
          <div><strong>Đặc điểm nhận diện:</strong> ${renderRichText(cInfo?.recognition ?? formatProseTerminology(selected.recognition, { chapter: selected.chapter, topology: selected.topology }))}</div>
          <details class="vars-details" style="margin-top:6px">
            <summary>Cấu trúc đấu nối các phần tử (${selected.components.length} phần tử)</summary>
            <div class="muted tiny" style="margin-top:4px">${renderRichText(pinSummary)}</div>
          </details>
        </div>

        ${
          states.length > 0
            ? `<div class="state-explorer">
                <h4>Trạng thái đóng ngắt (${states.length}) — chọn để tô sáng van thực sự dẫn</h4>
                <div class="chip-grid compact">
                  ${states
                    .map(
                      (s) =>
                        `<button type="button" class="chip chip-sm ${activeState?.id === s.id ? 'active' : ''}" data-state-pick="${escapeHtml(s.id)}">${escapeHtml(formatSwitchingStateLabel(s))}</button>`,
                    )
                    .join('')}
                </div>
                ${
                  isParametric && activeState
                    ? `<div class="phase-sign-box">
                        <span class="small"><strong>Chiều dòng pha (xác định transistor hay diode đối song dẫn):</strong></span>
                        <div class="phase-sign-row">
                          ${(selected.topology === 'inv_half' ? ['A'] : ['A', 'B', 'C'])
                            .map(
                              (ph, idx) =>
                                `<button type="button" class="chip chip-sm ${this.phaseSigns[idx] > 0 ? 'active' : ''}" data-ref-phase="${idx}">i<sub>${ph}</sub> ${this.phaseSigns[idx] > 0 ? '> 0 (ra cực)' : '< 0 (vào cực)'}</button>`,
                            )
                            .join('')}
                        </div>
                      </div>`
                    : ''
                }
                ${
                  activeState && resolved
                    ? `<div class="sw-answer-block">
                        <div><strong>Khoảng làm việc:</strong> ${renderRichText(formatSwitchingIntervalVi(activeState.interval))} · <strong>Điều kiện:</strong> ${renderRichText(formatProseTerminology(activeState.conditions, { chapter: selected.chapter, topology: selected.topology }))}</div>
                        <div><strong>Trạng thái xung kích:</strong> ${escapeHtml(formatGateSummary(activeState.gate))}</div>
                        <div><strong>Linh kiện thực sự dẫn:</strong> ${
                          resolved.conductingDevices.length > 0
                            ? resolved.conductingDevices.map((d) => `<span class="badge badge-ok">${escapeHtml(d)}</span>`).join(' ')
                            : '<span class="muted">Không có (i = 0)</span>'
                        }</div>
                        ${resolved.notes.length > 0 ? `<ul class="sw-notes">${resolved.notes.map((n) => `<li>${renderRichText(n)}</li>`).join('')}</ul>` : ''}
                        <div><strong>Đường dòng:</strong> ${renderRichText(formatSwitchingCurrentPathVi(activeState.current_path, activeState.id))}</div>
                        ${
                          Object.keys(activeState.values).length > 0
                            ? `<div class="kv-chips">${Object.entries(activeState.values)
                                .map(([k, v]) => {
                                  const sigDisp = formatSignalDisplay(k);
                                  const valDisp = formatSwitchingValueExpr(k, v, selected.topology);
                                  return `<span class="kv-chip" title="${escapeHtml(sigDisp.nameVi)}"><strong>${sigDisp.symbolHtml}</strong> = ${renderRichText(valDisp)}</span>`;
                                })
                                .join('')}</div>`
                            : ''
                        }
                      </div>`
                    : ''
                }
              </div>`
            : `<div class="muted small">Mạch này hiện không có bảng phân tích trạng thái đóng ngắt chi tiết.</div>`
        }

        ${
          wfs.length > 0
            ? `<div class="wf-explorer">
                <div class="wf-explorer-head">
                  <h4>Dạng sóng chuẩn (${wfs.length})</h4>
                  <div class="chip-grid compact">
                    ${wfs
                      .map(
                        (w) =>
                          `<button type="button" class="chip chip-sm ${this.selectedWaveformId === w.id ? 'active' : ''}" data-wf-pick="${escapeHtml(w.id)}">${escapeHtml(formatWaveformLabel(w.id))}</button>`,
                      )
                      .join('')}
                  </div>
                </div>
                <div data-ref-wf-slot="1"><div class="loading-inline">Đang tải dạng sóng...</div></div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  private async mountCircuitWaveform(): Promise<void> {
    const slot = this.container.querySelector<HTMLElement>('[data-ref-wf-slot="1"]');
    if (!slot || !this.selectedWaveformId) return;
    const wfDef = this.dataset.waveformsById.get(this.selectedWaveformId);
    if (!wfDef) return;
    const samplesMap = await this.cb.getWaveformSamples();
    const computed = resolveWaveform(wfDef, samplesMap);
    mountWaveformChart(slot, computed, { interactive: true });
  }

  private renderMistakesTab(): string {
    return `
      <div class="mistakes-list">
        <p class="muted small">18 lỗi sai điển hình thường gặp khi giải bài tập và đề thi EE2021, kèm biểu hiện nhầm lẫn và cách phòng tránh.</p>
        ${this.dataset.personal_mistakes
          .map((m, idx) => {
            const qmId = `QM-${m.id}`;
            const hasDrill = this.dataset.questionsById.has(qmId);
            const mCopy = MISTAKE_DISPLAY_MAP[m.id];
            const title = mCopy?.title ?? formatProseTerminology(m.title);
            const evidence = mCopy?.evidence ?? formatProseTerminology(m.evidence);
            const remediation = mCopy?.remediation ?? formatProseTerminology(m.remediation);
            const catLabel = mCopy?.categoryVi ?? 'Nhóm lỗi ôn thi';
            return `
              <article class="mistake-card">
                <div class="formula-head">
                  <div><strong>${idx + 1}. ${renderRichText(title)}</strong></div>
                  <div class="formula-badges">
                    <span class="badge badge-muted">${escapeHtml(catLabel)}</span>
                    <span class="badge badge-prio">${m.priority}</span>
                  </div>
                </div>
                <div class="small"><strong>Biểu hiện thường gặp:</strong> ${renderRichText(evidence)}</div>
                <div class="small text-ok"><strong>Cách khắc phục:</strong> ${renderRichText(remediation)}</div>
                ${
                  hasDrill
                    ? `<div style="margin-top:0.5rem"><button type="button" class="btn btn-secondary btn-sm" data-drill-q="${escapeHtml(qmId)}">Làm ngay câu luyện lỗi này →</button></div>`
                    : ''
                }
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  private renderUnverifiedTab(): string {
    const unverifiedCircuits = this.dataset.circuits.filter((c) => c.status === 'UNVERIFIED');
    const unverifiedDisplay: Record<string, { topic: string; reason: string }> = {
      'U-AC3D': {
        topic: 'Bộ điều áp xoay chiều 3 pha tải đấu tam giác (Δ)',
        reason: 'Bài giảng Chương 5 xác nhận cấu hình 3 pha đấu sao (Y), chưa xác nhận đầy đủ cấu hình đấu tam giác nhánh độc lập trong phạm vi thi. Sơ đồ bên dưới chỉ để tham khảo.',
      },
      'U-PWM-FULL': {
        topic: 'Giá trị hiệu dụng toàn phần của PWM đơn cực với m_f hữu hạn bất kỳ',
        reason: 'Không có công thức đóng tổng quát trực tiếp trên slide giảng viên; công thức xấp xỉ cho m_f lớn được xếp vào kiến thức bổ trợ nâng cao (P3).',
      },
      'U-EXTRA-TABLE': {
        topic: 'Một số ô bậc cao (2m_f±3, 3m_f, 4m_f) trong bảng sóng hài bán cầu',
        reason: 'Một số ô chưa được liệt kê rõ trong bản trích xuất ban đầu nên giữ trống để tránh suy đoán; khi làm bài luôn đối chiếu bảng in kèm đề thi hoặc slide gốc.',
      },
      'U-OLD-Q': {
        topic: 'Các đề thi cuối kỳ các học kỳ khác ngoài HK241 và HK221',
        reason: 'Tài liệu gốc chưa đầy đủ cho toàn bộ các học kỳ cũ; không suy đoán cấu trúc đề năm nay từ số liệu thiếu.',
      },
      'U-DCM-RLE': {
        topic: 'Các trường hợp dòng gián đoạn (DCM) và đảo chiều dòng đặc biệt ở bộ băm xung tải R–L–E',
        reason: 'Phạm vi ôn tập chính tập trung ở trạng thái xác lập hai mức và điều kiện thông thường; các chế độ chuyển tiếp đặc biệt chưa được mô hình hóa đầy đủ.',
      },
    };
    const accessLabels: Record<string, string> = {
      full_text_in_chat: 'Đã đối chiếu nội dung văn bản',
      partial_text_in_chat: 'Đối chiếu một phần',
      image_and_text_in_chat: 'Đã đối chiếu hình ảnh & văn bản',
      slide_and_pdf_verified: 'Đã đối chiếu trực tiếp slide/PDF',
    };

    return `
      <div class="unverified-zone">
        <div class="unofficial-banner">
          <strong>MỤC CẦN KIỂM CHỨNG — KHÔNG RA ĐỀ MẶC ĐỊNH:</strong> Các nội dung dưới đây chưa được xác minh đầy đủ từ bài giảng gốc của giảng viên và được tách riêng hoàn toàn khỏi ngân hàng trắc nghiệm mặc định.
        </div>

        <h3>1. Các điểm cần lưu ý &amp; đối chiếu thêm (${this.dataset.unverified_notes.length} mục)</h3>
        <div class="formula-grid">
          ${this.dataset.unverified_notes
            .map((u) => {
              const copy = unverifiedDisplay[u.id];
              return `
              <article class="formula-card unverified-card">
                <div class="formula-head">
                  <strong>${renderRichText(copy?.topic ?? formatProseTerminology(u.topic))}</strong>
                  <span class="badge badge-status-unverified">Cần kiểm chứng</span>
                </div>
                <p class="small">${renderRichText(copy?.reason ?? formatProseTerminology(u.reason))}</p>
              </article>
            `;
            })
            .join('')}
        </div>

        <h3 style="margin-top:1.25rem">2. Sơ đồ tham khảo chưa thuộc phạm vi mặc định</h3>
        ${unverifiedCircuits
          .map((c) => {
            const cInfo = CIRCUIT_RECOGNITION_VI[c.id];
            return `
            <div class="unverified-card" style="padding:1rem;border-radius:12px">
              <div class="formula-head">
                <strong>${escapeHtml(cInfo?.displayName ?? c.name)}</strong>
                <span class="badge badge-status-unverified">Chỉ tham khảo</span>
              </div>
              <p class="small">${renderRichText(cInfo?.recognition ?? formatProseTerminology(c.notes))}</p>
              ${renderCircuitSvg(c, { hideTitle: false })}
            </div>
          `;
          })
          .join('')}

        <h3 style="margin-top:1.25rem">3. Danh mục tài liệu nguồn đối chiếu (${this.dataset.sources.length} nguồn)</h3>
        <div class="table-scroll">
          <table class="data-table compact">
            <thead><tr><th>Tài liệu</th><th>Trạng thái đối chiếu</th><th>Phạm vi trích dẫn</th></tr></thead>
            <tbody>
              ${this.dataset.sources
                .map((s) => {
                  const cleanTitle =
                    s.id === 'TABLE3'
                      ? 'Slide Chương 5 Phần 2 — Bảng 4.3 sóng hài SinPWM 3 pha (Slide 68)'
                      : s.title.replace(/image\([^)]*\)\.(webp|png|jpe?g)/gi, 'Ảnh chụp bài giảng / đề thi gốc');
                  const cleanLocator = s.locator
                    .replace(/image\([^)]*\)\.(webp|png|jpe?g)/gi, 'Ảnh chụp tài liệu gốc')
                    .replace(/user message images?/gi, 'Ảnh chụp bài giảng / đề thi');
                  return `
                  <tr>
                    <td><strong>${escapeHtml(cleanTitle)}</strong></td>
                    <td>${escapeHtml(accessLabels[s.access] ?? 'Tài liệu tham khảo')}</td>
                    <td class="muted small">${escapeHtml(cleanLocator)}</td>
                  </tr>
                `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    this.container.querySelector('[data-ref="home"]')?.addEventListener('click', () => this.cb.onExitHome());

    this.container.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as ReferenceTab;
        this.render();
      });
    });

    const searchInp = this.container.querySelector<HTMLInputElement>('[data-ref-search="1"]');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        const pos = searchInp.selectionStart ?? searchInp.value.length;
        this.searchQuery = searchInp.value;
        this.render();
        const nextInp = this.container.querySelector<HTMLInputElement>('[data-ref-search="1"]');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    const glossaryInp = this.container.querySelector<HTMLInputElement>('[data-glossary-search="1"]');
    if (glossaryInp) {
      glossaryInp.addEventListener('input', () => {
        const pos = glossaryInp.selectionStart ?? glossaryInp.value.length;
        this.glossaryQuery = glossaryInp.value;
        this.render();
        const nextInp = this.container.querySelector<HTMLInputElement>('[data-glossary-search="1"]');
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    this.container.querySelectorAll<HTMLButtonElement>('[data-glossary-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.glossaryCategory = btn.dataset.glossaryCat as 'all' | NotationGlossaryEntry['category'];
        this.render();
      });
    });

    this.container.querySelector<HTMLInputElement>('[data-ref-p3="1"]')?.addEventListener('change', (e) => {
      this.showP3 = (e.target as HTMLInputElement).checked;
      this.render();
    });

    // Harmonic table calculator inputs
    this.container.querySelectorAll<HTMLSelectElement>('[data-ht-row]').forEach((sel) => {
      sel.addEventListener('change', () => {
        this.tableCalcState[sel.dataset.htRow!].rowKey = sel.value;
        this.render();
      });
    });
    this.container.querySelectorAll<HTMLSelectElement>('[data-ht-ma]').forEach((sel) => {
      sel.addEventListener('change', () => {
        this.tableCalcState[sel.dataset.htMa!].maIdx = Number(sel.value);
        this.render();
      });
    });
    this.container.querySelectorAll<HTMLInputElement>('[data-ht-ud]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const val = Number(inp.value);
        if (Number.isFinite(val) && val > 0) {
          this.tableCalcState[inp.dataset.htUd!].ud = val;
          this.render();
        }
      });
    });

    // Circuit explorer
    this.container.querySelector<HTMLSelectElement>('#sel-circuit')?.addEventListener('change', (e) => {
      this.syncCircuitSelection((e.target as HTMLSelectElement).value);
      this.render();
    });
    this.container.querySelectorAll<HTMLButtonElement>('[data-state-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedStateId = btn.dataset.statePick!;
        this.render();
      });
    });
    this.container.querySelectorAll<HTMLButtonElement>('[data-wf-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedWaveformId = btn.dataset.wfPick!;
        this.render();
      });
    });
    this.container.querySelectorAll<HTMLButtonElement>('[data-ref-phase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.refPhase);
        this.phaseSigns[idx] = this.phaseSigns[idx] > 0 ? -1 : 1;
        this.render();
      });
    });

    // Practice mistake drill button
    this.container.querySelectorAll<HTMLButtonElement>('[data-drill-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onPracticeQuestionId(btn.dataset.drillQ!);
      });
    });
  }
}
