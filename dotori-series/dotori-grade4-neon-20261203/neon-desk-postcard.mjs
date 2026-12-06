// Transcribed from the Neon reply for a local scene check.
export function mountPostcardOnDesk(THREE, worldScene, dockB, texture = null) {
  const x = Number(Array.isArray(dockB) ? dockB[0] : dockB?.x) || 0;
  const y = Number(Array.isArray(dockB) ? dockB[1] : dockB?.y) || 0;
  const z = Number(Array.isArray(dockB) ? dockB[2] : dockB?.z) || 0;
  const group = new THREE.Group();
  group.name = 'yeoul-desk-postcard-prop';
  group.position.set(x + 0.68, y + 0.69, z - 0.95);

  const stand = new THREE.MeshStandardMaterial({color: 0x8b6239, roughness: 0.85, metalness: 0.04});
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.16), stand);
  base.position.y = 0.02;
  base.castShadow = base.receiveShadow = true;
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.03), stand);
  lip.position.set(0, 0.065, -0.055);
  lip.castShadow = true;
  group.add(base, lip);

  let card;
  if (texture) {
    card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.285),
      new THREE.MeshStandardMaterial({map: texture, roughness: 0.72, metalness: 0.02, side: THREE.FrontSide}),
    );
    card.name = 'yeoul-postcard-front';
    card.position.set(0, 0.18, -0.01);
    card.rotation.x = -0.18;
    card.castShadow = true;
    group.add(card);
  }
  worldScene.add(group);

  return {
    group,
    dispose() {
      worldScene.remove(group);
      base.geometry.dispose();
      lip.geometry.dispose();
      stand.dispose();
      card?.geometry.dispose();
      card?.material.dispose();
    },
  };
}
