// 초등 수학 6-2 5단원 「원의 둘레와 넓이」 정밀 기하·수치·검증 모듈 (원주율 = 3.14)

export const PI_APPROX = 3.14;
export const SAVE_KEY = 'dotori-circle-post:v1';
export const MAX_DECIMAL_INPUT = 7;

export function sanitizeDecimalInput(raw, maxLen = MAX_DECIMAL_INPUT) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const dotIdx = cleaned.indexOf('.');
  let normalized = dotIdx === -1
    ? cleaned
    : `${cleaned.slice(0, dotIdx) || '0'}.${cleaned.slice(dotIdx + 1).replace(/\./g, '')}`;
  normalized = normalized.slice(0, maxLen);
  if (normalized.length === maxLen && normalized.endsWith('.')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

export function parseDecimalInput(raw) {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (!text) return {ok: false, reason: 'empty', text, value: NaN};
  if (text.endsWith('.')) return {ok: false, reason: 'trailing-dot', text, value: NaN};
  if (!/^\d+(\.\d+)?$/.test(text)) return {ok: false, reason: 'invalid', text, value: NaN};
  const value = Number(text);
  return Number.isFinite(value)
    ? {ok: true, reason: 'ok', text, value}
    : {ok: false, reason: 'invalid', text, value: NaN};
}

export const STAGE_META = [
  {stop: 'r0', place: '모모의 우편함', title: '모모의 부탁', hint: '등불 천을 실을 수레 바퀴 옆에서 모모가 기다려요.'},
  {stop: 'r0', place: '모모의 우편함', title: '바퀴에 꼭 맞는 띠 감기', hint: '바퀴 테두리에 띠를 감고 원주 범위를 어림해요.'},
  {stop: 'P',  place: '우체국 작업대', title: '원주·원주율·지름 비교', hint: '우체국 작업대에서 수레 바퀴에 꼭 맞는 띠를 찾아요.'},
  {stop: 'r3', place: '마을 공터',     title: '등불 천의 넓이 어림', hint: '고친 수레로 등불 천을 옮겼어요. 공터의 솔이를 만나요.'},
  {stop: 'r3', place: '공터 작업대',   title: '원 조각 재배치와 넓이 계산', hint: '원 조각을 위아래 번갈아 이어 넓이를 구해요.'},
  {stop: 'P',  place: '우체국 포장대', title: '빛이 나올 창 내어 포장', hint: '우체국 포장대에서 빛이 나올 창을 비우고 표찰을 붙여요.'},
  {stop: 'H',  place: '바다 선착장',   title: '선착장 등불 창 맞추기', hint: '봉인한 등불 소포를 들고 바다 선착장으로 걸어가요.'},
  {stop: 'H',  place: '바다 선착장',   title: '선착장의 첫 불빛', hint: '등불 창에 첫 불빛이 들어오고 네 등불이 환하게 켜졌어요!'}
];

export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function circumferenceByDiameter(d) {
  return round2(d * PI_APPROX);
}

export function areaByRadius(r) {
  return round2(r * r * PI_APPROX);
}

// 교과서 107쪽 반지름 5인 원의 1×1 모눈 안쪽(60칸)·바깥쪽(88칸) 정확한 격자 판정
export function countCircleGridBounds(radius = 5) {
  const r2 = radius * radius;
  let inner = 0, outer = 0;
  const cells = [];
  for (let iy = -radius; iy < radius; iy++) {
    for (let ix = -radius; ix < radius; ix++) {
      const fx = Math.max(Math.abs(ix), Math.abs(ix + 1));
      const fy = Math.max(Math.abs(iy), Math.abs(iy + 1));
      const nx = Math.min(Math.abs(ix), Math.abs(ix + 1));
      const ny = Math.min(Math.abs(iy), Math.abs(iy + 1));
      const isInner = (fx * fx + fy * fy) <= r2;
      const isOuter = (nx * nx + ny * ny) < r2;
      if (isInner) inner++;
      if (isOuter) outer++;
      cells.push({ix, iy, isInner, isOuter});
    }
  }
  return {inner, outer, cells};
}

// 자가검증 assert (Ponytail 원칙: 핵심 수식·격자·등분 기하 불변식 확인)
export function assertCircleCurriculum() {
  console.assert(circumferenceByDiameter(10) === 31.4, 'd=10 원주 오류');
  console.assert(circumferenceByDiameter(20) === 62.8, 'd=20 원주 오류');
  console.assert(circumferenceByDiameter(8) === 25.12, 'd=8 원주 오류');
  console.assert(round2(25.12 / PI_APPROX) === 8, 'd 역산 오류');
  console.assert(areaByRadius(5) === 78.5, 'r=5 넓이 오류');
  console.assert(areaByRadius(2) === 12.56, 'r=2 넓이 오류');
  console.assert(round2(areaByRadius(5) - areaByRadius(2)) === 65.94, '도넛 넓이 오류');
  console.assert(areaByRadius(10) === 314 && round2(areaByRadius(10) - areaByRadius(4)) === 263.76, '도넛 지름 혼동 기준값 오류');
  console.assert(areaByRadius(4) === 50.24 && round2(areaByRadius(5) - areaByRadius(5 - 2)) === 50.24, '50.24 복수 수학 경로 불일치');
  console.assert(areaByRadius(5 - 2) === 28.26 && round2(areaByRadius(5) - areaByRadius(4)) === 28.26, '28.26 복수 수학 경로 불일치');
  console.assert(
    sanitizeDecimalInput('78.') === '78.' &&
    sanitizeDecimalInput('78..5') === '78.5' &&
    sanitizeDecimalInput('65.94.') === '65.94' &&
    sanitizeDecimalInput('.5') === '0.5' &&
    sanitizeDecimalInput('123456.') === '123456',
    '소수 입력 정규화 불변식 오류'
  );
  console.assert(
    parseDecimalInput('78.').reason === 'trailing-dot' &&
    parseDecimalInput('78').value === 78 &&
    parseDecimalInput('78.5').value === 78.5 &&
    parseDecimalInput('65.94').value === 65.94,
    '소수 채점 파싱 불변식 오류'
  );
  const grid = countCircleGridBounds(5);
  console.assert(grid.inner === 60 && grid.outer === 88, '교과서 107쪽 모눈 칸 수 불일치', grid);
  if (typeof document !== 'undefined') {
    const swappedSvg = buildRingSealSvg({
      windowCut: true,
      mode: 'tags',
      rimTag: '65.94 cm²',
      areaTag: '31.4 cm',
      highlightTarget: 'both'
    });
    const rimSlot = swappedSvg.querySelector('[data-drop-slot="tag-rim"]');
    const areaSlot = swappedSvg.querySelector('[data-drop-slot="tag-area"]');
    console.assert(
      rimSlot?.getAttribute('data-slot-token') === 'sealtag:65.94 cm²' &&
      areaSlot?.getAttribute('data-slot-token') === 'sealtag:31.4 cm' &&
      rimSlot?.querySelectorAll('text')[1]?.textContent === '65.94 cm²' &&
      areaSlot?.querySelectorAll('text')[1]?.textContent === '31.4 cm' &&
      rimSlot?.querySelector('rect')?.getAttribute('stroke') === '#c84b31' &&
      areaSlot?.querySelector('rect')?.getAttribute('stroke') === '#c84b31',
      '송장 맞바꿈 SVG 슬롯 토큰·텍스트·양쪽 경고 표시 불변식 오류'
    );
    const partialSvg = buildRingSealSvg({
      windowCut: true,
      mode: 'tags',
      rimTag: '31.4 cm',
      areaTag: '31.4 cm²',
      highlightTarget: 'area'
    });
    console.assert(
      partialSvg.querySelector('[data-drop-slot="tag-rim"] rect')?.getAttribute('stroke') !== '#c84b31' &&
      partialSvg.querySelector('[data-drop-slot="tag-area"] rect')?.getAttribute('stroke') === '#c84b31',
      '부분 정답 시 올바른 송장 슬롯 보존 표시 불변식 오류'
    );
    const wheel0 = buildWheelWrapSvg({quarters: 0, sub: 0});
    const wheel1 = buildWheelWrapSvg({quarters: 1, sub: 0, highlightRim: true});
    const wheel4 = buildWheelWrapSvg({quarters: 4, sub: 0, highlightRim: true});
    console.assert(
      wheel0.querySelector('[data-band-tail="unwrapped"]') !== null &&
      wheel0.querySelector('[data-wrapped-arc="true"]') === null &&
      wheel1.querySelector('[data-wrapped-arc="true"]') !== null &&
      wheel1.querySelector('[data-circumference-guide="true"]') !== null &&
      wheel1.textContent.includes('원주') &&
      !wheel1.textContent.includes('31.4') &&
      wheel4.querySelector('[data-band-tail="unwrapped"]') === null,
      '수레바퀴 첫 터치 둘레 띠 감기·원주 도식 불변식 오류'
    );
  }
  return true;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function svgEl(tag, attrs = {}, text = '') {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) el.setAttribute(k, String(v));
  }
  if (text) el.textContent = text;
  return el;
}

export function svgUnitLabelEl(attrs = {}, text = '', supFontSize = 23) {
  const el = svgEl('text', attrs);
  if (!text || !text.includes('²')) {
    el.textContent = text;
    return el;
  }
  const parts = text.split('²');
  parts.forEach((part, idx) => {
    if (part) el.append(document.createTextNode(part));
    if (idx < parts.length - 1) {
      el.append(svgEl('tspan', {
        'font-family': "'Segoe UI', 'Malgun Gothic', sans-serif",
        'font-size': supFontSize,
        'font-weight': '900',
        dy: -1
      }, '²'));
      if (parts[idx + 1]) {
        el.append(svgEl('tspan', {dy: 1}, parts[idx + 1]));
      }
    }
  });
  return el;
}

export function polarTopCW(cx, cy, r, turn) {
  const rad = turn * Math.PI * 2;
  return {
    x: +(cx + r * Math.sin(rad)).toFixed(2),
    y: +(cy - r * Math.cos(rad)).toFixed(2)
  };
}

