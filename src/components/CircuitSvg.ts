import type { CircuitComponent, CircuitRecord } from '../types';
import { escapeHtml } from '../lib/katexRender';
import { formatCircuitCompDisplay } from '../lib/notation';

export interface Pt {
  x: number;
  y: number;
}

export interface ComponentPlacement {
  p1: Pt; // terminal[0] position (positive / anode / switch terminal1)
  p2: Pt; // terminal[1] position (negative / cathode / switch terminal2)
  labelOffset?: Pt;
}

export interface CircuitLayout {
  width: number;
  height: number;
  /** Wires grouped by electrical node name: each entry is a polyline path belonging strictly to that node. */
  nodeWires: Record<string, Pt[][]>;
  /** Explicit junction dots ONLY where 3+ branches of the SAME electrical node meet. */
  junctions: Array<{ node: string; x: number; y: number }>;
  /** Named node labels rendered on schematic (P, 0, O, N, A, B, C, X, G, M...) */
  nodeLabels: Array<{ node: string; x: number; y: number; dx?: number; dy?: number }>;
  /** Exact terminal coordinates for every component id in circuit.components */
  components: Record<string, ComponentPlacement>;
  /** Optional transformer core bars */
  cores?: Array<{ x: number; y1: number; y2: number }>;
  /** Optional output voltage arrows */
  outputArrows?: Array<{ label: string; pPos: Pt; pNeg: Pt }>;
}

export interface CircuitRenderOptions {
  hideTitle?: boolean; // MUST be true during circuit_identification quiz before reveal
  conducting?: string[]; // component IDs actually conducting (highlighted green/amber)
  gated?: string[]; // component IDs with gate ON (shown with gate badge, separate from conduction!)
  conventionNote?: string;
}

/**
 * Generates clean, textbook-grade orthogonal schematic layouts for ALL 24 circuits in circuits.json.
 * Every component terminal pair (p1 -> p2) maps 1-to-1 to component.terminals[0] -> component.terminals[1]
 * without altering the electrical netlist.
 */
