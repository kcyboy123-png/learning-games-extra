export const WORKBENCH_STORAGE_KEY = 'dotori:spring-ribbon:kkomi:v1';

export const BOUQUETS = {
  tulip: {
    id: 'tulip',
    name: '봄 튤립 꽃다발',
    ribbonName: '코랄 핑크 리본',
    ribbonColor: '#E87266',
    ribbonSoft: '#F9C4BE',
    ribbonDark: '#B84C42'
  },
  freesia: {
    id: 'freesia',
    name: '노란 프리지아 꽃다발',
    ribbonName: '햇살 옐로 리본',
    ribbonColor: '#F2B84B',
    ribbonSoft: '#FCE4AC',
    ribbonDark: '#B88322'
  },
  sakura: {
    id: 'sakura',
    name: '분홍 벚꽃 꽃다발',
    ribbonName: '연두·분홍 봄 리본',
    ribbonColor: '#7DB875',
    ribbonSoft: '#CBE8C7',
    ribbonDark: '#4F8A4B'
  }
};

export function svgBouquet(bouquetId, ribbonState = 'none', scope = bouquetId) {
  // ribbonState: 'none' | 'wrapped' | 'tied'
  const b = Object.hasOwn(BOUQUETS, bouquetId) ? BOUQUETS[bouquetId] : BOUQUETS.tulip;
  let flowers = '';
  if (b.id === 'tulip') {
    flowers = `
      <path d="M87 131 Q76 97 59 71 M90 130L90 44 M92 132Q106 93 124 65" stroke="#638553" stroke-width="3.5" fill="none"/>
      ${[[55,58,-22,.9],[89,32,4,1.1],[125,58,23,.88],[78,76,-11,.75],[109,80,13,.7]].map(([x,y,angle,size]) => `
        <g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
          <path d="M-14 5 Q-18 -8 -14 -16 Q-3 -16 0 -9 Q7 -22 16 -16 Q19 7 8 15 Q-3 23 -12 13Z" fill="url(#petal-${b.id})"/>
          <path d="M-14 -16 Q0 -9 4 15 M16 -16 Q8 -6 4 15" fill="none" stroke="#fff0dc" stroke-opacity=".5" stroke-width="1.4"/>
          <path d="M-13 -8 Q-10 5 -4 11" fill="none" stroke="#fff5db" stroke-opacity=".63" stroke-linecap="round" stroke-width="2"/>
        </g>`).join('')}`;
  } else if (b.id === 'freesia') {
    flowers = `
      <path d="M90 129 Q70 69 47 54 M91 130Q95 69 108 31 M89 130Q105 96 139 62" stroke="#638553" stroke-width="3.5" fill="none"/>
      ${[[51,52,-24,.85],[71,67,-38,1],[114,28,7,.9],[102,52,15,1],[121,74,20,1],[139,60,29,.8],[93,81,-15,.78]].map(([x,y,angle,size]) => `
        <g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
          <path d="M0 11Q-19 6 -15 -5 Q-11 -14 -4 -7 Q-1 -19 7 -9 Q18 -14 15 -2 Q16 6 0 11Z" fill="url(#petal-${b.id})"/>
          <path d="M-7 -3Q-1 -7 7 -3 Q3 2 0 6 Q-5 4 -7 -3Z" fill="#fff3bc"/>
        </g>`).join('')}`;
  } else {
    flowers = `
      <path d="M87 130 Q73 79 50 55 M90 125Q88 68 93 35 M91 129Q104 91 132 51" stroke="#80624d" stroke-width="3.2" fill="none"/>
      ${[[47,57,.93],[67,75,1.1],[94,34,1.05],[88,61,1.1],[130,52,.95],[117,79,1],[96,89,.7]].map(([x,y,size]) => `
        <g transform="translate(${x} ${y}) scale(${size})">
          ${[0,72,144,216,288].map(angle => `<path transform="rotate(${angle})" d="M0 2Q-11 -2 -8 -12 Q-4 -17 0 -13 Q4 -17 8 -12 Q11 -2 0 2Z" fill="url(#petal-${b.id})"/>`).join('')}
          <circle r="4" fill="#f4c067"/><path d="M-3 1H3 M0 -3V3" stroke="#b96d66" stroke-width="1"/>
        </g>`).join('')}`;
  }

  const wrapPaper = `
    <path d="M41 101 L64 84 Q87 106 90 112 Q113 87 138 91 L104 182 L90 194 L73 180 Z" fill="url(#paper-${b.id})" stroke="#a17b55" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M42 101 Q69 104 89 118 L105 182 L90 193 L76 179 Z" fill="#d7ad79" opacity=".45"/>
    <path d="M137 92 Q116 101 88 119 L77 176" fill="none" stroke="#fff4db" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M65 133 Q92 145 122 124 M71 146 Q93 154 115 143" fill="none" stroke="#ae8b61" stroke-dasharray="1.5 4" opacity=".55"/>
  `;

  let ribbonSvg = '';
  if (ribbonState === 'wrapped' || ribbonState === 'tied') {
    ribbonSvg += `<path d="M60 132Q90 136 121 131L116 147Q90 151 65 147Z" fill="url(#silk-${b.id})" stroke="${b.ribbonDark}" stroke-width="1.2"/>`;
  }
  if (ribbonState === 'tied') {
    ribbonSvg += `
      <g class="bouquet-knot" stroke="${b.ribbonDark}" stroke-width="1.5" stroke-linejoin="round">
        <path d="M89 141 C67 109 51 119 56 137 C58 149 69 151 89 141 Z" fill="url(#silk-${b.id})"/>
        <path d="M92 141 C110 113 128 118 124 137 C121 148 112 151 92 141 Z" fill="url(#silk-${b.id})"/>
        <path d="M84 146 L72 178 L82 174 L89 148 Z" fill="${b.ribbonSoft}"/>
        <path d="M96 146 L108 178 L98 174 L91 148 Z" fill="${b.ribbonSoft}"/>
        <path d="M61 129 Q69 129 83 139 M117 129 Q106 129 97 138" fill="none" stroke="#fff4df" opacity=".8"/>
        <circle cx="90" cy="140" r="7" fill="url(#silk-${b.id})"/>
      </g>`;
  }

  const petals = { tulip: ['#fff1de','#f58271','#ac4c59'], freesia: ['#fff5b7','#f5c154','#c17736'], sakura: ['#fff8ed','#efb5c5','#c36f92'] }[b.id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 10 140 194" width="280" height="388" aria-hidden="true">
    <defs>
      <linearGradient id="petal-${b.id}" x2=".6" y2="1"><stop stop-color="${petals[0]}"/><stop offset=".58" stop-color="${petals[1]}"/><stop offset="1" stop-color="${petals[2]}"/></linearGradient>
      <linearGradient id="leaf-${b.id}" x2=".4" y2="1"><stop stop-color="#a7bd73"/><stop offset="1" stop-color="#4d7452"/></linearGradient>
      <linearGradient id="paper-${b.id}" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#fff3d9"/><stop offset=".55" stop-color="#f0d9ac"/><stop offset="1" stop-color="#bd8b5e"/></linearGradient>
      <linearGradient id="silk-${b.id}" x2=".4" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${b.ribbonDark}"/><stop offset=".45" stop-color="${b.ribbonSoft}"/><stop offset=".7" stop-color="${b.ribbonColor}"/><stop offset="1" stop-color="${b.ribbonDark}"/></linearGradient>
    </defs>
    <ellipse cx="90" cy="195" rx="44" ry="6" fill="#817351" opacity=".16"/>
    <path d="M83 115Q45 94 29 73Q61 70 83 115 M91 124Q123 78 151 72Q138 105 91 124 M86 117Q65 85 67 49Q86 71 86 117 M93 119Q108 82 117 43Q128 75 93 119" fill="url(#leaf-${b.id})"/>
    <path d="M39 79Q62 92 81 114 M143 80Q122 104 98 116" fill="none" stroke="#dce29f" stroke-opacity=".7" stroke-width="1.4"/>
    ${flowers}
    ${wrapPaper}
    ${ribbonSvg}
  </svg>`.replaceAll('-' + b.id, '-' + scope);
}