export function rimArcPath(cx, cy, r, turn) {
  const clamped = Math.max(0, Math.min(1, turn));
  if (clamped <= 0.001) return '';
  if (clamped >= 0.999) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  }
  const end = polarTopCW(cx, cy, r, clamped);
  const large = clamped > 0.5 ? 1 : 0;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${end.x} ${end.y}`;
}

// 1단계: 나무 수레바퀴 + 원주 띠 감기 + 내접 정육각형(30cm)·외접 정사각형(40cm) 도해
export function buildWheelWrapSvg({quarters = 0, showHex = false, showSquare = false, sub = 0, highlightRim = false, centerPulse = false}) {
  const showRuler = sub === 1;
  const svg = svgEl('svg', {
    viewBox: showRuler ? '0 0 440 278' : '0 0 440 220',
    class: 'math-svg wheel-svg',
    role: 'img',
    'aria-label': '지름 10 cm 수레바퀴와 원주 비교 그림'
  });

  const cx = showRuler ? 124 : 220;
  const cy = 108;
  const r = showRuler ? 74 : 72;
  const bandR = r + 3;

  // 외접 정사각형 (한 변 = 지름 10 cm, 둘레 40 cm)
  if (showSquare) {
    svg.append(svgEl('rect', {
      x: cx - r, y: cy - r, width: r * 2, height: r * 2,
      fill: 'rgba(216, 114, 74, 0.08)',
      stroke: '#c95b3c', 'stroke-width': 3, rx: 2
    }));
  }

  // 나무 바퀴 본체
  svg.append(svgEl('circle', {cx, cy, r, fill: '#f3e5c3', stroke: '#8c6239', 'stroke-width': 9}));
  svg.append(svgEl('circle', {cx, cy, r: r - 9, fill: '#fbf4e2', stroke: '#b88c58', 'stroke-width': 2}));

  // 바퀴살 6개
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    svg.append(svgEl('line', {
      x1: +(cx + 12 * Math.cos(a)).toFixed(1),
      y1: +(cy + 12 * Math.sin(a)).toFixed(1),
      x2: +(cx + (r - 10) * Math.cos(a)).toFixed(1),
      y2: +(cy + (r - 10) * Math.sin(a)).toFixed(1),
      stroke: '#a67946', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: showHex ? 0.35 : 0.82
    }));
  }

  // 내접 정육각형 (정삼각형 6개, 한 변 = 반지름 5 cm, 둘레 30 cm)
  if (showHex) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = +(cx + r * Math.cos(a)).toFixed(2);
      const py = +(cy + r * Math.sin(a)).toFixed(2);
      pts.push(`${px},${py}`);
      svg.append(svgEl('line', {
        x1: cx, y1: cy, x2: px, y2: py,
        stroke: '#3a7d52', 'stroke-width': 1.8, 'stroke-dasharray': '4 3'
      }));
    }
    svg.append(svgEl('polygon', {
      points: pts.join(' '),
      fill: 'rgba(72, 142, 95, 0.14)',
      stroke: '#2e7d4b', 'stroke-width': 3.2, 'stroke-linejoin': 'round'
    }));
    svg.append(svgEl('text', {
      x: cx + r * 0.46, y: cy - r * 0.45,
      fill: '#23633a', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'
    }, '5 cm'));
  }

  // 지름 10 cm 표시선 (중심 통과)
  svg.append(svgEl('line', {
    x1: cx - r, y1: cy, x2: cx + r, y2: cy,
    stroke: '#355c7d', 'stroke-width': 2.5, 'stroke-dasharray': '5 4'
  }));
  svg.append(svgEl('circle', {cx: cx - r, cy, r: 4, fill: '#355c7d'}));
  svg.append(svgEl('circle', {cx: cx + r, cy, r: 4, fill: '#355c7d'}));
  if (centerPulse) {
    svg.append(svgEl('circle', {cx, cy, r: 22, fill: 'rgba(224, 139, 47, 0.25)', stroke: '#d97724', 'stroke-width': 2.5}));
  }
  svg.append(svgEl('circle', {cx, cy, r: 12, fill: centerPulse ? '#c96a24' : '#8c6239', stroke: '#5c3d1e', 'stroke-width': 2}));
  svg.append(svgEl('circle', {cx, cy, r: 4, fill: '#fff8e7'}));

  const dBox = svgEl('rect', {x: cx - 34, y: cy + 7, width: 68, height: 21, rx: 7, fill: '#fff9eb', stroke: '#8ea8ba'});
  const dTxt = svgEl('text', {x: cx, y: cy + 22, fill: '#234863', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'}, '지름 10 cm');
  svg.append(dBox, dTxt);

  // 감긴 천 띠 (원주) 및 첫 터치 이후 전체 둘레(원주) 안내선
  const turn = Math.max(0, Math.min(1, quarters / 4));
  if (sub === 0) {
    svg.append(svgEl('circle', {
      cx, cy, r: bandR,
      fill: 'none',
      stroke: turn > 0 ? '#4d8660' : '#cfa866',
      'stroke-width': turn > 0 ? 2.4 : 1.8,
      'stroke-dasharray': '5 4',
      opacity: turn > 0 ? 0.78 : 0.55,
      ...(turn > 0 ? {'data-circumference-guide': 'true'} : {})
    }));
  }
  if (sub === 0 && turn < 0.999) {
    const rad = turn * Math.PI * 2;
    const hp0 = polarTopCW(cx, cy, bandR, turn);
    const remLen = (1 - turn) * 90;
    const tx = +(hp0.x + Math.cos(rad) * remLen).toFixed(2);
    const ty = +(hp0.y + Math.sin(rad) * remLen).toFixed(2);
    const tailGroup = svgEl('g', {'data-band-tail': 'unwrapped'});
    tailGroup.append(
      svgEl('line', {
        x1: hp0.x, y1: hp0.y, x2: tx, y2: ty,
        stroke: '#e3b254', 'stroke-width': 8, 'stroke-linecap': 'round'
      }),
      svgEl('line', {
        x1: hp0.x, y1: hp0.y, x2: tx, y2: ty,
        stroke: '#fff8e5', 'stroke-width': 1.8, 'stroke-dasharray': '5 5', 'stroke-linecap': 'round'
      })
    );
    svg.append(tailGroup);
  }
  if (turn > 0) {
    svg.append(svgEl('path', {
      d: rimArcPath(cx, cy, bandR, turn),
      fill: 'none',
      stroke: highlightRim ? '#d97b29' : '#d89b3c',
      'stroke-width': 9,
      'stroke-linecap': 'round',
      class: 'wrapped-band-arc',
      'data-wrapped-arc': 'true'
    }));
    svg.append(svgEl('path', {
      d: rimArcPath(cx, cy, bandR, turn),
      fill: 'none',
      stroke: '#fff7df',
      'stroke-width': 2,
      'stroke-dasharray': '5 5',
      'stroke-linecap': 'round'
    }));
  }

  // Sub 0: 네 귀퉁이 가이드 점과 띠 손잡이 (바퀴·테두리·띠 직접 터치 지원)
  if (sub === 0) {
    for (let q = 1; q <= 4; q++) {
      const gp = polarTopCW(cx, cy, bandR, q === 4 ? 0 : q / 4);
      svg.append(svgEl('circle', {
        cx: gp.x, cy: gp.y, r: q <= quarters ? 5 : 6,
        fill: q <= quarters ? '#3f7a56' : '#fff7e2',
        stroke: '#6c8463', 'stroke-width': 2,
        class: 'rim-checkpoint', 'data-quarter': q
      }));
    }
    const hp = polarTopCW(cx, cy, bandR, turn >= 1 ? 1 : turn);
    const handleGroup = svgEl('g', {
      class: quarters < 4 ? 'tape-handle pulse-focus' : 'tape-handle done',
      'data-drag-handle': 'wheel-rim',
      style: 'cursor: grab'
    });
    handleGroup.append(
      svgEl('circle', {cx: hp.x, cy: hp.y, r: 16, fill: quarters < 4 ? '#e08b2f' : '#3d7a57', stroke: '#fff9ea', 'stroke-width': 3}),
      svgEl('text', {x: hp.x, y: hp.y + 5, fill: '#fff9ea', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'}, quarters < 4 ? '띠' : '✓')
    );
    svg.append(handleGroup);

    if (quarters === 0) {
      svg.append(
        svgEl('rect', {x: 318, y: 20, width: 86, height: 25, rx: 9, fill: '#fff5dc', stroke: '#cfa04c', 'stroke-width': 1.6}),
        svgEl('text', {x: 361, y: 37, fill: '#7c4c12', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '둘레 띠'),
        svgEl('rect', {x: 10, y: 82, width: 122, height: 48, rx: 11, fill: '#fff7e2', stroke: '#d39b3f', 'stroke-width': 1.8, 'stroke-dasharray': '5 3'}),
        svgEl('text', {x: 71, y: 102, fill: '#8a4f17', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '바퀴·띠를 눌러'),
        svgEl('text', {x: 71, y: 120, fill: '#8a4f17', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '둘레 감아 보기')
      );
    } else if (quarters < 4) {
      svg.append(
        svgEl('rect', {x: 10, y: 24, width: 124, height: 46, rx: 11, fill: '#eef6e8', stroke: '#4d8660', 'stroke-width': 1.8}),
        svgEl('text', {x: 72, y: 43, fill: '#26593b', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '원의 둘레 = 원주'),
        svgEl('text', {x: 72, y: 61, fill: '#8a4f17', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, `테두리 ${quarters}/4 감김`)
      );
    } else {
      svg.append(
        svgEl('rect', {x: 306, y: 40, width: 124, height: 46, rx: 11, fill: '#eaf4df', stroke: '#3d7a57', 'stroke-width': 2}),
        svgEl('text', {x: 368, y: 59, fill: '#215235', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '원의 둘레 = 원주'),
        svgEl('text', {x: 368, y: 77, fill: '#7f4d10', 'font-size': 12, 'font-weight': '800', 'text-anchor': 'middle'}, '한 바퀴 감기 완성!')
      );
    }
  }

  // Sub 1: 오른쪽에 펼친 길이 비교 자 (교과서 101쪽 방식)
  if (showRuler) {
    const rx = 228, ry = 54, scale = 4.5; // 40 cm = 180 px
    svg.append(svgEl('text', {x: rx, y: 34, fill: '#37513e', 'font-size': 13, 'font-weight': '800'}, '둘레를 직선 자 위에 펼쳐 비교해요'));

    // 정육각형 둘레 막대 (30 cm)
    svg.append(svgEl('rect', {
      x: rx, y: ry, width: showHex ? 30 * scale : 8, height: 18, rx: 5,
      fill: showHex ? '#4a9462' : '#d8dec9'
    }));
    svg.append(svgEl('text', {x: rx, y: ry - 5, fill: '#28643c', 'font-size': 12, 'font-weight': '800'},
      showHex ? '안쪽 정육각형: 10 × 3 = 30 cm' : '안쪽 정육각형 (대어 보기 전)'));

    // 원주 띠 막대 (~31.4 cm)
    svg.append(svgEl('rect', {
      x: rx, y: ry + 48, width: 31.4 * scale, height: 18, rx: 5,
      fill: '#df9a39', stroke: '#9f651b', 'stroke-width': 1.5
    }));
    svg.append(svgEl('text', {x: rx, y: ry + 43, fill: '#7f4d10', 'font-size': 12.5, 'font-weight': '800'}, '바퀴의 원주 (한 바퀴 띠)'));

    // 정사각형 둘레 막대 (40 cm)
    svg.append(svgEl('rect', {
      x: rx, y: ry + 96, width: showSquare ? 40 * scale : 8, height: 18, rx: 5,
      fill: showSquare ? '#cf6242' : '#d8dec9'
    }));
    svg.append(svgEl('text', {x: rx, y: ry + 91, fill: '#993b20', 'font-size': 12, 'font-weight': '800'},
      showSquare ? '바깥 정사각형: 10 × 4 = 40 cm' : '바깥 정사각형 (대어 보기 전)'));

    // 눈금자 (0 ~ 40 cm)
    const rulerY = ry + 138;
    svg.append(svgEl('line', {x1: rx, y1: rulerY, x2: rx + 42 * scale, y2: rulerY, stroke: '#4c5b4a', 'stroke-width': 2}));
    for (let cm = 0; cm <= 40; cm += 10) {
      const tx = rx + cm * scale;
      svg.append(svgEl('line', {x1: tx, y1: rulerY - 6, x2: tx, y2: rulerY + 6, stroke: '#4c5b4a', 'stroke-width': 2}));
      svg.append(svgEl('text', {x: tx, y: rulerY + 20, fill: '#3d4c3b', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, `${cm}`));
    }
    svg.append(svgEl('text', {x: rx + 42 * scale + 8, y: rulerY + 5, fill: '#3d4c3b', 'font-size': 11, 'font-weight': '700'}, '(cm)'));

    // 지름 1칸(10 cm) 표시
    svg.append(svgEl('path', {
      d: `M ${rx} ${rulerY + 28} Q ${rx + 5 * scale} ${rulerY + 38} ${rx + 10 * scale} ${rulerY + 28}`,
      fill: 'none', stroke: '#355c7d', 'stroke-width': 1.8
    }));
    svg.append(svgEl('text', {x: rx + 5 * scale, y: rulerY + 46, fill: '#234863', 'font-size': 11, 'font-weight': '800', 'text-anchor': 'middle'}, '지름 1배(10 cm)'));
  }

  return svg;
}

// 2단계 A: 지름 10 cm, 20 cm 두 바퀴의 띠를 펼쳐 중심을 지나는 자와 비교 (같은 축척)
// Keep the coiled and straight portions on one scale. Their combined length is fixed.
export function previewWheelStrip(row, fraction) {
  const t = Math.max(0, Math.min(1, fraction));
  const length = Number(row.dataset.stripLength);
  const exposed = t * length;
  const diameter = row.dataset.unrollWheel === 'w10' ? 10 : 20;
  const cm = diameter * 3.14;
  row.setAttribute('aria-label', `지름 ${diameter} cm · 펼친 띠 ${(cm*t).toFixed(1)} cm · 남은 띠 ${(cm*(1-t)).toFixed(1)} cm`);
  const coil = row.querySelector('.strip-coil');
  coil.setAttribute('stroke-dasharray', (100 * (1 - t)) + ' 100');
  coil.style.visibility = t === 1 ? 'hidden' : 'visible';
  row.querySelector('.strip-length').setAttribute('x2', 98 + exposed);
  row.querySelector('.strip-grip').setAttribute('transform', 'translate(' + exposed + ' 0)');
  const pin = row.querySelector('.strip-reading');
  pin.setAttribute('transform','translate('+exposed+' 0)');
  pin.style.visibility = t>0 && t<1 ? 'visible' : 'hidden';
  pin.querySelector('text').textContent=(cm*t).toFixed(1)+' cm';
  row.querySelector('.strip-arrow').style.visibility = t === 0 ? 'visible' : 'hidden';
  row.dataset.pulled = String(Math.round(t * 1000));
}

export function buildPiCompareSvg({unrolled10 = false, unrolled20 = false, pull10 = 0, pull20 = 0, highlightOrder = false}) {
  const svg = svgEl('svg', {viewBox:'0 0 440 245', class:'math-svg pi-compare-svg', role:'group','aria-label':'바퀴에 감은 띠를 눈금 위로 당겨 길이 재기'});
  for(const [d, y, complete, partial] of [[10,67,unrolled10,pull10],[20,205,unrolled20,pull20]]){
    const scale = 4.6, r = d * scale / 2, cy = y - r, cx = 98;
    const length = d * 3.14 * scale;
    const id = 'w' + d;
    const row = svgEl('g', {class:'wheel-unroll-row ' + (complete?'done':'ready'),'data-unroll-wheel':id,'data-drop-slot':complete?'':id,'data-strip-length':length});
    row.append(svgEl('rect',{x:5,y:d===10?0:109,width:430,height:d===10?109:136,fill:'transparent'}));
    row.append(svgEl('circle',{cx,cy,r,fill:'#f4dfae',stroke:'#895d37','stroke-width':2}));
    for(let a=0;a<180;a+=45){
      row.append(svgEl('line',{x1:cx-r+3,x2:cx+r-3,y1:cy,y2:cy,transform:'rotate('+a+' '+cx+' '+cy+')',stroke:'#be9562','stroke-width':2}));
    }
    row.append(svgEl('line',{x1:cx-r,x2:cx+r,y1:cy,y2:cy,stroke:'#426f87','stroke-width':2.4}));
    row.append(svgEl('circle',{cx,cy,r:4,fill:'#75482a'}),svgEl('text',{x:cx+r+12,y:cy+4,fill:'#33574d','font-size':13,'font-weight':700},'지름 '+d+' cm'));
    row.append(svgEl('circle',{class:'strip-coil',cx,cy,r,pathLength:100,fill:'none',stroke:'#da862e','stroke-width':5,transform:'rotate(90 '+cx+' '+cy+')'}));
    const max = d===10 ? 36 : 66;
    row.append(svgEl('rect',{x:cx-4,y:y+4,width:max*scale+8,height:19,rx:3,fill:'#fff3cf',stroke:'#bc9b66'}));
    let ticks = '';
    for(let cm=0;cm<=max;cm++){
      const x = cx+cm*scale;
      ticks += 'M'+x+' '+(y+4)+'v'+(cm%10===0?10:cm%5===0?7:4);
      if(cm%10===0)row.append(svgEl('text',{x,y:y+37,'text-anchor':'middle',fill:'#4c4737','font-size':14,'font-weight':700},String(cm)));
    }
    row.append(svgEl('path',{d:ticks,fill:'none',stroke:'#796543','stroke-width':1}),svgEl('text',{x:cx+max*scale+10,y:y+18,fill:'#605540','font-size':12},'cm'));
    row.append(svgEl('line',{class:'strip-length',x1:cx,y1:y,x2:cx,y2:y,stroke:'#d27928','stroke-width':6,'stroke-linecap':'round'}));
    const grip = svgEl('g',{class:'strip-grip','data-strip-grip':'',style:complete?'':'cursor:grab;touch-action:none'});
    if(!complete){
      grip.setAttribute('tabindex','0');
      grip.setAttribute('role','button');
      grip.setAttribute('aria-label', '지름 '+d+' cm 바퀴의 띠 끝. 오른쪽으로 당기거나 Enter로 펼치기');
    }
    if(complete){
      grip.append(svgEl('path',{d:`M${cx-4} ${y-6}h8l-4 7z`,fill:'#5c4733'}));
    }else{
      grip.append(svgEl('rect',{class:'strip-hit',x:cx-34,y:y-34,width:68,height:68,rx:12,fill:'transparent'}));
      const thumb=svgEl('g',{class:'strip-thumb',transform:`translate(${cx} ${y})`});
      thumb.append(
        svgEl('ellipse',{class:'strip-press-ring',cx:-3,cy:-9,rx:22,ry:16,fill:'none',stroke:'#d69b4d','stroke-width':2,'stroke-dasharray':'4 3'}),
        svgEl('path',{class:'strip-fabric',d:'M0 1h-15q-4 0-5-4l-2-10q-1-5 5-6l25-3q6 0 6 5v10q0 4-4 5L1 1z',fill:'#d36c29',stroke:'#754125','stroke-width':2}),
        svgEl('path',{d:'M-20 -13q-2-4 2-5l26-4q5-1 6 3l-32 6z',fill:'#f5ac61',stroke:'#86502f','stroke-width':1}),
        svgEl('path',{d:'M-16-12l2 7m3-8 2 7m3-8 2 7',stroke:'#ffe1a8','stroke-width':2.1,'stroke-linecap':'round',fill:'none'}),
        svgEl('circle',{cx:7,cy:-12,r:2.3,fill:'#74412d',stroke:'#ffdda7','stroke-width':1.2}),
        svgEl('path',{d:'M0 0v5',stroke:'#753b1d','stroke-width':2.5}));
      grip.append(thumb);
    }
    const arrow=svgEl('g',{class:'strip-arrow','pointer-events':'none'});arrow.append(svgEl('path',{d:'M118 '+(y-8)+'h30l-5 -4m5 4 -5 4',fill:'none',stroke:'#557b67','stroke-width':2.4}),svgEl('text',{class:'strip-prompt',x:154,y:y-5,fill:'#355d4b','font-size':13,'font-weight':700},'띠 끝 잡기'));
    const pin=svgEl('g',{class:'strip-reading','pointer-events':'none','aria-hidden':'true'});
    pin.append(svgEl('path',{d:`M${cx} ${y+4}v17l-4 4`,fill:'none',stroke:'#804324','stroke-width':1.7}),svgEl('rect',{x:cx-24,y:y+24,width:48,height:16,rx:5,fill:'#fff2ce',stroke:'#bc8249'}),svgEl('text',{x:cx,y:y+36,'text-anchor':'middle',fill:'#623b24','font-size':11,'font-weight':800}));
    row.append(arrow,grip,pin);
    if(!complete && d===10){
      const hand=svgEl('g',{transform:`translate(${cx} ${y-13})`,'aria-hidden':'true','pointer-events':'none'});
      hand.append(svgEl('path',{class:'strip-demo-hand',d:'M-6 -4v-8q1-4 4-1l2 8v-12q2-4 4-1l1 12 2-6q2-2 4 0l-1 12q-1 7-10 8l-8-6-5-7q0-4 4-2z',fill:'#fff6dc',stroke:'#785736','stroke-width':1.8,'stroke-linejoin':'round'}));
      row.append(hand);
    }
    if(complete){
      row.append(svgEl('text',{x:cx+length,y:y-14,'text-anchor':'middle',fill:highlightOrder?'#a33f25':'#6c451f','font-weight':800,'font-size':14},'약 '+(d*3.14).toFixed(1)+' cm'));
    }
    svg.append(row);
    previewWheelStrip(row,complete?1:partial);
  }
  return svg;
}
// 2단계 B/C: 띠와 바퀴 짝짓기 시각 검증 도해
export function buildWheelMatchSvg({wheelDiameter = 10, stripLength = null, mode = 'pick-strip'}) {
  const svg = svgEl('svg', {
    viewBox: '0 0 420 190',
    class: 'math-svg wheel-match-svg',
    role: 'img',
    'aria-label': `지름 ${wheelDiameter} cm 바퀴와 천 띠 연결 그림`
  });

  const cx = 210, cy = 96;
  const r = wheelDiameter === 6 ? 46 : wheelDiameter === 8 ? 58 : wheelDiameter === 10 ? 66 : 76;

  svg.append(svgEl('circle', {cx, cy, r, fill: '#f3e5c3', stroke: '#8c6239', 'stroke-width': 8}));
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    svg.append(svgEl('line', {
      x1: cx, y1: cy, x2: +(cx + (r - 6) * Math.cos(a)).toFixed(1), y2: +(cy + (r - 6) * Math.sin(a)).toFixed(1),
      stroke: '#a87c4a', 'stroke-width': 4.5
    }));
  }
  svg.append(svgEl('line', {x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: '#2d5c7f', 'stroke-width': 2.5, 'stroke-dasharray': '5 3'}));
  svg.append(svgEl('circle', {cx, cy, r: 8, fill: '#7c532d'}));
  svg.append(svgEl('rect', {x: cx - 38, y: cy + 8, width: 76, height: 22, rx: 7, fill: '#fff9eb', stroke: '#8ea8ba'}));
  svg.append(svgEl('text', {x: cx, y: cy + 23, fill: '#224964', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'}, `지름 ${wheelDiameter} cm`));

  const needed = circumferenceByDiameter(wheelDiameter);
  if (stripLength !== null) {
    const ratio = stripLength / needed;
    const clamped = Math.min(1, ratio);
    const isExact = Math.abs(ratio - 1) < 0.001;
    const color = isExact ? '#387d52' : '#cf5c36';
    svg.append(svgEl('path', {
      d: rimArcPath(cx, cy, r + 4, clamped),
      fill: 'none', stroke: color, 'stroke-width': 8, 'stroke-linecap': 'round'
    }));
    if (ratio > 1.02) {
      // 남아서 바깥으로 한 겹 더 감기는 모습 표시
      const extra = Math.min(1, ratio - 1);
      svg.append(svgEl('path', {
        d: rimArcPath(cx, cy, r + 14, extra),
        fill: 'none', stroke: '#cf5c36', 'stroke-width': 6, 'stroke-dasharray': '6 4', 'stroke-linecap': 'round'
      }));
    }
    svg.append(svgEl('text', {
      x: cx, y: 18,
      fill: isExact ? '#25603b' : '#a83c1d',
      'font-size': 13, 'font-weight': '800', 'text-anchor': 'middle'
    }, isExact
      ? `딱 한 바퀴! 지름 ${wheelDiameter} cm × 3.14 = ${needed} cm`
      : ratio < 1
        ? `${stripLength} cm 띠는 바퀴 둘레보다 짧아 빈틈이 남아요`
        : `${stripLength} cm 띠는 한 바퀴를 넘겨 남아요`));
  } else {
    svg.append(svgEl('circle', {
      cx, cy, r: r + 5, fill: 'none', stroke: '#c59c5b', 'stroke-width': 3, 'stroke-dasharray': '7 5',
      'data-drop-slot': mode === 'pick-strip' ? 'wheel10' : ''
    }));
    svg.append(svgEl('text', {
      x: cx, y: 18, fill: '#6c5a3b', 'font-size': 13, 'font-weight': '700', 'text-anchor': 'middle'
    }, mode === 'pick-strip' ? '아래 천 띠를 골라 바퀴 테두리에 대어 봐요' : '예비 띠(원주 25.12 cm)에 꼭 맞는 바퀴를 골라요'));
  }

  return svg;
}

// 3단계: 반지름 5 cm 원의 넓이 어림 (안쪽 정사각형 50 cm² · 바깥 정사각형 100 cm² · 1 cm² 모눈 60~88 cm²)
export function buildAreaEstimateSvg({showInner = false, showOuter = false, showGrid = false}) {
  const svg = svgEl('svg', {
    viewBox: '0 0 468 224',
    class: 'math-svg area-est-svg',
    role: 'img',
    'aria-label': '반지름 5 cm 등불 원형 틀과 안쪽·바깥쪽 정사각형 넓이 비교'
  });

  const cx = 128, cy = 112, unit = 16.5, r = 5 * unit; // r = 82.5 px

  // 바깥 정사각형 (10 cm × 10 cm = 100 cm²)
  if (showOuter) {
    svg.append(svgEl('rect', {
      x: cx - r, y: cy - r, width: r * 2, height: r * 2,
      fill: 'rgba(224, 122, 79, 0.18)', stroke: '#c85a32', 'stroke-width': 3
    }));
  }

  // 등불 원형 천 내부 (넓이 = 색칠된 면!)
  svg.append(svgEl('circle', {
    cx, cy, r,
    fill: 'rgba(242, 200, 91, 0.55)',
    stroke: '#9b6d24', 'stroke-width': 3.5,
    'data-drop-slot': 'circle-frame'
  }));

  // 안쪽 정사각형 (네 직각삼각형 = 50 cm²)
  if (showInner) {
    const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
    svg.append(svgEl('polygon', {
      points: pts,
      fill: 'rgba(73, 150, 98, 0.34)',
      stroke: '#2c7a47', 'stroke-width': 3, 'stroke-linejoin': 'round'
    }));
    svg.append(svgEl('line', {x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: '#2c7a47', 'stroke-width': 1.8}));
    svg.append(svgEl('line', {x1: cx, y1: cy - r, x2: cx, y2: cy + r, stroke: '#2c7a47', 'stroke-width': 1.8}));
    // 직각 기호
    svg.append(svgEl('polyline', {
      points: `${cx + 10},${cy} ${cx + 10},${cy - 10} ${cx},${cy - 10}`,
      fill: 'none', stroke: '#2c7a47', 'stroke-width': 1.6
    }));
  }

  // 1 cm² 모눈 보기 (교과서 107쪽: 초록 안쪽 60칸, 빨간 바깥쪽 88칸)
  if (showGrid) {
    const {cells} = countCircleGridBounds(5);
    for (const cell of cells) {
      const x = cx + cell.ix * unit;
      const y = cy + cell.iy * unit;
      svg.append(svgEl('rect', {
        x, y, width: unit, height: unit,
        fill: cell.isInner ? 'rgba(62, 142, 89, 0.28)' : cell.isOuter ? 'rgba(225, 128, 76, 0.18)' : 'none',
        stroke: '#8fa089', 'stroke-width': 0.65
      }));
    }
    svg.append(svgEl('circle', {cx, cy, r, fill: 'none', stroke: '#7a4f13', 'stroke-width': 2.6}));
  }

  // 반지름 5 cm 표시
  svg.append(svgEl('line', {x1: cx, y1: cy, x2: cx + r, y2: cy, stroke: '#234966', 'stroke-width': 2.6, 'stroke-dasharray': '4 3'}));
  svg.append(svgEl('line', {x1: cx, y1: cy, x2: cx, y2: cy - r, stroke: '#234966', 'stroke-width': 2.6, 'stroke-dasharray': '4 3'}));
  svg.append(svgEl('circle', {cx, cy, r: 4, fill: '#234966'}));
  svg.append(svgEl('rect', {x: cx + 14, y: cy + 5, width: 56, height: 19, rx: 6, fill: '#fff9eb', stroke: '#8ea8ba'}));
  svg.append(svgEl('text', {x: cx + 42, y: cy + 18, fill: '#234966', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, '5 cm'));
  svg.append(svgEl('text', {x: cx - 22, y: cy - r / 2 + 4, fill: '#234966', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, '5 cm'));

  // 오른쪽 요약 설명 카드
  const infoX = 238;
  svg.append(svgEl('rect', {x: infoX, y: 24, width: 218, height: 176, rx: 14, fill: '#fff9eb', stroke: '#d4c399'}));
  svg.append(svgEl('text', {x: infoX + 14, y: 48, fill: '#35543f', 'font-size': 13, 'font-weight': '800'},
    showGrid ? '1 cm² 모눈으로 촘촘히 보기' : '정사각형으로 넓이 어림하기'));

  if (!showGrid) {
    svg.append(svgEl('text', {x: infoX + 14, y: 78, fill: showInner ? '#266b3e' : '#8b8672', 'font-size': 12, 'font-weight': '800'},
      showInner ? '● 안쪽 정사각형: 50 cm²' : '○ 안쪽 정사각형 (대기)'));
    if (showInner) {
      svg.append(svgEl('text', {x: infoX + 22, y: 96, fill: '#4c6350', 'font-size': 11, 'font-weight': '700'}, '삼각형 (5×5÷2)×4 = 50 cm²'));
    }
    svg.append(svgEl('text', {x: infoX + 14, y: 128, fill: showOuter ? '#a84422' : '#8b8672', 'font-size': 12, 'font-weight': '800'},
      showOuter ? '● 바깥 정사각형: 100 cm²' : '○ 바깥 정사각형 (대기)'));
    if (showOuter) {
      svg.append(svgEl('text', {x: infoX + 22, y: 146, fill: '#6d5043', 'font-size': 11, 'font-weight': '700'}, '한 변 10 cm × 10 cm = 100 cm²'));
    }
    svg.append(svgEl('text', {x: infoX + 14, y: 180, fill: '#7c5316', 'font-size': 11.5, 'font-weight': '800'},
      showInner && showOuter ? '50 cm² < 원의 넓이 < 100 cm²' : '두 정사각형을 원에 맞춰 봐요'));
  } else {
    svg.append(svgEl('text', {x: infoX + 14, y: 78, fill: '#266b3e', 'font-size': 12, 'font-weight': '800'}, '● 초록 모눈 안: 60칸 (60 cm²)'));
    svg.append(svgEl('text', {x: infoX + 22, y: 96, fill: '#4c6350', 'font-size': 11, 'font-weight': '700'}, '한 사분면 15칸 × 4 = 60 cm²'));
    svg.append(svgEl('text', {x: infoX + 14, y: 128, fill: '#a84422', 'font-size': 12, 'font-weight': '800'}, '● 주황 모눈 안: 88칸 (88 cm²)'));
    svg.append(svgEl('text', {x: infoX + 22, y: 146, fill: '#6d5043', 'font-size': 11, 'font-weight': '700'}, '한 사분면 22칸 × 4 = 88 cm²'));
    svg.append(svgEl('text', {x: infoX + 14, y: 180, fill: '#7c5316', 'font-size': 11.5, 'font-weight': '800'}, '60 cm² < 원의 넓이 < 88 cm²'));
  }

  return svg;
}

// 4단계: 원 조각(8·16·32·64등분) 위아래 번갈아 이어 붙이기 (유한 등분 곡선 호 보존!)
export function buildSectorRearrangeSvg({slices = 8, placedCount = 8, showLabels = false, interactiveLabels = true, widthLabel = '', heightLabel = '', highlightRimHalf = false, pickedSlot = ''}) {
  const svg = svgEl('svg', {
    viewBox: '0 0 496 214',
    class: 'math-svg sector-svg',
    role: 'img',
    'aria-label': `${slices}등분한 원 조각을 위아래 번갈아 이어 붙인 그림`
  });

  // 왼쪽 원본 원 (반지름 5 cm)
  const cx = 78, cy = 108, R = 58;
  for (let i = 0; i < slices; i++) {
    const a0 = -Math.PI + (i * Math.PI * 2) / slices;
    const a1 = -Math.PI + ((i + 1) * Math.PI * 2) / slices;
    const x0 = +(cx + R * Math.cos(a0)).toFixed(2);
    const y0 = +(cy + R * Math.sin(a0)).toFixed(2);
    const x1 = +(cx + R * Math.cos(a1)).toFixed(2);
    const y1 = +(cy + R * Math.sin(a1)).toFixed(2);
    const isTopHalf = i < slices / 2;
    const removed = slices === 8 && i < placedCount;
    svg.append(svgEl('path', {
      d: `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1} Z`,
      fill: removed ? (isTopHalf ? 'rgba(116,143,72,0.18)' : 'rgba(227,178,60,0.18)') : (isTopHalf ? '#769149' : '#e3b23c'),
      stroke: '#5b4629', 'stroke-width': slices >= 32 ? 0.6 : 1.1
    }));
  }
  // 위·아래 반원 호 색상 구분 (위쪽 초록 호 = 원주의 1/2, 아래쪽 황금 호 = 원주의 1/2)
  svg.append(svgEl('path', {
    d: `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`,
    fill: 'none', stroke: '#b83b5e', 'stroke-width': 3
  }));
  svg.append(svgEl('path', {
    d: `M ${cx + R} ${cy} A ${R} ${R} 0 0 1 ${cx - R} ${cy}`,
    fill: 'none', stroke: '#2c7da0', 'stroke-width': 3
  }));
  svg.append(svgEl('text', {x: cx, y: cy + R + 20, fill: '#3b4f3d', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, `반지름 5 cm (${slices}등분)`));

  // 화살표
  svg.append(svgEl('text', {x: 154, y: 113, fill: '#6c5a3e', 'font-size': 20, 'font-weight': '800', 'text-anchor': 'middle'}, '→'));

  // 오른쪽 번갈아 이어 붙인 도형 (정확한 합동 부채꼴 호 렌더링!)
  const theta = Math.PI / slices;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const xStart = 182;
  const yBase = 108 + (R * cosT) / 2;
  const activeCount = slices === 8 ? placedCount : slices;

  const dropGroup = svgEl('g', {'data-drop-slot': 'sector-comb'});
  // 빈 슬롯 가이드 (8등분 조립 중일 때)
  if (slices === 8 && placedCount < 8) {
    for (let idx = placedCount; idx < 8; idx++) {
      const k = Math.floor(idx / 2);
      const isDown = idx % 2 === 0;
      const dPath = isDown
        ? (() => {
            const ax = +(xStart + (2 * k + 1) * R * sinT).toFixed(2);
            const ay = +yBase.toFixed(2);
            const lx = +(xStart + 2 * k * R * sinT).toFixed(2);
            const ly = +(yBase - R * cosT).toFixed(2);
            const rx = +(xStart + (2 * k + 2) * R * sinT).toFixed(2);
            const ry = ly;
            return `M ${ax} ${ay} L ${lx} ${ly} A ${R} ${R} 0 0 1 ${rx} ${ry} Z`;
          })()
        : (() => {
            const ax = +(xStart + (2 * k + 2) * R * sinT).toFixed(2);
            const ay = +(yBase - R * cosT).toFixed(2);
            const lx = +(xStart + (2 * k + 1) * R * sinT).toFixed(2);
            const ly = +yBase.toFixed(2);
            const rx = +(xStart + (2 * k + 3) * R * sinT).toFixed(2);
            const ry = ly;
            return `M ${ax} ${ay} L ${lx} ${ly} A ${R} ${R} 0 0 0 ${rx} ${ry} Z`;
          })();
      dropGroup.append(svgEl('path', {
        d: dPath,
        fill: idx === placedCount ? 'rgba(255, 243, 196, 0.85)' : 'rgba(255, 250, 235, 0.45)',
        stroke: idx === placedCount ? '#c9822b' : '#b3a382',
        'stroke-width': idx === placedCount ? 2.2 : 1.4,
        'stroke-dasharray': '4 3'
      }));
    }
  }

  // 놓인 부채꼴 조각들 (짝수 idx: 위쪽 호 초록 조각, 홀수 idx: 아래쪽 호 황금 조각)
  for (let idx = 0; idx < activeCount; idx++) {
    const k = Math.floor(idx / 2);
    const isDown = idx % 2 === 0;
    if (isDown) {
      const ax = +(xStart + (2 * k + 1) * R * sinT).toFixed(2);
      const ay = +yBase.toFixed(2);
      const lx = +(xStart + 2 * k * R * sinT).toFixed(2);
      const ly = +(yBase - R * cosT).toFixed(2);
      const rx = +(xStart + (2 * k + 2) * R * sinT).toFixed(2);
      const ry = ly;
      dropGroup.append(svgEl('path', {
        d: `M ${ax} ${ay} L ${lx} ${ly} A ${R} ${R} 0 0 1 ${rx} ${ry} Z`,
        fill: '#769149', stroke: '#4d612c', 'stroke-width': slices >= 32 ? 0.65 : 1.2
      }));
      dropGroup.append(svgEl('path', {
        d: `M ${lx} ${ly} A ${R} ${R} 0 0 1 ${rx} ${ry}`,
        fill: 'none', stroke: '#b83b5e', 'stroke-width': highlightRimHalf ? 3.8 : 2.6
      }));
    } else {
      const ax = +(xStart + (2 * k + 2) * R * sinT).toFixed(2);
      const ay = +(yBase - R * cosT).toFixed(2);
      const lx = +(xStart + (2 * k + 1) * R * sinT).toFixed(2);
      const ly = +yBase.toFixed(2);
      const rx = +(xStart + (2 * k + 3) * R * sinT).toFixed(2);
      const ry = ly;
      dropGroup.append(svgEl('path', {
        d: `M ${ax} ${ay} L ${lx} ${ly} A ${R} ${R} 0 0 0 ${rx} ${ry} Z`,
        fill: '#e3b23c', stroke: '#8f6916', 'stroke-width': slices >= 32 ? 0.65 : 1.2
      }));
      dropGroup.append(svgEl('path', {
        d: `M ${lx} ${ly} A ${R} ${R} 0 0 0 ${rx} ${ry}`,
        fill: 'none', stroke: '#2c7da0', 'stroke-width': 2.6
      }));
    }
  }
  svg.append(dropGroup);

  const totalWidth = slices * R * sinT;
  const topY = yBase - R;

  if (showLabels) {
    // 가로 브래킷 (원주의 1/2)
    svg.append(svgEl('line', {
      x1: xStart, y1: topY - 12, x2: xStart + totalWidth, y2: topY - 12,
      stroke: '#b83b5e', 'stroke-width': 2.2, 'stroke-dasharray': '4 3'
    }));
    const wBox = svgEl('g', {
      'data-drop-slot': interactiveLabels ? 'rect-width' : undefined,
      'data-slot-token': interactiveLabels && widthLabel ? `dimword:${widthLabel}` : undefined,
      'data-token-label': interactiveLabels && widthLabel ? widthLabel : undefined,
      class: pickedSlot === 'rect-width' ? 'picked-slot' : undefined,
      style: interactiveLabels ? 'cursor: pointer' : undefined
    });
    wBox.append(
      svgEl('rect', {
        x: xStart + totalWidth / 2 - 76, y: topY - 36, width: 152, height: 22, rx: 7,
        fill: widthLabel ? '#eef5e4' : '#fff6dc',
        stroke: widthLabel ? '#3f7a52' : '#b83b5e', 'stroke-width': 2
      }),
      svgEl('text', {
        x: xStart + totalWidth / 2, y: topY - 21,
        fill: widthLabel ? '#235334' : '#9c2d4b', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'
      }, widthLabel || '가로: 무엇과 같을까?')
    );
    svg.append(wBox);

    // 세로 브래킷 (반지름)
    const rightX = xStart + (slices + 1) * R * sinT + 8;
    svg.append(svgEl('line', {
      x1: rightX, y1: yBase - R * cosT, x2: rightX, y2: yBase,
      stroke: '#234966', 'stroke-width': 2.4
    }));
    const hBox = svgEl('g', {
      'data-drop-slot': interactiveLabels ? 'rect-height' : undefined,
      'data-slot-token': interactiveLabels && heightLabel ? `dimword:${heightLabel}` : undefined,
      'data-token-label': interactiveLabels && heightLabel ? heightLabel : undefined,
      class: pickedSlot === 'rect-height' ? 'picked-slot' : undefined,
      style: interactiveLabels ? 'cursor: pointer' : undefined
    });
    hBox.append(
      svgEl('rect', {
        x: rightX + 6, y: yBase - (R * cosT) / 2 - 12, width: 102, height: 24, rx: 7,
        fill: heightLabel ? '#eef5e4' : '#fff6dc',
        stroke: heightLabel ? '#3f7a52' : '#234966', 'stroke-width': 2
      }),
      svgEl('text', {
        x: rightX + 57, y: yBase - (R * cosT) / 2 + 4,
        fill: heightLabel ? '#235334' : '#234966', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'
      }, heightLabel || '세로: ?')
    );
    svg.append(hBox);
  } else if (slices === 8 && placedCount < 8) {
    svg.append(svgEl('text', {
      x: xStart + 92, y: 28, fill: '#7a5217', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'
    }, `조각을 위아래 번갈아 놓아요 (${placedCount}/8조각)`));
  } else {
    svg.append(svgEl('text', {
      x: xStart + totalWidth / 2, y: 28, fill: '#2f5c41', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'
    }, slices < 32 ? `${slices}등분: 위아래에 둥근 곡선이 남아 있어요` : `${slices}등분: 직사각형에 아주 가까워졌어요!`));
  }

  svg.append(svgEl('text', {
    x: 310, y: 198, fill: '#4e5f4a', 'font-size': 11.5, 'font-weight': '700', 'text-anchor': 'middle'
  }, '조각을 옮겨 붙여도 천의 전체 넓이는 그대로예요'));

  return svg;
}

// 5단계: 가운데 창(반지름 2 cm)을 뚫은 등불 천(바깥 반지름 5 cm) & 선물 봉인 표찰 도해
export function buildRingSealSvg({windowCut = false, mode = 'cut', rimTag = '', areaTag = '', highlightTarget = '', pickedSlot = ''}) {
  const warnRim = highlightTarget === 'rim' || highlightTarget === 'both';
  const warnArea = highlightTarget === 'area' || highlightTarget === 'both';
  const svg = svgEl('svg', {
    viewBox: '0 0 478 220',
    class: 'math-svg ring-seal-svg',
    role: 'img',
    'aria-label': '바깥 반지름 5 cm, 안쪽 창 반지름 2 cm인 원형 등불 천과 표찰'
  });

  const cx = mode === 'tags' ? 136 : 142;
  const cy = 110;
  const scale = 15.2;
  const R = 5 * scale; // 76 px
  const r = 2 * scale; // 30.4 px (정확한 5:2 비율)

  if (mode === 'tags') {
    // 삼베 선물 꾸러미 배경 (시안 3컷 재질 반영)
    svg.append(svgEl('rect', {
      x: cx - 102, y: cy - 84, width: 204, height: 168, rx: 18,
      fill: '#d8c29d', stroke: '#9b7d52', 'stroke-width': 3
    }));
    svg.append(svgEl('line', {x1: cx - 102, y1: cy, x2: cx + 102, y2: cy, stroke: '#b29160', 'stroke-width': 6}));
    svg.append(svgEl('line', {x1: cx, y1: cy - 84, x2: cx, y2: cy + 84, stroke: '#b29160', 'stroke-width': 6}));
  }

  // 빛나는 배경 후광 (창을 뚫었을 때)
  if (windowCut) {
    svg.append(svgEl('circle', {cx, cy, r: r + 4, fill: '#fff1b8'}));
  }

  // 바깥 원 또는 구멍 뚫린 도넛 천 (fill-rule: evenodd)
  if (windowCut) {
    const ringD = [
      `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx} ${cy + R} A ${R} ${R} 0 1 1 ${cx} ${cy - R} Z`,
      `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx} ${cy + r} A ${r} ${r} 0 1 0 ${cx} ${cy - r} Z`
    ].join(' ');
    svg.append(svgEl('path', {
      d: ringD,
      'fill-rule': 'evenodd',
      fill: warnArea ? '#f0be49' : '#dfae3b',
      stroke: '#6c5122', 'stroke-width': 2.5
    }));
    // 바느질 땀 장식
    svg.append(svgEl('circle', {cx, cy, r: R - 5, fill: 'none', stroke: '#fff7df', 'stroke-width': 1.8, 'stroke-dasharray': '5 4'}));
    svg.append(svgEl('circle', {cx, cy, r: r + 4, fill: 'none', stroke: '#fff7df', 'stroke-width': 1.6, 'stroke-dasharray': '4 4'}));
    // 가운데 창 빛 표현 (동그란 천 가운데 비운 뒤 빛이 나올 창 가독성 강화)
    svg.append(svgEl('circle', {cx, cy, r, fill: '#fff6c4', stroke: '#b58429', 'stroke-width': 2.2}));
    svg.append(svgEl('circle', {cx, cy, r: r * 0.56, fill: '#ffe27a', opacity: 0.72}));
    svg.append(svgEl('text', {x: cx, y: cy + 17, fill: '#87560d', 'font-size': 10.5, 'font-weight': '800', 'text-anchor': 'middle'}, '빛 창'));
  } else {
    svg.append(svgEl('circle', {cx, cy, r: R, fill: '#dfae3b', stroke: '#6c5122', 'stroke-width': 2.5}));
    svg.append(svgEl('circle', {cx, cy, r: R - 5, fill: 'none', stroke: '#fff7df', 'stroke-width': 1.8, 'stroke-dasharray': '5 4'}));
    const cutSlot = svgEl('g', {'data-drop-slot': 'cut-window', class: 'pulse-focus', style: 'cursor: pointer'});
    cutSlot.append(
      svgEl('circle', {
        cx, cy, r,
        fill: 'rgba(255, 250, 230, 0.65)', stroke: '#8c4a27', 'stroke-width': 2.5, 'stroke-dasharray': '5 4'
      }),
      svgEl('text', {x: cx, y: cy + 17, fill: '#7c3b1a', 'font-size': 10.5, 'font-weight': '800', 'text-anchor': 'middle'}, '창 2 cm')
    );
    svg.append(cutSlot);
  }

  // 바깥 테두리 강조 (원주 표찰용)
  if (mode === 'tags') {
    svg.append(svgEl('circle', {
      cx, cy, r: R + 3, fill: 'none',
      stroke: warnRim ? '#c84b31' : '#3a6b4c',
      'stroke-width': warnRim ? 5 : 3.2,
      'stroke-dasharray': '7 4'
    }));
  }

  // 반지름 치수선 (중심 → 바깥 5 cm, 중심 → 안쪽 2 cm)
  if (mode !== 'tags') {
    svg.append(svgEl('line', {x1: cx, y1: cy, x2: cx + R, y2: cy, stroke: '#1f4866', 'stroke-width': 2.4}));
    svg.append(svgEl('line', {x1: cx, y1: cy, x2: cx, y2: cy - r, stroke: '#8c3b2b', 'stroke-width': 2.4}));
    svg.append(svgEl('circle', {cx, cy, r: 3.5, fill: '#1f4866'}));
    svg.append(svgEl('rect', {x: cx + 26, y: cy + 5, width: 44, height: 18, rx: 5, fill: '#fff9eb', stroke: '#8ea8ba'}));
    svg.append(svgEl('text', {x: cx + 48, y: cy + 18, fill: '#1f4866', 'font-size': 11, 'font-weight': '800', 'text-anchor': 'middle'}, '5 cm'));
    svg.append(svgEl('rect', {x: cx - 42, y: cy - r / 2 - 9, width: 38, height: 17, rx: 5, fill: '#fff9eb', stroke: '#c79b8e'}));
    svg.append(svgEl('text', {x: cx - 23, y: cy - r / 2 + 3, fill: '#8c3b2b', 'font-size': 10.5, 'font-weight': '800', 'text-anchor': 'middle'}, '2 cm'));

    // 오른쪽 계산 안내판
    const rx = 242;
    svg.append(svgEl('rect', {x: rx, y: 30, width: 222, height: 160, rx: 14, fill: '#fff9eb', stroke: '#d5c39a'}));
    svg.append(svgEl('text', {x: rx + 14, y: 56, fill: '#35543f', 'font-size': 13, 'font-weight': '800'}, '남은 등불 천의 넓이'));
    svg.append(svgUnitLabelEl({x: rx + 14, y: 86, fill: '#2c523d', 'font-size': 12, 'font-weight': '700'}, '큰 원 (반지름 5 cm): 78.5 cm²', 16.5));
    svg.append(svgUnitLabelEl({x: rx + 14, y: 114, fill: windowCut ? '#8c3b2b' : '#8b8672', 'font-size': 12, 'font-weight': '700'},
      windowCut ? '뺀 창 (2×2×3.14): 12.56 cm²' : '가운데 창(반지름 2 cm) 비우기', 16.5));
    svg.append(svgEl('line', {x1: rx + 14, y1: 128, x2: rx + 206, y2: 128, stroke: '#cfc09c', 'stroke-width': 1.5}));
    svg.append(svgEl('text', {x: rx + 14, y: 152, fill: '#2c6b43', 'font-size': 12, 'font-weight': '800'},
      windowCut ? '빛이 나올 창을 만들었어요!' : '창 틀을 원 가운데에 맞춰요'));
    if (windowCut) {
      svg.append(svgEl('text', {x: rx + 14, y: 173, fill: '#7c5014', 'font-size': 12, 'font-weight': '800'}, '남은 천 = 큰 원 − 작은 원'));
    }
  } else {
    // 표찰 2개 슬롯 (테두리 한 바퀴 길이 vs 남은 천 넓이)
    const rx = 248;
    const sw = 212;
    const sh = 64;
    const isRimPicked = pickedSlot === 'tag-rim';
    const isAreaPicked = pickedSlot === 'tag-area';

    // 지시선 1: 바깥 가장자리 테두리
    svg.append(svgEl('line', {x1: cx + R * 0.72, y1: cy - R * 0.68, x2: rx, y2: 60, stroke: warnRim ? '#c84b31' : '#3a6b4c', 'stroke-width': 2.2}));
    const slotRim = svgEl('g', {
      'data-drop-slot': 'tag-rim',
      'data-slot-token': rimTag ? `sealtag:${rimTag}` : undefined,
      'data-token-label': rimTag || undefined,
      class: isRimPicked ? 'picked-slot' : undefined,
      style: rimTag ? 'cursor: grab' : 'cursor: pointer'
    });
    slotRim.append(
      svgEl('rect', {
        x: rx, y: 28, width: sw, height: sh, rx: 12,
        fill: warnRim ? '#fbeae2' : rimTag ? '#eaf3e0' : '#fff8e6',
        stroke: warnRim ? '#c84b31' : isRimPicked ? '#2e7d4b' : '#4a7a59',
        'stroke-width': isRimPicked ? 3.2 : 2.5, 'stroke-dasharray': rimTag ? '' : '6 4'
      }),
      svgEl('text', {x: rx + 13, y: 49, fill: warnRim ? '#7d2b14' : '#355942', 'font-size': 13, 'font-weight': '800'}, '가장자리 한 바퀴 길이'),
      svgUnitLabelEl({
        x: rx + sw / 2, y: 78,
        fill: warnRim ? '#8a2f16' : rimTag ? '#18442a' : '#8a7a58',
        'font-size': rimTag ? 18.5 : 14.5,
        'font-weight': '800',
        'text-anchor': 'middle'
      }, rimTag || '표찰을 놓아요 (길이)', 24)
    );
    svg.append(slotRim);

    // 지시선 2: 색칠된 도넛 천 내부
    svg.append(svgEl('line', {x1: cx + (R + r) * 0.36, y1: cy + (R + r) * 0.36, x2: rx, y2: 160, stroke: warnArea ? '#c84b31' : '#9e6b18', 'stroke-width': 2.2}));
    const slotArea = svgEl('g', {
      'data-drop-slot': 'tag-area',
      'data-slot-token': areaTag ? `sealtag:${areaTag}` : undefined,
      'data-token-label': areaTag || undefined,
      class: isAreaPicked ? 'picked-slot' : undefined,
      style: areaTag ? 'cursor: grab' : 'cursor: pointer'
    });
    slotArea.append(
      svgEl('rect', {
        x: rx, y: 128, width: sw, height: sh, rx: 12,
        fill: warnArea ? '#fbeae2' : areaTag ? '#eaf3e0' : '#fff8e6',
        stroke: warnArea ? '#c84b31' : isAreaPicked ? '#2e7d4b' : '#b3822c',
        'stroke-width': isAreaPicked ? 3.2 : 2.5, 'stroke-dasharray': areaTag ? '' : '6 4'
      }),
      svgEl('text', {x: rx + 13, y: 149, fill: warnArea ? '#7d2b14' : '#6e4c13', 'font-size': 13, 'font-weight': '800'}, '빛 창을 뺀 남은 천의 넓이'),
      svgUnitLabelEl({
        x: rx + sw / 2, y: 178,
        fill: warnArea ? '#8a2f16' : areaTag ? '#18442a' : '#8a7a58',
        'font-size': areaTag ? 18.5 : 14.5,
        'font-weight': '800',
        'text-anchor': 'middle'
      }, areaTag || '표찰을 놓아요 (넓이)', 24)
    );
    svg.append(slotArea);
  }

  return svg;
}

// 엽서 및 선착장 등불 장식용 미니 원형 봉인 SVG 생성
export function buildMiniSealBadgeSvg(kind = 'ring') {
  const svg = svgEl('svg', {viewBox: '0 0 96 96', class: 'mini-seal-svg', 'aria-hidden': 'true'});
  if (kind === 'wheel') {
    svg.append(svgEl('circle', {cx: 48, cy: 48, r: 34, fill: '#f3e5c3', stroke: '#8c6239', 'stroke-width': 6}));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      svg.append(svgEl('line', {
        x1: 48, y1: 48, x2: +(48 + 28 * Math.cos(a)).toFixed(1), y2: +(48 + 28 * Math.sin(a)).toFixed(1),
        stroke: '#a67946', 'stroke-width': 3.5
      }));
    }
    svg.append(svgEl('circle', {cx: 48, cy: 48, r: 37, fill: 'none', stroke: '#df9a39', 'stroke-width': 4.5, 'stroke-dasharray': '6 3'}));
    svg.append(svgEl('circle', {cx: 48, cy: 48, r: 6, fill: '#6d4825'}));
  } else if (kind === 'lit-lantern') {
    // 첫 불빛이 켜진 대표 나무 등불 미니 도해 (윤곽선 보존 + 가운데 2cm 창 불빛 강조)
    svg.append(svgEl('path', {d: 'M 32 14 Q 48 2 64 14', fill: 'none', stroke: '#6d4a26', 'stroke-width': 4, 'stroke-linecap': 'round'}));
    svg.append(svgEl('polygon', {points: '16,24 48,11 80,24', fill: '#6e4927', stroke: '#462c14', 'stroke-width': 2}));
    svg.append(svgEl('rect', {x: 20, y: 24, width: 56, height: 58, rx: 8, fill: '#8a5d34', stroke: '#462c14', 'stroke-width': 2.2}));
    svg.append(svgEl('rect', {x: 16, y: 80, width: 64, height: 8, rx: 3, fill: '#6e4927', stroke: '#462c14', 'stroke-width': 2}));
    const R = 23, r = 9.2, cy = 53;
    const ringD = `M 48 ${cy - R} A ${R} ${R} 0 1 1 48 ${cy + R} A ${R} ${R} 0 1 1 48 ${cy - R} Z M 48 ${cy - r} A ${r} ${r} 0 1 0 48 ${cy + r} A ${r} ${r} 0 1 0 48 ${cy - r} Z`;
    svg.append(svgEl('circle', {cx: 48, cy, r: r + 2, fill: '#fff8cf'}));
    svg.append(svgEl('path', {d: ringD, 'fill-rule': 'evenodd', fill: '#dfae3b', stroke: '#593e18', 'stroke-width': 1.8}));
    svg.append(svgEl('circle', {cx: 48, cy, r: R - 3, fill: 'none', stroke: '#fff7df', 'stroke-width': 1.2, 'stroke-dasharray': '3 3'}));
    svg.append(svgEl('circle', {cx: 48, cy, r, fill: '#ffe47a', stroke: '#b57b1c', 'stroke-width': 1.6}));
    svg.append(svgEl('path', {d: `M 48 ${cy - 5.5} Q 53 ${cy + 1} 48 ${cy + 5.5} Q 43 ${cy + 1} 48 ${cy - 5.5} Z`, fill: '#ff9f1c'}));
  } else {
    const R = 36, r = 14.4;
    const d = `M 48 ${48 - R} A ${R} ${R} 0 1 1 48 ${48 + R} A ${R} ${R} 0 1 1 48 ${48 - R} Z M 48 ${48 - r} A ${r} ${r} 0 1 0 48 ${48 + r} A ${r} ${r} 0 1 0 48 ${48 - r} Z`;
    svg.append(svgEl('circle', {cx: 48, cy: 48, r: r + 2, fill: '#fff3bd'}));
    svg.append(svgEl('path', {d, 'fill-rule': 'evenodd', fill: '#dfae3b', stroke: '#6c5122', 'stroke-width': 2.2}));
    svg.append(svgEl('circle', {cx: 48, cy: 48, r: R - 4, fill: 'none', stroke: '#fff8e2', 'stroke-width': 1.5, 'stroke-dasharray': '4 3'}));
    svg.append(svgEl('circle', {cx: 48, cy: 48, r, fill: 'none', stroke: '#b58429', 'stroke-width': 1.8}));
  }
  return svg;
}

// 6단계: 배달한 소포의 원형 천 테두리가 실제 나무 등불의 둥근 창 틀에 꼭 맞고 첫 불빛이 켜지는 도해
export function buildHarborLanternWindowSvg({attached = false, nudge = false}) {
  const svg = svgEl('svg', {
    viewBox: '0 0 468 198',
    class: 'math-svg harbor-window-svg',
    role: 'img',
    'aria-label': '완성한 원형 천 테두리를 선착장 등불 창에 맞춰 첫 불빛을 켜는 그림'
  });

  // 왼쪽: 배달한 삼베 등불 소포
  const px = 98, py = 104;
  svg.append(svgEl('text', {x: px, y: 24, fill: '#4b3b22', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'}, '배달한 등불 소포'));
  svg.append(svgEl('rect', {
    x: px - 68, y: py - 60, width: 136, height: 120, rx: 15,
    fill: '#d8c29d', stroke: '#8f7248', 'stroke-width': 2.6
  }));
  svg.append(svgEl('line', {x1: px - 68, y1: py, x2: px + 68, y2: py, stroke: '#b29160', 'stroke-width': 5}));
  svg.append(svgEl('line', {x1: px, y1: py - 60, x2: px, y2: py + 60, stroke: '#b29160', 'stroke-width': 5}));

  const R = 44, r = 17.6; // 정확한 5 : 2 비율
  if (!attached) {
    const ringD = `M ${px} ${py - R} A ${R} ${R} 0 1 1 ${px} ${py + R} A ${R} ${R} 0 1 1 ${px} ${py - R} Z M ${px} ${py - r} A ${r} ${r} 0 1 0 ${px} ${py + r} A ${r} ${r} 0 1 0 ${px} ${py - r} Z`;
    const sealGroup = svgEl('g', {class: 'pulse-focus'});
    sealGroup.append(
      svgEl('path', {d: ringD, 'fill-rule': 'evenodd', fill: '#dfae3b', stroke: '#62471b', 'stroke-width': 2.2}),
      svgEl('circle', {cx: px, cy: py, r: R - 4, fill: 'none', stroke: '#fff8e2', 'stroke-width': 1.6, 'stroke-dasharray': '4 3'}),
      svgEl('circle', {cx: px, cy: py, r, fill: '#f6ebd2', stroke: '#9b7124', 'stroke-width': 1.8})
    );
    svg.append(sealGroup);
    svg.append(svgEl('text', {x: px, y: py + 76, fill: '#5b4521', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, '완성한 테두리 (65.94 cm²)'));
  } else {
    svg.append(svgEl('circle', {
      cx: px, cy: py, r: 34, fill: 'rgba(255, 250, 236, 0.72)', stroke: '#8f7b58', 'stroke-width': 1.8, 'stroke-dasharray': '5 4'
    }));
    svg.append(svgEl('rect', {
      x: px - 46, y: py - 11, width: 92, height: 22, rx: 7, fill: '#fff9eb', stroke: '#88a68e', 'stroke-width': 1.4
    }));
    svg.append(svgEl('text', {x: px, y: py + 4, fill: '#2c5e3b', 'font-size': 11.5, 'font-weight': '800', 'text-anchor': 'middle'}, '등불로 이동 ✓'));
  }

  // 가운데 연결 화살표
  svg.append(svgEl('path', {
    d: 'M 180 104 L 222 104',
    fill: 'none', stroke: attached ? '#3b7850' : '#9c7d4c', 'stroke-width': 3.2, 'stroke-dasharray': attached ? '' : '5 4'
  }));
  svg.append(svgEl('polygon', {
    points: '220,97 233,104 220,111',
    fill: attached ? '#3b7850' : '#9c7d4c'
  }));

  // 오른쪽: 선착장 대표 나무 등불 (몸체 윤곽 또렷하게 유지)
  const lx = 318, ly = 108;
  svg.append(svgEl('text', {x: lx, y: 20, fill: '#2c4c3b', 'font-size': 12.5, 'font-weight': '800', 'text-anchor': 'middle'},
    attached ? '선착장 나무 등불 · 첫 불빛 점등!' : '선착장 나무 등불 (둥근 창 틀)'));

  // 손잡이와 지붕·기둥·받침
  svg.append(svgEl('path', {
    d: `M ${lx - 26} 38 Q ${lx} 18 ${lx + 26} 38`,
    fill: 'none', stroke: '#6c4927', 'stroke-width': 5, 'stroke-linecap': 'round'
  }));
  svg.append(svgEl('polygon', {
    points: `${lx - 68},50 ${lx},32 ${lx + 68},50`,
    fill: '#6b4725', stroke: '#422912', 'stroke-width': 2.4, 'stroke-linejoin': 'round'
  }));
  svg.append(svgEl('rect', {
    x: lx - 58, y: 50, width: 116, height: 116, rx: 10,
    fill: attached ? '#916337' : '#855a32', stroke: '#422912', 'stroke-width': 2.6
  }));
  // 등불 좌우 나무 기둥
  svg.append(svgEl('rect', {x: lx - 58, y: 50, width: 10, height: 116, fill: '#6b4725'}));
  svg.append(svgEl('rect', {x: lx + 48, y: 50, width: 10, height: 116, fill: '#6b4725'}));
  svg.append(svgEl('rect', {
    x: lx - 64, y: 164, width: 128, height: 12, rx: 4,
    fill: '#654221', stroke: '#422912', 'stroke-width': 2.2
  }));

  // 등불 정면의 원형 창 홈 (data-drop-slot="lantern-mount")
  const mountSlot = svgEl('g', {
    'data-drop-slot': 'lantern-mount',
    style: attached ? 'cursor: default' : 'cursor: pointer'
  });

  if (!attached) {
    // 장착 전: 바깥 반지름 5 cm 테두리 홈 + 가운데 반지름 2 cm 심지 창
    mountSlot.append(
      svgEl('circle', {
        cx: lx, cy: ly, r: R,
        fill: nudge ? '#ffeec2' : '#f4ead2',
        stroke: nudge ? '#d46b27' : '#b8862d',
        'stroke-width': nudge ? 3.6 : 2.6,
        'stroke-dasharray': '6 4'
      }),
      svgEl('circle', {
        cx: lx, cy: ly, r,
        fill: '#e5d7b7', stroke: '#8c6b3f', 'stroke-width': 2
      }),
      svgEl('path', {
        d: `M ${lx} ${ly + 7} L ${lx} ${ly + 1} M ${lx - 4} ${ly + 7} L ${lx + 4} ${ly + 7}`,
        stroke: '#6b5335', 'stroke-width': 2.2, 'stroke-linecap': 'round'
      }),
      svgEl('rect', {
        x: lx - 72, y: ly + R + 12, width: 144, height: 21, rx: 7,
        fill: '#4d3218', stroke: '#d8ab58', 'stroke-width': 1.3
      }),
      svgEl('text', {
        x: lx, y: ly + R + 26,
        fill: '#fff8e6', 'font-size': 10.5, 'font-weight': '800', 'text-anchor': 'middle'
      }, '창 틀을 눌러 테두리 맞추기')
    );
  } else {
    // 장착 순간: 완성한 원형 천 테두리가 창 홈에 꼭 맞고, 바로 그 2 cm 빛 창에서 첫 불빛 점등!
    const ringD = `M ${lx} ${ly - R} A ${R} ${R} 0 1 1 ${lx} ${ly + R} A ${R} ${R} 0 1 1 ${lx} ${ly - R} Z M ${lx} ${ly - r} A ${r} ${r} 0 1 0 ${lx} ${ly + r} A ${r} ${r} 0 1 0 ${lx} ${ly - r} Z`;
    // 창 안쪽에만 번지는 은은한 광원 (등불 나무 몸체 윤곽은 가리지 않음!)
    mountSlot.append(
      svgEl('circle', {cx: lx, cy: ly, r: r + 5, fill: '#fff7c2'}),
      svgEl('path', {d: ringD, 'fill-rule': 'evenodd', fill: '#dfae3b', stroke: '#4e3714', 'stroke-width': 2.4}),
      svgEl('circle', {cx: lx, cy: ly, r: R - 4.5, fill: 'none', stroke: '#fff8e2', 'stroke-width': 1.7, 'stroke-dasharray': '4 3'}),
      svgEl('circle', {cx: lx, cy: ly, r, fill: '#fff5b8', stroke: '#c5841e', 'stroke-width': 2.2})
    );
    // 빛 창 중앙의 첫 불빛 불꽃과 빛살
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      mountSlot.append(svgEl('line', {
        x1: +(lx + 9 * Math.cos(a)).toFixed(1),
        y1: +(ly + 9 * Math.sin(a)).toFixed(1),
        x2: +(lx + 15 * Math.cos(a)).toFixed(1),
        y2: +(ly + 15 * Math.sin(a)).toFixed(1),
        stroke: '#f09d18', 'stroke-width': 1.6, 'stroke-linecap': 'round'
      }));
    }
    mountSlot.append(
      svgEl('path', {
        d: `M ${lx} ${ly - 9} Q ${lx + 7.5} ${ly + 1} ${lx} ${ly + 8} Q ${lx - 7.5} ${ly + 1} ${lx} ${ly - 9} Z`,
        fill: '#ff9914'
      }),
      svgEl('circle', {cx: lx, cy: ly + 1.5, r: 3.6, fill: '#fffbe6'})
    );

    // 오른쪽 명확한 가독성 지시 라벨 2개 (테두리 맞춤 + 빛 창 첫 불빛)
    svg.append(svgEl('line', {x1: lx + R * 0.76, y1: ly - R * 0.62, x2: 392, y2: 68, stroke: '#5d4318', 'stroke-width': 1.8}));
    svg.append(svgEl('rect', {x: 388, y: 52, width: 74, height: 26, rx: 7, fill: '#eef5e3', stroke: '#467a56', 'stroke-width': 1.6}));
    svg.append(svgEl('text', {x: 425, y: 69, fill: '#214e33', 'font-size': 10.5, 'font-weight': '800', 'text-anchor': 'middle'}, '창 틀에 꼭 맞음'));

    svg.append(svgEl('line', {x1: lx + r * 0.85, y1: ly + 4, x2: 392, y2: 124, stroke: '#c57d14', 'stroke-width': 2}));
    svg.append(svgEl('rect', {x: 388, y: 110, width: 74, height: 28, rx: 7, fill: '#fff4c7', stroke: '#c5841e', 'stroke-width': 1.8}));
    svg.append(svgEl('text', {x: 425, y: 128, fill: '#7c4808', 'font-size': 11, 'font-weight': '800', 'text-anchor': 'middle'}, '첫 불빛 점등!'));
  }

  svg.append(mountSlot);
  return svg;
}