export function getCircuitLayout(circuit: CircuitRecord): CircuitLayout {
  switch (circuit.id) {
    case 'C-buck':
      return {
        width: 615,
        height: 250,
        components: {
          Vdc: { p1: { x: 70, y: 60 }, p2: { x: 70, y: 190 }, labelOffset: { x: -34, y: 0 } },
          S: { p1: { x: 115, y: 60 }, p2: { x: 205, y: 60 }, labelOffset: { x: 0, y: -22 } },
          D: { p1: { x: 235, y: 190 }, p2: { x: 235, y: 60 }, labelOffset: { x: -24, y: 0 } },
          L: { p1: { x: 265, y: 60 }, p2: { x: 365, y: 60 }, labelOffset: { x: 0, y: -20 } },
          C: { p1: { x: 405, y: 60 }, p2: { x: 405, y: 190 }, labelOffset: { x: -24, y: 0 } },
          R: { p1: { x: 485, y: 60 }, p2: { x: 485, y: 190 }, labelOffset: { x: -22, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 70, y: 60 }, { x: 115, y: 60 }]],
          X: [[{ x: 205, y: 60 }, { x: 265, y: 60 }]],
          O: [[{ x: 365, y: 60 }, { x: 485, y: 60 }]],
          '0': [[{ x: 70, y: 190 }, { x: 485, y: 190 }]],
        },
        junctions: [
          { node: 'X', x: 235, y: 60 },
          { node: '0', x: 235, y: 190 },
          { node: 'O', x: 405, y: 60 },
          { node: '0', x: 405, y: 190 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 48 },
          { node: 'X', x: 235, y: 46 },
          { node: 'O', x: 445, y: 48 },
          { node: '0', x: 92, y: 208 },
        ],
        outputArrows: [{ label: 'u_o (O−0)', pPos: { x: 525, y: 65 }, pNeg: { x: 525, y: 185 } }],
      };

    case 'C-boost':
      return {
        width: 615,
        height: 250,
        components: {
          Vdc: { p1: { x: 70, y: 60 }, p2: { x: 70, y: 190 }, labelOffset: { x: -34, y: 0 } },
          L: { p1: { x: 115, y: 60 }, p2: { x: 215, y: 60 }, labelOffset: { x: 0, y: -20 } },
          S: { p1: { x: 245, y: 60 }, p2: { x: 245, y: 190 }, labelOffset: { x: -26, y: 0 } },
          D: { p1: { x: 275, y: 60 }, p2: { x: 365, y: 60 }, labelOffset: { x: 0, y: -22 } },
          C: { p1: { x: 405, y: 60 }, p2: { x: 405, y: 190 }, labelOffset: { x: -24, y: 0 } },
          R: { p1: { x: 485, y: 60 }, p2: { x: 485, y: 190 }, labelOffset: { x: -22, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 70, y: 60 }, { x: 115, y: 60 }]],
          X: [[{ x: 215, y: 60 }, { x: 275, y: 60 }]],
          O: [[{ x: 365, y: 60 }, { x: 485, y: 60 }]],
          '0': [[{ x: 70, y: 190 }, { x: 485, y: 190 }]],
        },
        junctions: [
          { node: 'X', x: 245, y: 60 },
          { node: '0', x: 245, y: 190 },
          { node: 'O', x: 405, y: 60 },
          { node: '0', x: 405, y: 190 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 48 },
          { node: 'X', x: 245, y: 46 },
          { node: 'O', x: 445, y: 48 },
          { node: '0', x: 92, y: 208 },
        ],
        outputArrows: [{ label: 'u_o (O−0)', pPos: { x: 525, y: 65 }, pNeg: { x: 525, y: 185 } }],
      };

    case 'C-buckboost':
      // Netlist: Vdc(P,0), S(P,X), L(X,0), D(O,X) [anode=O, cathode=X], C(0,O) [+ at 0!], R(0,O)
      return {
        width: 635,
        height: 250,
        components: {
          Vdc: { p1: { x: 70, y: 60 }, p2: { x: 70, y: 190 }, labelOffset: { x: -34, y: 0 } },
          S: { p1: { x: 115, y: 60 }, p2: { x: 205, y: 60 }, labelOffset: { x: 0, y: -22 } },
          L: { p1: { x: 240, y: 60 }, p2: { x: 240, y: 190 }, labelOffset: { x: -24, y: 0 } },
          D: { p1: { x: 365, y: 60 }, p2: { x: 275, y: 60 }, labelOffset: { x: 0, y: -22 } }, // Anode O(right) -> Cathode X(left)
          C: { p1: { x: 405, y: 190 }, p2: { x: 405, y: 60 }, labelOffset: { x: -24, y: 0 } }, // + plate at node 0 (bottom)!
          R: { p1: { x: 485, y: 190 }, p2: { x: 485, y: 60 }, labelOffset: { x: -22, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 70, y: 60 }, { x: 115, y: 60 }]],
          X: [[{ x: 205, y: 60 }, { x: 275, y: 60 }]],
          O: [[{ x: 365, y: 60 }, { x: 485, y: 60 }]],
          '0': [[{ x: 70, y: 190 }, { x: 485, y: 190 }]],
        },
        junctions: [
          { node: 'X', x: 240, y: 60 },
          { node: '0', x: 240, y: 190 },
          { node: 'O', x: 405, y: 60 },
          { node: '0', x: 405, y: 190 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 48 },
          { node: 'X', x: 240, y: 46 },
          { node: 'O (−)', x: 445, y: 48 },
          { node: '0 (+C)', x: 405, y: 210 },
        ],
        outputArrows: [{ label: 'u_o (O−0 < 0)', pPos: { x: 525, y: 65 }, pNeg: { x: 525, y: 185 } }],
      };

    case 'C-chopper_buck':
      return {
        width: 560,
        height: 260,
        components: {
          Vdc: { p1: { x: 70, y: 55 }, p2: { x: 70, y: 205 }, labelOffset: { x: -34, y: 0 } },
          S1: { p1: { x: 120, y: 55 }, p2: { x: 220, y: 55 }, labelOffset: { x: 0, y: -22 } },
          D1: { p1: { x: 260, y: 205 }, p2: { x: 260, y: 55 }, labelOffset: { x: -24, y: 0 } },
          R: { p1: { x: 300, y: 55 }, p2: { x: 380, y: 55 }, labelOffset: { x: 0, y: -20 } },
          L: { p1: { x: 390, y: 55 }, p2: { x: 470, y: 55 }, labelOffset: { x: 0, y: -20 } },
          E: { p1: { x: 495, y: 80 }, p2: { x: 495, y: 180 }, labelOffset: { x: 28, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 70, y: 55 }, { x: 120, y: 55 }]],
          A: [[{ x: 220, y: 55 }, { x: 300, y: 55 }]],
          r: [[{ x: 380, y: 55 }, { x: 390, y: 55 }]],
          l: [[{ x: 470, y: 55 }, { x: 495, y: 55 }, { x: 495, y: 80 }]],
          '0': [[{ x: 70, y: 205 }, { x: 495, y: 205 }, { x: 495, y: 180 }]],
        },
        junctions: [
          { node: 'A', x: 260, y: 55 },
          { node: '0', x: 260, y: 205 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 44 },
          { node: 'A', x: 260, y: 42 },
          { node: 'r', x: 385, y: 74 },
          { node: 'l', x: 486, y: 44 },
          { node: '0', x: 92, y: 223 },
        ],
      };

    case 'C-chopper_boost':
      // Vdc(P,0), S2(A,0), D2(A,P), R(A,r), L(r,l), E(l,0)
      return {
        width: 560,
        height: 260,
        components: {
          Vdc: { p1: { x: 70, y: 55 }, p2: { x: 70, y: 205 }, labelOffset: { x: -34, y: 0 } },
          D2: { p1: { x: 220, y: 55 }, p2: { x: 130, y: 55 }, labelOffset: { x: 0, y: -22 } }, // Anode A -> Cathode P
          S2: { p1: { x: 260, y: 55 }, p2: { x: 260, y: 205 }, labelOffset: { x: -26, y: 0 } }, // A -> 0
          R: { p1: { x: 300, y: 55 }, p2: { x: 380, y: 55 }, labelOffset: { x: 0, y: -20 } },
          L: { p1: { x: 390, y: 55 }, p2: { x: 470, y: 55 }, labelOffset: { x: 0, y: -20 } },
          E: { p1: { x: 495, y: 80 }, p2: { x: 495, y: 180 }, labelOffset: { x: 28, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 70, y: 55 }, { x: 130, y: 55 }]],
          A: [[{ x: 220, y: 55 }, { x: 300, y: 55 }]],
          r: [[{ x: 380, y: 55 }, { x: 390, y: 55 }]],
          l: [[{ x: 470, y: 55 }, { x: 495, y: 55 }, { x: 495, y: 80 }]],
          '0': [[{ x: 70, y: 205 }, { x: 495, y: 205 }, { x: 495, y: 180 }]],
        },
        junctions: [
          { node: 'A', x: 260, y: 55 },
          { node: '0', x: 260, y: 205 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 44 },
          { node: 'A', x: 260, y: 42 },
          { node: 'r', x: 385, y: 74 },
          { node: 'l', x: 486, y: 44 },
          { node: '0', x: 92, y: 223 },
        ],
      };

    case 'C-chopper_current':
      // One full leg (S1/D1 upper, S2/D2 lower) + RLE to 0
      return {
        width: 560,
        height: 290,
        components: {
          Vdc: { p1: { x: 70, y: 45 }, p2: { x: 70, y: 245 }, labelOffset: { x: -34, y: 0 } },
          S1: { p1: { x: 180, y: 55 }, p2: { x: 180, y: 130 }, labelOffset: { x: -24, y: 0 } },
          D1: { p1: { x: 235, y: 130 }, p2: { x: 235, y: 55 }, labelOffset: { x: 24, y: 0 } },
          S2: { p1: { x: 180, y: 160 }, p2: { x: 180, y: 235 }, labelOffset: { x: -24, y: 0 } },
          D2: { p1: { x: 235, y: 235 }, p2: { x: 235, y: 160 }, labelOffset: { x: 24, y: 0 } },
          R: { p1: { x: 280, y: 145 }, p2: { x: 360, y: 145 }, labelOffset: { x: 0, y: -20 } },
          L: { p1: { x: 375, y: 145 }, p2: { x: 455, y: 145 }, labelOffset: { x: 0, y: -20 } },
          E: { p1: { x: 495, y: 165 }, p2: { x: 495, y: 235 }, labelOffset: { x: 28, y: 0 } },
        },
        nodeWires: {
          P: [
            [{ x: 70, y: 45 }, { x: 235, y: 45 }, { x: 235, y: 55 }],
            [{ x: 180, y: 45 }, { x: 180, y: 55 }],
          ],
          A: [
            [{ x: 180, y: 130 }, { x: 180, y: 160 }],
            [{ x: 235, y: 130 }, { x: 235, y: 160 }],
            [{ x: 180, y: 145 }, { x: 280, y: 145 }],
          ],
          r: [[{ x: 360, y: 145 }, { x: 375, y: 145 }]],
          l: [[{ x: 455, y: 145 }, { x: 495, y: 145 }, { x: 495, y: 165 }]],
          '0': [
            [{ x: 70, y: 245 }, { x: 495, y: 245 }, { x: 495, y: 235 }],
            [{ x: 180, y: 235 }, { x: 180, y: 245 }],
            [{ x: 235, y: 235 }, { x: 235, y: 245 }],
          ],
        },
        junctions: [
          { node: 'P', x: 180, y: 45 },
          { node: 'A', x: 180, y: 145 },
          { node: 'A', x: 235, y: 145 },
          { node: '0', x: 180, y: 245 },
          { node: '0', x: 235, y: 245 },
        ],
        nodeLabels: [
          { node: 'P', x: 110, y: 36 },
          { node: 'A', x: 256, y: 136 },
          { node: '0', x: 110, y: 263 },
        ],
      };

    case 'C-chopper_voltage':
      // S1(P,A), D4(0,A), D3(B,P), S2(B,0), load R(A,r)-L(r,l)-E(l,B)
      return {
        width: 580,
        height: 290,
        components: {
          Vdc: { p1: { x: 65, y: 45 }, p2: { x: 65, y: 245 }, labelOffset: { x: -32, y: 0 } },
          S1: { p1: { x: 170, y: 55 }, p2: { x: 170, y: 130 }, labelOffset: { x: -24, y: 0 } },
          D4: { p1: { x: 170, y: 235 }, p2: { x: 170, y: 160 }, labelOffset: { x: -24, y: 0 } },
          D3: { p1: { x: 490, y: 130 }, p2: { x: 490, y: 55 }, labelOffset: { x: 24, y: 0 } },
          S2: { p1: { x: 490, y: 160 }, p2: { x: 490, y: 235 }, labelOffset: { x: 24, y: 0 } },
          R: { p1: { x: 205, y: 145 }, p2: { x: 280, y: 145 }, labelOffset: { x: 0, y: -20 } },
          L: { p1: { x: 295, y: 145 }, p2: { x: 375, y: 145 }, labelOffset: { x: 0, y: -20 } },
          E: { p1: { x: 390, y: 145 }, p2: { x: 455, y: 145 }, labelOffset: { x: 0, y: -22 } },
        },
        nodeWires: {
          P: [
            [{ x: 65, y: 45 }, { x: 490, y: 45 }, { x: 490, y: 55 }],
            [{ x: 170, y: 45 }, { x: 170, y: 55 }],
          ],
          '0': [
            [{ x: 65, y: 245 }, { x: 490, y: 245 }, { x: 490, y: 235 }],
            [{ x: 170, y: 235 }, { x: 170, y: 245 }],
          ],
          A: [
            [{ x: 170, y: 130 }, { x: 170, y: 160 }],
            [{ x: 170, y: 145 }, { x: 205, y: 145 }],
          ],
          r: [[{ x: 280, y: 145 }, { x: 295, y: 145 }]],
          l: [[{ x: 375, y: 145 }, { x: 390, y: 145 }]],
          B: [
            [{ x: 490, y: 130 }, { x: 490, y: 160 }],
            [{ x: 455, y: 145 }, { x: 490, y: 145 }],
          ],
        },
        junctions: [
          { node: 'P', x: 170, y: 45 },
          { node: '0', x: 170, y: 245 },
          { node: 'A', x: 170, y: 145 },
          { node: 'B', x: 490, y: 145 },
        ],
        nodeLabels: [
          { node: 'P', x: 110, y: 36 },
          { node: 'A', x: 185, y: 135 },
          { node: 'B', x: 472, y: 135 },
          { node: '0', x: 110, y: 263 },
        ],
      };

    case 'C-chopper_h':
    case 'C-inv_h': {
      const hasE = circuit.id === 'C-chopper_h';
      const comps: Record<string, ComponentPlacement> = {
        Vdc: { p1: { x: 55, y: 45 }, p2: { x: 55, y: 255 }, labelOffset: { x: -30, y: 0 } },
        S1: { p1: { x: 145, y: 55 }, p2: { x: 145, y: 135 }, labelOffset: { x: -24, y: 0 } },
        D1: { p1: { x: 195, y: 135 }, p2: { x: 195, y: 55 }, labelOffset: { x: 22, y: 0 } },
        S4: { p1: { x: 145, y: 165 }, p2: { x: 145, y: 245 }, labelOffset: { x: -24, y: 0 } },
        D4: { p1: { x: 195, y: 245 }, p2: { x: 195, y: 165 }, labelOffset: { x: 22, y: 0 } },
        S3: { p1: { x: 475, y: 55 }, p2: { x: 475, y: 135 }, labelOffset: { x: -24, y: 0 } },
        D3: { p1: { x: 525, y: 135 }, p2: { x: 525, y: 55 }, labelOffset: { x: 22, y: 0 } },
        S2: { p1: { x: 475, y: 165 }, p2: { x: 475, y: 245 }, labelOffset: { x: -24, y: 0 } },
        D2: { p1: { x: 525, y: 245 }, p2: { x: 525, y: 165 }, labelOffset: { x: 22, y: 0 } },
      };
      const nodeWires: Record<string, Pt[][]> = {
        P: [
          [{ x: 55, y: 45 }, { x: 525, y: 45 }, { x: 525, y: 55 }],
          [{ x: 145, y: 45 }, { x: 145, y: 55 }],
          [{ x: 195, y: 45 }, { x: 195, y: 55 }],
          [{ x: 475, y: 45 }, { x: 475, y: 55 }],
        ],
        '0': [
          [{ x: 55, y: 255 }, { x: 525, y: 255 }, { x: 525, y: 245 }],
          [{ x: 145, y: 245 }, { x: 145, y: 255 }],
          [{ x: 195, y: 245 }, { x: 195, y: 255 }],
          [{ x: 475, y: 245 }, { x: 475, y: 255 }],
        ],
        A: [
          [{ x: 145, y: 135 }, { x: 145, y: 165 }],
          [{ x: 195, y: 135 }, { x: 195, y: 165 }],
          [{ x: 145, y: 150 }, { x: 225, y: 150 }],
        ],
        B: [
          [{ x: 475, y: 135 }, { x: 475, y: 165 }],
          [{ x: 525, y: 135 }, { x: 525, y: 165 }],
          [{ x: 445, y: 150 }, { x: 525, y: 150 }],
        ],
      };

      if (hasE) {
        comps.R = { p1: { x: 225, y: 150 }, p2: { x: 290, y: 150 }, labelOffset: { x: 0, y: -20 } };
        comps.L = { p1: { x: 300, y: 150 }, p2: { x: 370, y: 150 }, labelOffset: { x: 0, y: -20 } };
        comps.E = { p1: { x: 380, y: 150 }, p2: { x: 445, y: 150 }, labelOffset: { x: 0, y: -22 } };
        nodeWires.r = [[{ x: 290, y: 150 }, { x: 300, y: 150 }]];
        nodeWires.l = [[{ x: 370, y: 150 }, { x: 380, y: 150 }]];
      } else {
        comps.R = { p1: { x: 240, y: 150 }, p2: { x: 325, y: 150 }, labelOffset: { x: 0, y: -20 } };
        comps.L = { p1: { x: 340, y: 150 }, p2: { x: 430, y: 150 }, labelOffset: { x: 0, y: -20 } };
        nodeWires.A.push([{ x: 225, y: 150 }, { x: 240, y: 150 }]);
        nodeWires.r = [[{ x: 325, y: 150 }, { x: 340, y: 150 }]];
        nodeWires.B.push([{ x: 430, y: 150 }, { x: 445, y: 150 }]);
      }

      return {
        width: 580,
        height: 295,
        components: comps,
        nodeWires,
        junctions: [
          { node: 'P', x: 145, y: 45 },
          { node: 'P', x: 195, y: 45 },
          { node: 'P', x: 475, y: 45 },
          { node: '0', x: 145, y: 255 },
          { node: '0', x: 195, y: 255 },
          { node: '0', x: 475, y: 255 },
          { node: 'A', x: 145, y: 150 },
          { node: 'A', x: 195, y: 150 },
          { node: 'B', x: 475, y: 150 },
          { node: 'B', x: 525, y: 150 },
        ],
        nodeLabels: [
          { node: 'P', x: 95, y: 36 },
          { node: 'A', x: 212, y: 140 },
          { node: 'B', x: 458, y: 140 },
          { node: '0', x: 95, y: 273 },
        ],
      };
    }

    case 'C-inv_half':
      // Vdc(P,0), C1(P,O), C2(O,0), S1(P,A), D1(A,P), S4(A,0), D4(0,A), R(A,r), L(r,O)
      return {
        width: 560,
        height: 295,
        components: {
          Vdc: { p1: { x: 55, y: 45 }, p2: { x: 55, y: 255 }, labelOffset: { x: -30, y: 0 } },
          C1: { p1: { x: 135, y: 55 }, p2: { x: 135, y: 140 }, labelOffset: { x: -24, y: 0 } },
          C2: { p1: { x: 135, y: 160 }, p2: { x: 135, y: 245 }, labelOffset: { x: -24, y: 0 } },
          S1: { p1: { x: 430, y: 55 }, p2: { x: 430, y: 140 }, labelOffset: { x: -24, y: 0 } },
          D1: { p1: { x: 485, y: 140 }, p2: { x: 485, y: 55 }, labelOffset: { x: 24, y: 0 } },
          S4: { p1: { x: 430, y: 160 }, p2: { x: 430, y: 245 }, labelOffset: { x: -24, y: 0 } },
          D4: { p1: { x: 485, y: 245 }, p2: { x: 485, y: 160 }, labelOffset: { x: 24, y: 0 } },
          L: { p1: { x: 280, y: 150 }, p2: { x: 185, y: 150 }, labelOffset: { x: 0, y: -20 } }, // r -> O
          R: { p1: { x: 390, y: 150 }, p2: { x: 300, y: 150 }, labelOffset: { x: 0, y: -20 } }, // A -> r
        },
        nodeWires: {
          P: [
            [{ x: 55, y: 45 }, { x: 485, y: 45 }, { x: 485, y: 55 }],
            [{ x: 135, y: 45 }, { x: 135, y: 55 }],
            [{ x: 430, y: 45 }, { x: 430, y: 55 }],
          ],
          '0': [
            [{ x: 55, y: 255 }, { x: 485, y: 255 }, { x: 485, y: 245 }],
            [{ x: 135, y: 245 }, { x: 135, y: 255 }],
            [{ x: 430, y: 245 }, { x: 430, y: 255 }],
          ],
          O: [
            [{ x: 135, y: 140 }, { x: 135, y: 160 }],
            [{ x: 135, y: 150 }, { x: 185, y: 150 }],
          ],
          r: [[{ x: 280, y: 150 }, { x: 300, y: 150 }]],
          A: [
            [{ x: 430, y: 140 }, { x: 430, y: 160 }],
            [{ x: 485, y: 140 }, { x: 485, y: 160 }],
            [{ x: 390, y: 150 }, { x: 485, y: 150 }],
          ],
        },
        junctions: [
          { node: 'P', x: 135, y: 45 },
          { node: 'P', x: 430, y: 45 },
          { node: '0', x: 135, y: 255 },
          { node: '0', x: 430, y: 255 },
          { node: 'O', x: 135, y: 150 },
          { node: 'A', x: 430, y: 150 },
          { node: 'A', x: 485, y: 150 },
        ],
        nodeLabels: [
          { node: 'P', x: 92, y: 36 },
          { node: 'O (mid)', x: 156, y: 137 },
          { node: 'A', x: 412, y: 137 },
          { node: '0', x: 92, y: 273 },
        ],
      };

    case 'C-inv_3y':
      // 3 legs + Y load with isolated neutral N (no crossing dots!)
      return {
        width: 680,
        height: 310,
        components: {
          Vdc: { p1: { x: 45, y: 40 }, p2: { x: 45, y: 270 }, labelOffset: { x: -26, y: 0 } },
          // Leg A
          S1: { p1: { x: 115, y: 50 }, p2: { x: 115, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D1: { p1: { x: 152, y: 120 }, p2: { x: 152, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S4: { p1: { x: 115, y: 190 }, p2: { x: 115, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D4: { p1: { x: 152, y: 260 }, p2: { x: 152, y: 190 }, labelOffset: { x: 18, y: 0 } },
          // Leg B
          S3: { p1: { x: 220, y: 50 }, p2: { x: 220, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D3: { p1: { x: 257, y: 120 }, p2: { x: 257, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S6: { p1: { x: 220, y: 190 }, p2: { x: 220, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D6: { p1: { x: 257, y: 260 }, p2: { x: 257, y: 190 }, labelOffset: { x: 18, y: 0 } },
          // Leg C
          S5: { p1: { x: 325, y: 50 }, p2: { x: 325, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D5: { p1: { x: 362, y: 120 }, p2: { x: 362, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S2: { p1: { x: 325, y: 190 }, p2: { x: 325, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D2: { p1: { x: 362, y: 260 }, p2: { x: 362, y: 190 }, labelOffset: { x: 18, y: 0 } },
          // Y Load branches
          RA: { p1: { x: 435, y: 95 }, p2: { x: 500, y: 95 }, labelOffset: { x: 0, y: -16 } },
          LA: { p1: { x: 515, y: 95 }, p2: { x: 585, y: 95 }, labelOffset: { x: 0, y: -16 } },
          RB: { p1: { x: 435, y: 155 }, p2: { x: 500, y: 155 }, labelOffset: { x: 0, y: -16 } },
          LB: { p1: { x: 515, y: 155 }, p2: { x: 585, y: 155 }, labelOffset: { x: 0, y: -16 } },
          RC: { p1: { x: 435, y: 215 }, p2: { x: 500, y: 215 }, labelOffset: { x: 0, y: -16 } },
          LC: { p1: { x: 515, y: 215 }, p2: { x: 585, y: 215 }, labelOffset: { x: 0, y: -16 } },
        },
        nodeWires: {
          P: [
            [{ x: 45, y: 40 }, { x: 362, y: 40 }, { x: 362, y: 50 }],
            [{ x: 115, y: 40 }, { x: 115, y: 50 }],
            [{ x: 152, y: 40 }, { x: 152, y: 50 }],
            [{ x: 220, y: 40 }, { x: 220, y: 50 }],
            [{ x: 257, y: 40 }, { x: 257, y: 50 }],
            [{ x: 325, y: 40 }, { x: 325, y: 50 }],
          ],
          '0': [
            [{ x: 45, y: 270 }, { x: 362, y: 270 }, { x: 362, y: 260 }],
            [{ x: 115, y: 260 }, { x: 115, y: 270 }],
            [{ x: 152, y: 260 }, { x: 152, y: 270 }],
            [{ x: 220, y: 260 }, { x: 220, y: 270 }],
            [{ x: 257, y: 260 }, { x: 257, y: 270 }],
            [{ x: 325, y: 260 }, { x: 325, y: 270 }],
          ],
          A: [
            [{ x: 115, y: 120 }, { x: 115, y: 190 }],
            [{ x: 152, y: 120 }, { x: 152, y: 190 }],
            [{ x: 115, y: 135 }, { x: 390, y: 135 }, { x: 390, y: 95 }, { x: 435, y: 95 }],
          ],
          B: [
            [{ x: 220, y: 120 }, { x: 220, y: 190 }],
            [{ x: 257, y: 120 }, { x: 257, y: 190 }],
            [{ x: 220, y: 155 }, { x: 435, y: 155 }],
          ],
          C: [
            [{ x: 325, y: 120 }, { x: 325, y: 190 }],
            [{ x: 362, y: 120 }, { x: 362, y: 190 }],
            [{ x: 325, y: 175 }, { x: 390, y: 175 }, { x: 390, y: 215 }, { x: 435, y: 215 }],
          ],
          rA: [[{ x: 500, y: 95 }, { x: 515, y: 95 }]],
          rB: [[{ x: 500, y: 155 }, { x: 515, y: 155 }]],
          rC: [[{ x: 500, y: 215 }, { x: 515, y: 215 }]],
          N: [
            [{ x: 585, y: 95 }, { x: 630, y: 95 }, { x: 630, y: 215 }, { x: 585, y: 215 }],
            [{ x: 585, y: 155 }, { x: 630, y: 155 }],
          ],
        },
        junctions: [
          { node: 'P', x: 115, y: 40 },
          { node: 'P', x: 152, y: 40 },
          { node: 'P', x: 220, y: 40 },
          { node: 'P', x: 257, y: 40 },
          { node: 'P', x: 325, y: 40 },
          { node: '0', x: 115, y: 270 },
          { node: '0', x: 152, y: 270 },
          { node: '0', x: 220, y: 270 },
          { node: '0', x: 257, y: 270 },
          { node: '0', x: 325, y: 270 },
          { node: 'A', x: 115, y: 135 },
          { node: 'A', x: 152, y: 135 },
          { node: 'B', x: 220, y: 155 },
          { node: 'B', x: 257, y: 155 },
          { node: 'C', x: 325, y: 175 },
          { node: 'C', x: 362, y: 175 },
          { node: 'N', x: 630, y: 155 },
        ],
        nodeLabels: [
          { node: 'P', x: 75, y: 31 },
          { node: '0', x: 75, y: 288 },
          { node: 'A', x: 412, y: 86 },
          { node: 'B', x: 412, y: 146 },
          { node: 'C', x: 412, y: 206 },
          { node: 'N (nổi)', x: 642, y: 140 },
        ],
      };

    case 'C-inv_3delta':
      return {
        width: 680,
        height: 315,
        components: {
          Vdc: { p1: { x: 45, y: 40 }, p2: { x: 45, y: 270 }, labelOffset: { x: -26, y: 0 } },
          S1: { p1: { x: 110, y: 50 }, p2: { x: 110, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D1: { p1: { x: 145, y: 120 }, p2: { x: 145, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S4: { p1: { x: 110, y: 190 }, p2: { x: 110, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D4: { p1: { x: 145, y: 260 }, p2: { x: 145, y: 190 }, labelOffset: { x: 18, y: 0 } },
          S3: { p1: { x: 210, y: 50 }, p2: { x: 210, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D3: { p1: { x: 245, y: 120 }, p2: { x: 245, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S6: { p1: { x: 210, y: 190 }, p2: { x: 210, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D6: { p1: { x: 245, y: 260 }, p2: { x: 245, y: 190 }, labelOffset: { x: 18, y: 0 } },
          S5: { p1: { x: 310, y: 50 }, p2: { x: 310, y: 120 }, labelOffset: { x: -20, y: 0 } },
          D5: { p1: { x: 345, y: 120 }, p2: { x: 345, y: 50 }, labelOffset: { x: 18, y: 0 } },
          S2: { p1: { x: 310, y: 190 }, p2: { x: 310, y: 260 }, labelOffset: { x: -20, y: 0 } },
          D2: { p1: { x: 345, y: 260 }, p2: { x: 345, y: 190 }, labelOffset: { x: 18, y: 0 } },
          // Delta load: A->rA->B (vertical left), B->rB->C (vertical right-bottom), C->rC->A (outer right loop)
          RA: { p1: { x: 465, y: 65 }, p2: { x: 465, y: 112 }, labelOffset: { x: -22, y: 0 } },
          LA: { p1: { x: 465, y: 122 }, p2: { x: 465, y: 165 }, labelOffset: { x: -22, y: 0 } },
          RB: { p1: { x: 465, y: 175 }, p2: { x: 465, y: 222 }, labelOffset: { x: -22, y: 0 } },
          LB: { p1: { x: 465, y: 232 }, p2: { x: 465, y: 275 }, labelOffset: { x: -22, y: 0 } },
          RC: { p1: { x: 605, y: 255 }, p2: { x: 605, y: 175 }, labelOffset: { x: 24, y: 0 } },
          LC: { p1: { x: 605, y: 160 }, p2: { x: 605, y: 80 }, labelOffset: { x: 24, y: 0 } },
        },
        nodeWires: {
          P: [
            [{ x: 45, y: 40 }, { x: 345, y: 40 }, { x: 345, y: 50 }],
            [{ x: 110, y: 40 }, { x: 110, y: 50 }],
            [{ x: 145, y: 40 }, { x: 145, y: 50 }],
            [{ x: 210, y: 40 }, { x: 210, y: 50 }],
            [{ x: 245, y: 40 }, { x: 245, y: 50 }],
            [{ x: 310, y: 40 }, { x: 310, y: 50 }],
          ],
          '0': [
            [{ x: 45, y: 270 }, { x: 345, y: 270 }, { x: 345, y: 260 }],
            [{ x: 110, y: 260 }, { x: 110, y: 270 }],
            [{ x: 145, y: 260 }, { x: 145, y: 270 }],
            [{ x: 210, y: 260 }, { x: 210, y: 270 }],
            [{ x: 245, y: 260 }, { x: 245, y: 270 }],
            [{ x: 310, y: 260 }, { x: 310, y: 270 }],
          ],
          A: [
            [{ x: 110, y: 120 }, { x: 110, y: 190 }],
            [{ x: 145, y: 120 }, { x: 145, y: 190 }],
            [{ x: 110, y: 135 }, { x: 390, y: 135 }, { x: 390, y: 55 }, { x: 605, y: 55 }, { x: 605, y: 80 }],
            [{ x: 465, y: 55 }, { x: 465, y: 65 }],
          ],
          B: [
            [{ x: 210, y: 120 }, { x: 210, y: 190 }],
            [{ x: 245, y: 120 }, { x: 245, y: 190 }],
            [{ x: 210, y: 170 }, { x: 465, y: 170 }],
            [{ x: 465, y: 165 }, { x: 465, y: 175 }],
          ],
          C: [
            [{ x: 310, y: 120 }, { x: 310, y: 190 }],
            [{ x: 345, y: 120 }, { x: 345, y: 190 }],
            [{ x: 310, y: 195 }, { x: 390, y: 195 }, { x: 390, y: 285 }, { x: 605, y: 285 }, { x: 605, y: 255 }],
            [{ x: 465, y: 275 }, { x: 465, y: 285 }],
          ],
          rA: [[{ x: 465, y: 112 }, { x: 465, y: 122 }]],
          rB: [[{ x: 465, y: 222 }, { x: 465, y: 232 }]],
          rC: [[{ x: 605, y: 175 }, { x: 605, y: 160 }]],
        },
        junctions: [
          { node: 'P', x: 110, y: 40 },
          { node: 'P', x: 145, y: 40 },
          { node: 'P', x: 210, y: 40 },
          { node: 'P', x: 245, y: 40 },
          { node: 'P', x: 310, y: 40 },
          { node: '0', x: 110, y: 270 },
          { node: '0', x: 145, y: 270 },
          { node: '0', x: 210, y: 270 },
          { node: '0', x: 245, y: 270 },
          { node: '0', x: 310, y: 270 },
          { node: 'A', x: 110, y: 135 },
          { node: 'A', x: 145, y: 135 },
          { node: 'A', x: 465, y: 55 },
          { node: 'B', x: 210, y: 170 },
          { node: 'B', x: 245, y: 170 },
          { node: 'B', x: 465, y: 170 },
          { node: 'C', x: 310, y: 195 },
          { node: 'C', x: 345, y: 195 },
          { node: 'C', x: 465, y: 285 },
        ],
        nodeLabels: [
          { node: 'P', x: 75, y: 31 },
          { node: '0', x: 75, y: 288 },
          { node: 'A', x: 465, y: 44 },
          { node: 'B', x: 486, y: 174 },
          { node: 'C', x: 465, y: 302 },
        ],
      };

    case 'C-ac_scr':
      return {
        width: 540,
        height: 230,
        components: {
          AC: { p1: { x: 70, y: 65 }, p2: { x: 70, y: 185 }, labelOffset: { x: -34, y: 0 } },
          T1: { p1: { x: 155, y: 45 }, p2: { x: 255, y: 45 }, labelOffset: { x: 0, y: -20 } },
          T2: { p1: { x: 255, y: 95 }, p2: { x: 155, y: 95 }, labelOffset: { x: 0, y: 24 } },
          R: { p1: { x: 325, y: 65 }, p2: { x: 405, y: 65 }, labelOffset: { x: 0, y: -20 } },
          L: { p1: { x: 450, y: 85 }, p2: { x: 450, y: 165 }, labelOffset: { x: 26, y: 0 } },
        },
        nodeWires: {
          P: [
            [{ x: 70, y: 65 }, { x: 135, y: 65 }],
            [{ x: 135, y: 45 }, { x: 135, y: 95 }],
            [{ x: 135, y: 45 }, { x: 155, y: 45 }],
            [{ x: 135, y: 95 }, { x: 155, y: 95 }],
          ],
          X: [
            [{ x: 255, y: 45 }, { x: 275, y: 45 }, { x: 275, y: 95 }, { x: 255, y: 95 }],
            [{ x: 275, y: 65 }, { x: 325, y: 65 }],
          ],
          r: [[{ x: 405, y: 65 }, { x: 450, y: 65 }, { x: 450, y: 85 }]],
          '0': [[{ x: 70, y: 185 }, { x: 450, y: 185 }, { x: 450, y: 165 }]],
        },
        junctions: [
          { node: 'P', x: 135, y: 65 },
          { node: 'X', x: 275, y: 65 },
        ],
        nodeLabels: [
          { node: 'P', x: 100, y: 55 },
          { node: 'X', x: 298, y: 55 },
          { node: 'r', x: 446, y: 55 },
          { node: '0', x: 100, y: 204 },
        ],
      };

    case 'C-ac_ssr':
    case 'C-ac_semiscr': {
      const secondId = circuit.id === 'C-ac_ssr' ? 'T2' : 'D2';
      return {
        width: 520,
        height: 230,
        components: {
          AC: { p1: { x: 75, y: 65 }, p2: { x: 75, y: 185 }, labelOffset: { x: -34, y: 0 } },
          T1: { p1: { x: 160, y: 45 }, p2: { x: 260, y: 45 }, labelOffset: { x: 0, y: -20 } },
          [secondId]: { p1: { x: 260, y: 95 }, p2: { x: 160, y: 95 }, labelOffset: { x: 0, y: 24 } },
          R: { p1: { x: 410, y: 80 }, p2: { x: 410, y: 170 }, labelOffset: { x: 26, y: 0 } },
        },
        nodeWires: {
          P: [
            [{ x: 75, y: 65 }, { x: 140, y: 65 }],
            [{ x: 140, y: 45 }, { x: 140, y: 95 }],
            [{ x: 140, y: 45 }, { x: 160, y: 45 }],
            [{ x: 140, y: 95 }, { x: 160, y: 95 }],
          ],
          X: [
            [{ x: 260, y: 45 }, { x: 280, y: 45 }, { x: 280, y: 95 }, { x: 260, y: 95 }],
            [{ x: 280, y: 65 }, { x: 410, y: 65 }, { x: 410, y: 80 }],
          ],
          '0': [[{ x: 75, y: 185 }, { x: 410, y: 185 }, { x: 410, y: 170 }]],
        },
        junctions: [
          { node: 'P', x: 140, y: 65 },
          { node: 'X', x: 280, y: 65 },
        ],
        nodeLabels: [
          { node: 'P', x: 102, y: 55 },
          { node: 'X', x: 330, y: 55 },
          { node: '0', x: 102, y: 204 },
        ],
      };
    }

    case 'C-ac_triac':
      return {
        width: 500,
        height: 220,
        components: {
          AC: { p1: { x: 80, y: 65 }, p2: { x: 80, y: 175 }, labelOffset: { x: -34, y: 0 } },
          TR: { p1: { x: 175, y: 65 }, p2: { x: 285, y: 65 }, labelOffset: { x: 0, y: -24 } },
          R: { p1: { x: 390, y: 80 }, p2: { x: 390, y: 160 }, labelOffset: { x: 26, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 80, y: 65 }, { x: 175, y: 65 }]],
          X: [[{ x: 285, y: 65 }, { x: 390, y: 65 }, { x: 390, y: 80 }]],
          '0': [[{ x: 80, y: 175 }, { x: 390, y: 175 }, { x: 390, y: 160 }]],
        },
        junctions: [],
        nodeLabels: [
          { node: 'P', x: 120, y: 55 },
          { node: 'X', x: 335, y: 55 },
          { node: '0', x: 120, y: 194 },
        ],
      };

    case 'C-ac_3y':
      // 3 AC sources (A,B,C to O), 3 antiparallel SCR pairs (A-xA, B-xB, C-xC), 3 RL loads to floating N
      return {
        width: 680,
        height: 320,
        components: {
          ACA: { p1: { x: 135, y: 65 }, p2: { x: 55, y: 65 }, labelOffset: { x: 0, y: -22 } },
          ACB: { p1: { x: 135, y: 160 }, p2: { x: 55, y: 160 }, labelOffset: { x: 0, y: -22 } },
          ACC: { p1: { x: 135, y: 255 }, p2: { x: 55, y: 255 }, labelOffset: { x: 0, y: -22 } },
          'TA+': { p1: { x: 215, y: 45 }, p2: { x: 300, y: 45 }, labelOffset: { x: 0, y: -15 } },
          'TA-': { p1: { x: 300, y: 85 }, p2: { x: 215, y: 85 }, labelOffset: { x: 0, y: 18 } },
          'TB+': { p1: { x: 215, y: 140 }, p2: { x: 300, y: 140 }, labelOffset: { x: 0, y: -15 } },
          'TB-': { p1: { x: 300, y: 180 }, p2: { x: 215, y: 180 }, labelOffset: { x: 0, y: 18 } },
          'TC+': { p1: { x: 215, y: 235 }, p2: { x: 300, y: 235 }, labelOffset: { x: 0, y: -15 } },
          'TC-': { p1: { x: 300, y: 275 }, p2: { x: 215, y: 275 }, labelOffset: { x: 0, y: 18 } },
          RA: { p1: { x: 365, y: 65 }, p2: { x: 445, y: 65 }, labelOffset: { x: 0, y: -16 } },
          LA: { p1: { x: 465, y: 65 }, p2: { x: 555, y: 65 }, labelOffset: { x: 0, y: -16 } },
          RB: { p1: { x: 365, y: 160 }, p2: { x: 445, y: 160 }, labelOffset: { x: 0, y: -16 } },
          LB: { p1: { x: 465, y: 160 }, p2: { x: 555, y: 160 }, labelOffset: { x: 0, y: -16 } },
          RC: { p1: { x: 365, y: 255 }, p2: { x: 445, y: 255 }, labelOffset: { x: 0, y: -16 } },
          LC: { p1: { x: 465, y: 255 }, p2: { x: 555, y: 255 }, labelOffset: { x: 0, y: -16 } },
        },
        nodeWires: {
          O: [[{ x: 55, y: 65 }, { x: 55, y: 255 }]],
          A: [
            [{ x: 135, y: 65 }, { x: 195, y: 65 }],
            [{ x: 195, y: 45 }, { x: 195, y: 85 }],
            [{ x: 195, y: 45 }, { x: 215, y: 45 }],
            [{ x: 195, y: 85 }, { x: 215, y: 85 }],
          ],
          B: [
            [{ x: 135, y: 160 }, { x: 195, y: 160 }],
            [{ x: 195, y: 140 }, { x: 195, y: 180 }],
            [{ x: 195, y: 140 }, { x: 215, y: 140 }],
            [{ x: 195, y: 180 }, { x: 215, y: 180 }],
          ],
          C: [
            [{ x: 135, y: 255 }, { x: 195, y: 255 }],
            [{ x: 195, y: 235 }, { x: 195, y: 275 }],
            [{ x: 195, y: 235 }, { x: 215, y: 235 }],
            [{ x: 195, y: 275 }, { x: 215, y: 275 }],
          ],
          xA: [
            [{ x: 300, y: 45 }, { x: 320, y: 45 }, { x: 320, y: 85 }, { x: 300, y: 85 }],
            [{ x: 320, y: 65 }, { x: 365, y: 65 }],
          ],
          xB: [
            [{ x: 300, y: 140 }, { x: 320, y: 140 }, { x: 320, y: 180 }, { x: 300, y: 180 }],
            [{ x: 320, y: 160 }, { x: 365, y: 160 }],
          ],
          xC: [
            [{ x: 300, y: 235 }, { x: 320, y: 235 }, { x: 320, y: 275 }, { x: 300, y: 275 }],
            [{ x: 320, y: 255 }, { x: 365, y: 255 }],
          ],
          rA: [[{ x: 445, y: 65 }, { x: 465, y: 65 }]],
          rB: [[{ x: 445, y: 160 }, { x: 465, y: 160 }]],
          rC: [[{ x: 445, y: 255 }, { x: 465, y: 255 }]],
          N: [
            [{ x: 555, y: 65 }, { x: 610, y: 65 }, { x: 610, y: 255 }, { x: 555, y: 255 }],
            [{ x: 555, y: 160 }, { x: 610, y: 160 }],
          ],
        },
        junctions: [
          { node: 'O', x: 55, y: 160 },
          { node: 'A', x: 195, y: 65 },
          { node: 'B', x: 195, y: 160 },
          { node: 'C', x: 195, y: 255 },
          { node: 'xA', x: 320, y: 65 },
          { node: 'xB', x: 320, y: 160 },
          { node: 'xC', x: 320, y: 255 },
          { node: 'N', x: 610, y: 160 },
        ],
        nodeLabels: [
          { node: 'O', x: 36, y: 165 },
          { node: 'A', x: 162, y: 55 },
          { node: 'B', x: 162, y: 150 },
          { node: 'C', x: 162, y: 245 },
          { node: 'xA', x: 342, y: 55 },
          { node: 'xB', x: 342, y: 150 },
          { node: 'xC', x: 342, y: 245 },
          { node: 'N (nổi)', x: 625, y: 148 },
        ],
      };

    case 'C-ac_3delta':
      // UNVERIFIED reference topology: 3 AC sources (A,B,C to O), 3 delta branches each SCR pair + RL (A->B, B->C, C->A)
      return {
        width: 680,
        height: 330,
        components: {
          ACA: { p1: { x: 130, y: 60 }, p2: { x: 50, y: 60 }, labelOffset: { x: 0, y: -22 } },
          ACB: { p1: { x: 130, y: 165 }, p2: { x: 50, y: 165 }, labelOffset: { x: 0, y: -22 } },
          ACC: { p1: { x: 130, y: 270 }, p2: { x: 50, y: 270 }, labelOffset: { x: 0, y: -22 } },
          // Branch A->B
          'TA+': { p1: { x: 235, y: 42 }, p2: { x: 315, y: 42 }, labelOffset: { x: 0, y: -14 } },
          'TA-': { p1: { x: 315, y: 78 }, p2: { x: 235, y: 78 }, labelOffset: { x: 0, y: 17 } },
          RA: { p1: { x: 375, y: 60 }, p2: { x: 445, y: 60 }, labelOffset: { x: 0, y: -15 } },
          LA: { p1: { x: 460, y: 60 }, p2: { x: 535, y: 60 }, labelOffset: { x: 0, y: -15 } },
          // Branch B->C
          'TB+': { p1: { x: 235, y: 147 }, p2: { x: 315, y: 147 }, labelOffset: { x: 0, y: -14 } },
          'TB-': { p1: { x: 315, y: 183 }, p2: { x: 235, y: 183 }, labelOffset: { x: 0, y: 17 } },
          RB: { p1: { x: 375, y: 165 }, p2: { x: 445, y: 165 }, labelOffset: { x: 0, y: -15 } },
          LB: { p1: { x: 460, y: 165 }, p2: { x: 535, y: 165 }, labelOffset: { x: 0, y: -15 } },
          // Branch C->A
          'TC+': { p1: { x: 235, y: 252 }, p2: { x: 315, y: 252 }, labelOffset: { x: 0, y: -14 } },
          'TC-': { p1: { x: 315, y: 288 }, p2: { x: 235, y: 288 }, labelOffset: { x: 0, y: 17 } },
          RC: { p1: { x: 375, y: 270 }, p2: { x: 445, y: 270 }, labelOffset: { x: 0, y: -15 } },
          LC: { p1: { x: 460, y: 270 }, p2: { x: 535, y: 270 }, labelOffset: { x: 0, y: -15 } },
        },
        nodeWires: {
          O: [[{ x: 50, y: 60 }, { x: 50, y: 270 }]],
          A: [
            [{ x: 130, y: 60 }, { x: 215, y: 60 }],
            [{ x: 215, y: 42 }, { x: 215, y: 78 }],
            [{ x: 215, y: 42 }, { x: 235, y: 42 }],
            [{ x: 215, y: 78 }, { x: 235, y: 78 }],
            // Return from LC to A via top outer bus
            [{ x: 535, y: 270 }, { x: 640, y: 270 }, { x: 640, y: 18 }, { x: 175, y: 18 }, { x: 175, y: 60 }],
          ],
          B: [
            [{ x: 130, y: 165 }, { x: 215, y: 165 }],
            [{ x: 215, y: 147 }, { x: 215, y: 183 }],
            [{ x: 215, y: 147 }, { x: 235, y: 147 }],
            [{ x: 215, y: 183 }, { x: 235, y: 183 }],
            // LA output -> B bus
            [{ x: 535, y: 60 }, { x: 575, y: 60 }, { x: 575, y: 118 }, { x: 175, y: 118 }, { x: 175, y: 165 }],
          ],
          C: [
            [{ x: 130, y: 270 }, { x: 215, y: 270 }],
            [{ x: 215, y: 252 }, { x: 215, y: 288 }],
            [{ x: 215, y: 252 }, { x: 235, y: 252 }],
            [{ x: 215, y: 288 }, { x: 235, y: 288 }],
            // LB output -> C bus
            [{ x: 535, y: 165 }, { x: 605, y: 165 }, { x: 605, y: 222 }, { x: 175, y: 222 }, { x: 175, y: 270 }],
          ],
          xA: [
            [{ x: 315, y: 42 }, { x: 335, y: 42 }, { x: 335, y: 78 }, { x: 315, y: 78 }],
            [{ x: 335, y: 60 }, { x: 375, y: 60 }],
          ],
          xB: [
            [{ x: 315, y: 147 }, { x: 335, y: 147 }, { x: 335, y: 183 }, { x: 315, y: 183 }],
            [{ x: 335, y: 165 }, { x: 375, y: 165 }],
          ],
          xC: [
            [{ x: 315, y: 252 }, { x: 335, y: 252 }, { x: 335, y: 288 }, { x: 315, y: 288 }],
            [{ x: 335, y: 270 }, { x: 375, y: 270 }],
          ],
          rA: [[{ x: 445, y: 60 }, { x: 460, y: 60 }]],
          rB: [[{ x: 445, y: 165 }, { x: 460, y: 165 }]],
          rC: [[{ x: 445, y: 270 }, { x: 460, y: 270 }]],
        },
        junctions: [
          { node: 'O', x: 50, y: 165 },
          { node: 'A', x: 175, y: 60 },
          { node: 'A', x: 215, y: 60 },
          { node: 'B', x: 175, y: 165 },
          { node: 'B', x: 215, y: 165 },
          { node: 'C', x: 175, y: 270 },
          { node: 'C', x: 215, y: 270 },
          { node: 'xA', x: 335, y: 60 },
          { node: 'xB', x: 335, y: 165 },
          { node: 'xC', x: 335, y: 270 },
        ],
        nodeLabels: [
          { node: 'O', x: 32, y: 170 },
          { node: 'A', x: 150, y: 52 },
          { node: 'B', x: 150, y: 157 },
          { node: 'C', x: 150, y: 262 },
          { node: '→B', x: 560, y: 52 },
          { node: '→C', x: 590, y: 157 },
          { node: '→A', x: 625, y: 262 },
        ],
      };

    case 'C-cuk':
      // Vdc(P,0), L1(P,X), S(X,0), Ct(X,Y), D(Y,0), L2(O,Y), C(0,O), R(0,O)
      return {
        width: 640,
        height: 250,
        components: {
          Vdc: { p1: { x: 55, y: 60 }, p2: { x: 55, y: 195 }, labelOffset: { x: -30, y: 0 } },
          L1: { p1: { x: 95, y: 60 }, p2: { x: 185, y: 60 }, labelOffset: { x: 0, y: -20 } },
          S: { p1: { x: 210, y: 60 }, p2: { x: 210, y: 195 }, labelOffset: { x: -24, y: 0 } },
          Ct: { p1: { x: 245, y: 60 }, p2: { x: 325, y: 60 }, labelOffset: { x: 0, y: -22 } },
          D: { p1: { x: 355, y: 60 }, p2: { x: 355, y: 195 }, labelOffset: { x: -24, y: 0 } }, // Anode Y -> Cathode 0
          L2: { p1: { x: 475, y: 60 }, p2: { x: 385, y: 60 }, labelOffset: { x: 0, y: -20 } }, // O -> Y
          C: { p1: { x: 515, y: 195 }, p2: { x: 515, y: 60 }, labelOffset: { x: -22, y: 0 } }, // + at 0!
          R: { p1: { x: 585, y: 195 }, p2: { x: 585, y: 60 }, labelOffset: { x: 24, y: 0 } },
        },
        nodeWires: {
          P: [[{ x: 55, y: 60 }, { x: 95, y: 60 }]],
          X: [[{ x: 185, y: 60 }, { x: 245, y: 60 }]],
          Y: [[{ x: 325, y: 60 }, { x: 385, y: 60 }]],
          O: [[{ x: 475, y: 60 }, { x: 585, y: 60 }]],
          '0': [[{ x: 55, y: 195 }, { x: 585, y: 195 }]],
        },
        junctions: [
          { node: 'X', x: 210, y: 60 },
          { node: '0', x: 210, y: 195 },
          { node: 'Y', x: 355, y: 60 },
          { node: '0', x: 355, y: 195 },
          { node: 'O', x: 515, y: 60 },
          { node: '0', x: 515, y: 195 },
        ],
        nodeLabels: [
          { node: 'P', x: 75, y: 48 },
          { node: 'X', x: 210, y: 46 },
          { node: 'Y', x: 355, y: 46 },
          { node: 'O (−)', x: 545, y: 48 },
          { node: '0 (+C)', x: 515, y: 215 },
        ],
      };

    case 'C-flyback':
      // Primary: Vdc(P,0), Np(P,X,dot=P), S(X,0)
      // Secondary: Ns(G,Y,dot=G) -> G at bottom (dot!), Y at top, D(Y,O), C(O,G), R(O,G)
      return {
        width: 600,
        height: 260,
        components: {
          Vdc: { p1: { x: 60, y: 55 }, p2: { x: 60, y: 205 }, labelOffset: { x: -32, y: 0 } },
          Np: { p1: { x: 210, y: 55 }, p2: { x: 210, y: 135 }, labelOffset: { x: -30, y: 0 } },
          S: { p1: { x: 210, y: 145 }, p2: { x: 210, y: 205 }, labelOffset: { x: -24, y: 0 } },
          Ns: { p1: { x: 280, y: 155 }, p2: { x: 280, y: 55 }, labelOffset: { x: 30, y: 0 } }, // G(bottom, dot) -> Y(top)
          D: { p1: { x: 325, y: 55 }, p2: { x: 415, y: 55 }, labelOffset: { x: 0, y: -22 } },
          C: { p1: { x: 455, y: 55 }, p2: { x: 455, y: 205 }, labelOffset: { x: -24, y: 0 } },
          R: { p1: { x: 530, y: 55 }, p2: { x: 530, y: 205 }, labelOffset: { x: 24, y: 0 } },
        },
        cores: [{ x: 245, y1: 50, y2: 165 }],
        nodeWires: {
          P: [[{ x: 60, y: 55 }, { x: 210, y: 55 }]],
          X: [[{ x: 210, y: 135 }, { x: 210, y: 145 }]],
          '0': [[{ x: 60, y: 205 }, { x: 210, y: 205 }]],
          Y: [[{ x: 280, y: 55 }, { x: 325, y: 55 }]],
          O: [[{ x: 415, y: 55 }, { x: 530, y: 55 }]],
          G: [[{ x: 280, y: 155 }, { x: 280, y: 205 }, { x: 530, y: 205 }]],
        },
        junctions: [
          { node: 'O', x: 455, y: 55 },
          { node: 'G', x: 455, y: 205 },
        ],
        nodeLabels: [
          { node: 'P', x: 120, y: 45 },
          { node: 'X', x: 194, y: 144 },
          { node: '0', x: 120, y: 223 },
          { node: 'Y', x: 302, y: 45 },
          { node: 'O', x: 492, y: 45 },
          { node: 'G (sec)', x: 350, y: 223 },
        ],
      };

    case 'C-forward':
      // Primary: Vdc(P,0), Np(P,X,dot=P), S(X,0)
      // Secondary: Ns(Y,G,dot=Y), D1(Y,Z), D2(G,Z), L(Z,O), C(O,G), R(O,G)
      return {
        width: 660,
        height: 260,
        components: {
          Vdc: { p1: { x: 55, y: 55 }, p2: { x: 55, y: 205 }, labelOffset: { x: -30, y: 0 } },
          Np: { p1: { x: 185, y: 55 }, p2: { x: 185, y: 135 }, labelOffset: { x: -28, y: 0 } },
          S: { p1: { x: 185, y: 145 }, p2: { x: 185, y: 205 }, labelOffset: { x: -24, y: 0 } },
          Ns: { p1: { x: 250, y: 55 }, p2: { x: 250, y: 165 }, labelOffset: { x: 28, y: 0 } }, // Y(top, dot) -> G(bottom)
          D1: { p1: { x: 285, y: 55 }, p2: { x: 365, y: 55 }, labelOffset: { x: 0, y: -22 } },
          D2: { p1: { x: 390, y: 205 }, p2: { x: 390, y: 55 }, labelOffset: { x: -24, y: 0 } },
          L: { p1: { x: 420, y: 55 }, p2: { x: 505, y: 55 }, labelOffset: { x: 0, y: -20 } },
          C: { p1: { x: 540, y: 55 }, p2: { x: 540, y: 205 }, labelOffset: { x: -22, y: 0 } },
          R: { p1: { x: 610, y: 55 }, p2: { x: 610, y: 205 }, labelOffset: { x: 24, y: 0 } },
        },
        cores: [{ x: 218, y1: 50, y2: 170 }],
        nodeWires: {
          P: [[{ x: 55, y: 55 }, { x: 185, y: 55 }]],
          X: [[{ x: 185, y: 135 }, { x: 185, y: 145 }]],
          '0': [[{ x: 55, y: 205 }, { x: 185, y: 205 }]],
          Y: [[{ x: 250, y: 55 }, { x: 285, y: 55 }]],
          Z: [[{ x: 365, y: 55 }, { x: 420, y: 55 }]],
          O: [[{ x: 505, y: 55 }, { x: 610, y: 55 }]],
          G: [[{ x: 250, y: 165 }, { x: 250, y: 205 }, { x: 610, y: 205 }]],
        },
        junctions: [
          { node: 'Z', x: 390, y: 55 },
          { node: 'G', x: 390, y: 205 },
          { node: 'O', x: 540, y: 55 },
          { node: 'G', x: 540, y: 205 },
        ],
        nodeLabels: [
          { node: 'P', x: 105, y: 45 },
          { node: '0', x: 105, y: 223 },
          { node: 'Y', x: 266, y: 45 },
          { node: 'Z', x: 390, y: 42 },
          { node: 'O', x: 575, y: 45 },
          { node: 'G (sec)', x: 315, y: 223 },
        ],
      };

    case 'C-iso_pushpull':
      // Primary: Vdc(P,0), Np1(P,X1,dot=P), Np2(X2,P,dot=X2), S1(X1,0), S2(X2,0)
      // Secondary: Ns1(Y1,G,dot=Y1), Ns2(G,Y2,dot=G), D1(Y1,Z), D2(Y2,Z), L(Z,O), C(O,G), R(O,G)
      return {
        width: 700,
        height: 295,
        components: {
          Vdc: { p1: { x: 50, y: 145 }, p2: { x: 50, y: 265 }, labelOffset: { x: -28, y: 0 } },
          Np1: { p1: { x: 225, y: 145 }, p2: { x: 225, y: 65 }, labelOffset: { x: -30, y: 0 } },
          Np2: { p1: { x: 225, y: 225 }, p2: { x: 225, y: 145 }, labelOffset: { x: -30, y: 0 } },
          S1: { p1: { x: 145, y: 65 }, p2: { x: 145, y: 120 }, labelOffset: { x: -24, y: 0 } },
          S2: { p1: { x: 145, y: 225 }, p2: { x: 145, y: 265 }, labelOffset: { x: -24, y: 0 } },
          Ns1: { p1: { x: 295, y: 65 }, p2: { x: 295, y: 145 }, labelOffset: { x: 30, y: 0 } },
          Ns2: { p1: { x: 295, y: 145 }, p2: { x: 295, y: 225 }, labelOffset: { x: 30, y: 0 } },
          D1: { p1: { x: 335, y: 65 }, p2: { x: 425, y: 65 }, labelOffset: { x: 0, y: -20 } },
          D2: { p1: { x: 335, y: 225 }, p2: { x: 425, y: 225 }, labelOffset: { x: 0, y: 22 } },
          L: { p1: { x: 470, y: 65 }, p2: { x: 550, y: 65 }, labelOffset: { x: 0, y: -20 } },
          C: { p1: { x: 585, y: 65 }, p2: { x: 585, y: 265 }, labelOffset: { x: -22, y: 0 } },
          R: { p1: { x: 650, y: 65 }, p2: { x: 650, y: 265 }, labelOffset: { x: 22, y: 0 } },
        },
        cores: [{ x: 260, y1: 55, y2: 235 }],
        nodeWires: {
          P: [[{ x: 50, y: 145 }, { x: 225, y: 145 }]],
          X1: [[{ x: 145, y: 65 }, { x: 225, y: 65 }]],
          X2: [[{ x: 145, y: 225 }, { x: 225, y: 225 }]],
          '0': [
            [{ x: 50, y: 265 }, { x: 145, y: 265 }],
            [{ x: 145, y: 120 }, { x: 100, y: 120 }, { x: 100, y: 265 }],
          ],
          Y1: [[{ x: 295, y: 65 }, { x: 335, y: 65 }]],
          Y2: [[{ x: 295, y: 225 }, { x: 335, y: 225 }]],
          Z: [
            [{ x: 425, y: 65 }, { x: 470, y: 65 }],
            [{ x: 425, y: 225 }, { x: 448, y: 225 }, { x: 448, y: 65 }],
          ],
          O: [[{ x: 550, y: 65 }, { x: 650, y: 65 }]],
          G: [[{ x: 295, y: 145 }, { x: 380, y: 145 }, { x: 380, y: 265 }, { x: 650, y: 265 }]],
        },
        junctions: [
          { node: 'P', x: 225, y: 145 },
          { node: '0', x: 100, y: 265 },
          { node: 'Z', x: 448, y: 65 },
          { node: 'G', x: 295, y: 145 },
          { node: 'O', x: 585, y: 65 },
          { node: 'G', x: 585, y: 265 },
        ],
        nodeLabels: [
          { node: 'P', x: 135, y: 136 },
          { node: 'X1', x: 185, y: 55 },
          { node: 'X2', x: 185, y: 215 },
          { node: '0', x: 75, y: 282 },
          { node: 'Z', x: 448, y: 52 },
          { node: 'O', x: 618, y: 54 },
          { node: 'G', x: 485, y: 282 },
        ],
      };

    case 'C-iso_half':
      return {
        width: 720,
        height: 300,
        components: {
          Vdc: { p1: { x: 45, y: 45 }, p2: { x: 45, y: 255 }, labelOffset: { x: -26, y: 0 } },
          C1: { p1: { x: 115, y: 55 }, p2: { x: 115, y: 138 }, labelOffset: { x: -22, y: 0 } },
          C2: { p1: { x: 115, y: 162 }, p2: { x: 115, y: 245 }, labelOffset: { x: -22, y: 0 } },
          S1: { p1: { x: 185, y: 55 }, p2: { x: 185, y: 138 }, labelOffset: { x: -22, y: 0 } },
          PD1: { p1: { x: 230, y: 138 }, p2: { x: 230, y: 55 }, labelOffset: { x: 22, y: 0 } },
          S2: { p1: { x: 185, y: 162 }, p2: { x: 185, y: 245 }, labelOffset: { x: -22, y: 0 } },
          PD2: { p1: { x: 230, y: 245 }, p2: { x: 230, y: 162 }, labelOffset: { x: 22, y: 0 } },
          Np: { p1: { x: 305, y: 110 }, p2: { x: 305, y: 195 }, labelOffset: { x: -26, y: 0 } },
          Ns1: { p1: { x: 370, y: 70 }, p2: { x: 370, y: 150 }, labelOffset: { x: 28, y: 0 } },
          Ns2: { p1: { x: 370, y: 150 }, p2: { x: 370, y: 230 }, labelOffset: { x: 28, y: 0 } },
          D1: { p1: { x: 410, y: 70 }, p2: { x: 485, y: 70 }, labelOffset: { x: 0, y: -20 } },
          D2: { p1: { x: 410, y: 230 }, p2: { x: 485, y: 230 }, labelOffset: { x: 0, y: 22 } },
          L: { p1: { x: 525, y: 70 }, p2: { x: 595, y: 70 }, labelOffset: { x: 0, y: -20 } },
          C: { p1: { x: 625, y: 70 }, p2: { x: 625, y: 255 }, labelOffset: { x: -20, y: 0 } },
          R: { p1: { x: 680, y: 70 }, p2: { x: 680, y: 255 }, labelOffset: { x: 20, y: 0 } },
        },
        cores: [{ x: 338, y1: 60, y2: 240 }],
        nodeWires: {
          P: [
            [{ x: 45, y: 45 }, { x: 230, y: 45 }, { x: 230, y: 55 }],
            [{ x: 115, y: 45 }, { x: 115, y: 55 }],
            [{ x: 185, y: 45 }, { x: 185, y: 55 }],
          ],
          '0': [
            [{ x: 45, y: 255 }, { x: 230, y: 255 }, { x: 230, y: 245 }],
            [{ x: 115, y: 245 }, { x: 115, y: 255 }],
            [{ x: 185, y: 245 }, { x: 185, y: 255 }],
          ],
          A: [
            [{ x: 185, y: 138 }, { x: 185, y: 162 }],
            [{ x: 230, y: 138 }, { x: 230, y: 162 }],
            [{ x: 185, y: 150 }, { x: 265, y: 150 }, { x: 265, y: 110 }, { x: 305, y: 110 }],
          ],
          M: [
            [{ x: 115, y: 138 }, { x: 115, y: 162 }],
            [{ x: 115, y: 150 }, { x: 150, y: 150 }, { x: 150, y: 195 }, { x: 305, y: 195 }],
          ],
          Y1: [[{ x: 370, y: 70 }, { x: 410, y: 70 }]],
          Y2: [[{ x: 370, y: 230 }, { x: 410, y: 230 }]],
          Z: [
            [{ x: 485, y: 70 }, { x: 525, y: 70 }],
            [{ x: 485, y: 230 }, { x: 505, y: 230 }, { x: 505, y: 70 }],
          ],
          O: [[{ x: 595, y: 70 }, { x: 680, y: 70 }]],
          G: [[{ x: 370, y: 150 }, { x: 445, y: 150 }, { x: 445, y: 255 }, { x: 680, y: 255 }]],
        },
        junctions: [
          { node: 'P', x: 115, y: 45 },
          { node: 'P', x: 185, y: 45 },
          { node: '0', x: 115, y: 255 },
          { node: '0', x: 185, y: 255 },
          { node: 'A', x: 185, y: 150 },
          { node: 'A', x: 230, y: 150 },
          { node: 'M', x: 115, y: 150 },
          { node: 'Z', x: 505, y: 70 },
          { node: 'G', x: 370, y: 150 },
          { node: 'O', x: 625, y: 70 },
          { node: 'G', x: 625, y: 255 },
        ],
        nodeLabels: [
          { node: 'P', x: 75, y: 36 },
          { node: 'M', x: 132, y: 142 },
          { node: 'A', x: 250, y: 142 },
          { node: '0', x: 75, y: 273 },
          { node: 'O', x: 652, y: 58 },
          { node: 'G', x: 530, y: 273 },
        ],
      };

    case 'C-iso_full':
      return {
        width: 740,
        height: 300,
        components: {
          Vdc: { p1: { x: 40, y: 45 }, p2: { x: 40, y: 255 }, labelOffset: { x: -24, y: 0 } },
          S1: { p1: { x: 100, y: 55 }, p2: { x: 100, y: 138 }, labelOffset: { x: -20, y: 0 } },
          PD1: { p1: { x: 140, y: 138 }, p2: { x: 140, y: 55 }, labelOffset: { x: 20, y: 0 } },
          S4: { p1: { x: 100, y: 162 }, p2: { x: 100, y: 245 }, labelOffset: { x: -20, y: 0 } },
          PD4: { p1: { x: 140, y: 245 }, p2: { x: 140, y: 162 }, labelOffset: { x: 20, y: 0 } },
          S3: { p1: { x: 225, y: 55 }, p2: { x: 225, y: 138 }, labelOffset: { x: -20, y: 0 } },
          PD3: { p1: { x: 265, y: 138 }, p2: { x: 265, y: 55 }, labelOffset: { x: 20, y: 0 } },
          S2: { p1: { x: 225, y: 162 }, p2: { x: 225, y: 245 }, labelOffset: { x: -20, y: 0 } },
          PD2: { p1: { x: 265, y: 245 }, p2: { x: 265, y: 162 }, labelOffset: { x: 20, y: 0 } },
          Np: { p1: { x: 335, y: 110 }, p2: { x: 335, y: 195 }, labelOffset: { x: -24, y: 0 } },
          Ns1: { p1: { x: 395, y: 70 }, p2: { x: 395, y: 150 }, labelOffset: { x: 26, y: 0 } },
          Ns2: { p1: { x: 395, y: 150 }, p2: { x: 395, y: 230 }, labelOffset: { x: 26, y: 0 } },
          D1: { p1: { x: 435, y: 70 }, p2: { x: 505, y: 70 }, labelOffset: { x: 0, y: -20 } },
          D2: { p1: { x: 435, y: 230 }, p2: { x: 505, y: 230 }, labelOffset: { x: 0, y: 22 } },
          L: { p1: { x: 545, y: 70 }, p2: { x: 615, y: 70 }, labelOffset: { x: 0, y: -20 } },
          C: { p1: { x: 645, y: 70 }, p2: { x: 645, y: 255 }, labelOffset: { x: -20, y: 0 } },
          R: { p1: { x: 700, y: 70 }, p2: { x: 700, y: 255 }, labelOffset: { x: 20, y: 0 } },
        },
        cores: [{ x: 365, y1: 60, y2: 240 }],
        nodeWires: {
          P: [
            [{ x: 40, y: 45 }, { x: 265, y: 45 }, { x: 265, y: 55 }],
            [{ x: 100, y: 45 }, { x: 100, y: 55 }],
            [{ x: 140, y: 45 }, { x: 140, y: 55 }],
            [{ x: 225, y: 45 }, { x: 225, y: 55 }],
          ],
          '0': [
            [{ x: 40, y: 255 }, { x: 265, y: 255 }, { x: 265, y: 245 }],
            [{ x: 100, y: 245 }, { x: 100, y: 255 }],
            [{ x: 140, y: 245 }, { x: 140, y: 255 }],
            [{ x: 225, y: 245 }, { x: 225, y: 255 }],
          ],
          A: [
            [{ x: 100, y: 138 }, { x: 100, y: 162 }],
            [{ x: 140, y: 138 }, { x: 140, y: 162 }],
            [{ x: 100, y: 150 }, { x: 178, y: 150 }, { x: 178, y: 110 }, { x: 335, y: 110 }],
          ],
          B: [
            [{ x: 225, y: 138 }, { x: 225, y: 162 }],
            [{ x: 265, y: 138 }, { x: 265, y: 162 }],
            [{ x: 225, y: 150 }, { x: 298, y: 150 }, { x: 298, y: 195 }, { x: 335, y: 195 }],
          ],
          Y1: [[{ x: 395, y: 70 }, { x: 435, y: 70 }]],
          Y2: [[{ x: 395, y: 230 }, { x: 435, y: 230 }]],
          Z: [
            [{ x: 505, y: 70 }, { x: 545, y: 70 }],
            [{ x: 505, y: 230 }, { x: 525, y: 230 }, { x: 525, y: 70 }],
          ],
          O: [[{ x: 615, y: 70 }, { x: 700, y: 70 }]],
          G: [[{ x: 395, y: 150 }, { x: 468, y: 150 }, { x: 468, y: 255 }, { x: 700, y: 255 }]],
        },
        junctions: [
          { node: 'P', x: 100, y: 45 },
          { node: 'P', x: 140, y: 45 },
          { node: 'P', x: 225, y: 45 },
          { node: '0', x: 100, y: 255 },
          { node: '0', x: 140, y: 255 },
          { node: '0', x: 225, y: 255 },
          { node: 'A', x: 100, y: 150 },
          { node: 'A', x: 140, y: 150 },
          { node: 'B', x: 225, y: 150 },
          { node: 'B', x: 265, y: 150 },
          { node: 'Z', x: 525, y: 70 },
          { node: 'G', x: 395, y: 150 },
          { node: 'O', x: 645, y: 70 },
          { node: 'G', x: 645, y: 255 },
        ],
        nodeLabels: [
          { node: 'P', x: 68, y: 36 },
          { node: 'A', x: 162, y: 142 },
          { node: 'B', x: 282, y: 142 },
          { node: '0', x: 68, y: 273 },
          { node: 'O', x: 672, y: 58 },
          { node: 'G', x: 550, y: 273 },
        ],
      };

    default:
      throw new Error(`No schematic layout defined for circuit ${circuit.id}`);
  }
}

/**
 * Renders a single electrical component between p1 (terminal[0]) and p2 (terminal[1])
 * using exact orientation (dx, dy -> angle) so polarity/anode/cathode/dot are ALWAYS faithful to netlist!
 */
function renderComponentSvg(
  comp: CircuitComponent,
  placement: ComponentPlacement,
  isConducting: boolean,
  isGated: boolean,
): string {
  const { p1, p2 } = placement;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  const cx = (p1.x + p2.x) / 2;
  const cy = (p1.y + p2.y) / 2;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const half = len / 2;

  const cls = isConducting
    ? 'comp-conducting'
    : isGated
      ? 'comp-gated'
      : 'comp-normal';

  let body = '';
  const bodyHalf = Math.min(22, half - 4);

  switch (comp.kind) {
    case 'dc_source': {
      // p1 = positive (+), p2 = negative (-)
      const r = Math.min(18, bodyHalf);
      body = `
        <line x1="${-half}" y1="0" x2="${-r}" y2="0" class="wire" />
        <line x1="${r}" y1="0" x2="${half}" y2="0" class="wire" />
        <circle cx="0" cy="0" r="${r}" class="sym-fill" />
        <line x1="${-r * 0.45}" y1="${-5}" x2="${-r * 0.45}" y2="${5}" class="sym-stroke" />
        <line x1="${-r * 0.45 - 5}" y1="0" x2="${-r * 0.45 + 5}" y2="0" class="sym-stroke" />
        <line x1="${r * 0.45}" y1="${-4}" x2="${r * 0.45}" y2="${4}" class="sym-stroke" />
      `;
      break;
    }

    case 'ac_source': {
      const r = Math.min(18, bodyHalf);
      body = `
        <line x1="${-half}" y1="0" x2="${-r}" y2="0" class="wire" />
        <line x1="${r}" y1="0" x2="${half}" y2="0" class="wire" />
        <circle cx="0" cy="0" r="${r}" class="sym-fill" />
        <path d="M ${-9} 0 Q ${-4.5} ${-9}, 0 0 T ${9} 0" fill="none" class="sym-stroke" />
      `;
      break;
    }

    case 'resistor': {
      const w = Math.min(20, bodyHalf);
      const h = 7;
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <rect x="${-w}" y="${-h}" width="${2 * w}" height="${2 * h}" rx="2" class="sym-fill" />
      `;
      break;
    }

    case 'inductor': {
      const w = Math.min(22, bodyHalf);
      const step = (2 * w) / 4;
      const arcs: string[] = [];
      for (let i = 0; i < 4; i++) {
        const x1 = -w + i * step;
        const x2 = x1 + step;
        arcs.push(`M ${x1} 0 A ${step / 2} ${step * 0.65} 0 0 1 ${x2} 0`);
      }
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <path d="${arcs.join(' ')}" fill="none" class="sym-stroke" stroke-width="2.2" />
      `;
      break;
    }

    case 'capacitor': {
      // Polarized per netlist: terminal[0] (-half side) is positive plate (+)
      const gap = 4.5;
      const plateH = 12;
      body = `
        <line x1="${-half}" y1="0" x2="${-gap}" y2="0" class="wire" />
        <line x1="${gap}" y1="0" x2="${half}" y2="0" class="wire" />
        <line x1="${-gap}" y1="${-plateH}" x2="${-gap}" y2="${plateH}" class="sym-stroke" stroke-width="2.6" />
        <line x1="${gap}" y1="${-plateH}" x2="${gap}" y2="${plateH}" class="sym-stroke" stroke-width="2.2" />
        <text x="${-gap - 8}" y="${-7}" class="polarity-plus">+</text>
      `;
      break;
    }

    case 'diode': {
      // Anode = terminal[0] (-half), Cathode = terminal[1] (+half)
      const w = 10;
      const h = 9;
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <polygon points="${-w},${-h} ${-w},${h} ${w},0" class="sym-diode" />
        <line x1="${w}" y1="${-h}" x2="${w}" y2="${h}" class="sym-stroke" stroke-width="2.4" />
      `;
      break;
    }

    case 'scr': {
      // Anode = terminal[0] (-half), Cathode = terminal[1] (+half), Gate lead at cathode
      const w = 10;
      const h = 9;
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <polygon points="${-w},${-h} ${-w},${h} ${w},0" class="sym-diode" />
        <line x1="${w}" y1="${-h}" x2="${w}" y2="${h}" class="sym-stroke" stroke-width="2.4" />
        <polyline points="${w},${-3} ${w + 7},${-11} ${w + 13},${-11}" fill="none" class="sym-stroke" stroke-width="1.8" />
      `;
      break;
    }

    case 'triac': {
      const w = 11;
      const h = 11;
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <polygon points="${-w},${-h} ${-w},0 ${w},${-h / 2}" class="sym-diode" />
        <polygon points="${w},0 ${w},${h} ${-w},${h / 2}" class="sym-diode" />
        <line x1="${-w}" y1="${-h}" x2="${-w}" y2="${h}" class="sym-stroke" stroke-width="2" />
        <line x1="${w}" y1="${-h}" x2="${w}" y2="${h}" class="sym-stroke" stroke-width="2" />
        <polyline points="${w},${-4} ${w + 8},${-13} ${w + 15},${-13}" fill="none" class="sym-stroke" stroke-width="1.8" />
      `;
      break;
    }

    case 'switch': {
      // Controlled switch (IGBT-like): terminal1 (-half) -> terminal2 (+half) with directional emitter arrow & gate bar
      const w = 11;
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <line x1="${-w}" y1="0" x2="${-3}" y2="${-9}" class="sym-stroke" stroke-width="2" />
        <line x1="${w}" y1="0" x2="${3}" y2="${-9}" class="sym-stroke" stroke-width="2" />
        <polygon points="${w - 1},0 ${w - 7},${-6} ${w - 3},${-9}" class="sym-arrow" />
        <line x1="${-9}" y1="${-9}" x2="${9}" y2="${-9}" class="sym-stroke" stroke-width="2.4" />
        <line x1="${-7}" y1="${-13}" x2="${7}" y2="${-13}" class="sym-stroke" stroke-width="1.8" />
        <line x1="0" y1="${-13}" x2="0" y2="${-20}" class="sym-stroke" stroke-width="1.6" />
      `;
      break;
    }

    case 'transformer_winding': {
      const w = Math.min(24, bodyHalf);
      const step = (2 * w) / 4;
      const arcs: string[] = [];
      for (let i = 0; i < 4; i++) {
        const x1 = -w + i * step;
        const x2 = x1 + step;
        arcs.push(`M ${x1} 0 A ${step / 2} ${step * 0.7} 0 0 1 ${x2} 0`);
      }
      // Polarity dot near terminal[0] (-w) if dot === terminals[0], else near terminal[1] (+w)
      const dotX = comp.dot === comp.terminals[0] ? -w + 3 : comp.dot === comp.terminals[1] ? w - 3 : null;
      const dotSvg =
        dotX !== null ? `<circle cx="${dotX}" cy="${-10}" r="3.2" class="xfmr-dot" />` : '';
      body = `
        <line x1="${-half}" y1="0" x2="${-w}" y2="0" class="wire" />
        <line x1="${w}" y1="0" x2="${half}" y2="0" class="wire" />
        <path d="${arcs.join(' ')}" fill="none" class="sym-stroke" stroke-width="2.2" />
        ${dotSvg}
      `;
      break;
    }
  }

  const lx = cx + (placement.labelOffset?.x ?? 0);
  const ly = cy + (placement.labelOffset?.y ?? -16);
  const gateBadge = isGated && !isConducting ? ' (G)' : '';
  const disp = formatCircuitCompDisplay(comp.id);
  const labelInner = disp.sub
    ? `${escapeHtml(disp.main)}<tspan dy="3" font-size="9">${escapeHtml(disp.sub)}</tspan><tspan dy="-3">${escapeHtml(gateBadge)}</tspan>`
    : escapeHtml(disp.main + gateBadge);

  return `
    <g class="circuit-comp ${cls}" data-comp-id="${escapeHtml(comp.id)}" data-t0="${escapeHtml(comp.terminals[0])}" data-t1="${escapeHtml(comp.terminals[1])}">
      <g transform="translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
        ${body}
      </g>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="central" class="comp-label ${cls}">${labelInner}</text>
    </g>
  `;
}

export function renderCircuitSvg(circuit: CircuitRecord, options: CircuitRenderOptions = {}): string {
  const layout = getCircuitLayout(circuit);
  const condSet = new Set(options.conducting ?? []);
  const gateSet = new Set(options.gated ?? []);

  const wirePaths: string[] = [];
  for (const [nodeName, polylines] of Object.entries(layout.nodeWires)) {
    for (const pts of polylines) {
      const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      wirePaths.push(`<path d="${d}" fill="none" class="wire-node" data-node="${escapeHtml(nodeName)}" />`);
    }
  }

  const coreSvg = (layout.cores ?? [])
    .map(
      (c) => `
      <line x1="${c.x - 3}" y1="${c.y1}" x2="${c.x - 3}" y2="${c.y2}" class="xfmr-core" />
      <line x1="${c.x + 3}" y1="${c.y1}" x2="${c.x + 3}" y2="${c.y2}" class="xfmr-core" />
    `,
    )
    .join('');

  const compSvg = circuit.components
    .map((comp) => {
      const place = layout.components[comp.id];
      if (!place) {
        throw new Error(`Missing placement for component ${comp.id} in ${circuit.id}`);
      }
      return renderComponentSvg(comp, place, condSet.has(comp.id), gateSet.has(comp.id));
    })
    .join('');

  const juncSvg = layout.junctions
    .map((j) => `<circle cx="${j.x}" cy="${j.y}" r="3.4" class="wire-junction" data-node="${escapeHtml(j.node)}" />`)
    .join('');

  const nodeLabelSvg = layout.nodeLabels
    .map(
      (nl) =>
        `<text x="${nl.x}" y="${nl.y}" text-anchor="middle" class="node-label">${escapeHtml(nl.node)}</text>`,
    )
    .join('');

  const arrowSvg = (layout.outputArrows ?? [])
    .map((arr) => {
      const formattedLabel = arr.label.replace(
        /\bu_o\b/g,
        'u<tspan dy="2.5" font-size="8.5">o</tspan><tspan dy="-2.5"></tspan>',
      );
      return `
      <g class="output-arrow">
        <line x1="${arr.pPos.x}" y1="${arr.pPos.y}" x2="${arr.pNeg.x}" y2="${arr.pNeg.y}" stroke-dasharray="3,3" class="out-line" />
        <text x="${arr.pPos.x}" y="${arr.pPos.y - 6}" text-anchor="middle" class="polarity-plus">+</text>
        <text x="${arr.pNeg.x}" y="${arr.pNeg.y + 12}" text-anchor="middle" class="polarity-plus">−</text>
        <text x="${arr.pPos.x + 8}" y="${(arr.pPos.y + arr.pNeg.y) / 2}" text-anchor="start" dominant-baseline="central" class="out-label">${formattedLabel}</text>
      </g>
    `;
    })
    .join('');

  const captionHtml =
    !options.hideTitle
      ? `<div class="circuit-caption"><strong>${escapeHtml(circuit.name)}</strong> <span class="muted">(${escapeHtml(circuit.english)})</span></div>`
      : '';
  const noteHtml = options.conventionNote
    ? `<div class="circuit-note">${escapeHtml(options.conventionNote)}</div>`
    : '';

  return `
    <div class="circuit-svg-wrap">
      ${captionHtml}
      <svg viewBox="0 0 ${layout.width} ${layout.height}" class="circuit-svg" role="img" aria-label="${options.hideTitle ? 'Sơ đồ mạch điện tử công suất' : escapeHtml(circuit.name)}">
        <g class="layer-wires">${wirePaths.join('')}</g>
        <g class="layer-cores">${coreSvg}</g>
        <g class="layer-components">${compSvg}</g>
        <g class="layer-junctions">${juncSvg}</g>
        <g class="layer-labels">${nodeLabelSvg}${arrowSvg}</g>
      </svg>
      ${noteHtml}
    </div>
  `;
}
