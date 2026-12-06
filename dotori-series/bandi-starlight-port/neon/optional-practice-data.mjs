export const teaPractice = [
  {totalCl:125,cupCl:25,kind:'cups'},
  {totalCl:200,cupCl:40,kind:'cups'},
  {totalCl:134,cupCl:25,kind:'round'}
];

export function servingResult({totalCl,cupCl}) {
  return {cups:Math.floor(totalCl/cupCl),remainderCl:totalCl%cupCl};
}

export function quotientTenths({totalCl,cupCl}) {
  return Math.floor((2*totalCl*10+cupCl)/(2*cupCl));
}

export const knotPractice = [
  {unitsPerMetre:5,totalUnits:10,pieceUnits:2},
  {unitsPerMetre:4,totalUnits:6,pieceUnits:1}
];

export function checkCuts({totalUnits,pieceUnits}, cuts) {
  if (!Array.isArray(cuts) || cuts.some(cut=>!Number.isInteger(cut)||cut<=0||cut>=totalUnits) ||
      new Set(cuts).size!==cuts.length) return {correct:false,pieces:[]};
  const boundaries=[0,...[...cuts].sort((a,b)=>a-b),totalUnits];
  const pieces=boundaries.slice(1).map((end,index)=>end-boundaries[index]);
  return {correct:pieces.every(length=>length===pieceUnits),pieces};
}
