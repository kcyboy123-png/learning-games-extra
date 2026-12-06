// Transcribed from the Neon reply. The browser's download did not yield a local file.
export function makePostcardTexture(THREE, colors = []) {
  const width = 512;
  const height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#d5c49f';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, width - 10, height - 10);

  const cx = width / 2;
  const cy = height / 2;
  const radius = 136;
  const vertices = Array.from({length: 6}, (_, i) => {
    const angle = -Math.PI / 2 + i * Math.PI / 3;
    return {x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle)};
  });
  for (let i = 0; i < 6; i += 1) {
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % 6];
    const fill = typeof colors[i] === 'string' && colors[i].trim() ? colors[i].trim() : '#fcfaf2';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#35523d';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  vertices.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.strokeStyle = '#35523d';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
