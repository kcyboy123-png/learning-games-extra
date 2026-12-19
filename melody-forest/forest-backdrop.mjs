import * as THREE from './lib/three.module.min.js';

// Layer 0 stays intact for walking, camera moves and the high-detail setting.
// Only the fixed camera can reuse the exact colour and depth of the last forest.
export function createBackdrop(renderer,scene,camera){
  let target,failed=false,previous=null;
  const still=new THREE.Matrix4(), projection=new THREE.Matrix4();
  const material=new THREE.ShaderMaterial({
    toneMapped:false,depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth,
    uniforms:{paint:{value:null},depthMap:{value:null}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 vUv;uniform sampler2D paint,depthMap;void main(){gl_FragColor=texture2D(paint,vUv);gl_FragDepth=texture2D(depthMap,vUv).r;}'
  });
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  panel.layers.set(2);panel.frustumCulled=false;panel.renderOrder=-10000;
  panel.visible=false;scene.add(panel);
  function invalidate(){
    previous=null;panel.visible=false;camera.layers.set(0);
  }
  function release(){
    invalidate();target?.dispose();target=null;
    material.uniforms.paint.value=material.uniforms.depthMap.value=null;
  }
  function classify(scenery){
    // Lighting must be available on both passes. Never change the live layer.
    scene.traverse(o=>{
      if(o===panel)return;
      o.layers.disable(1);o.layers.enable(2);
      if(o.isLight)o.layers.enable(1);
      if(o.userData.staticPiano){o.layers.disable(2);o.layers.enable(1);}
    });
    scenery.traverse(o=>{
      if(o.isLight||o.isPoints||o.isLine||o.userData.liveBackdrop)return;
      o.layers.disable(2);o.layers.enable(1);
    });
  }
  function prepare(scenery,enabled){
    if(failed||!enabled||renderer.shadowMap.needsUpdate||!renderer.capabilities.isWebGL2){invalidate();return;}
    const {width,height}=renderer.domElement;
    if(width*height>1850000||!width||!height){release();return;}
    if(target&&(target.width!==width||target.height!==height))release();
    camera.updateMatrixWorld();
    if(previous===scenery&&still.equals(camera.matrixWorld)&&projection.equals(camera.projectionMatrix)){
      camera.layers.set(2);panel.visible=true;return;
    }
    invalidate();
    if(!target){
      // The bundled Three.js renderer uses the display target flag for the canvas
      // tone curve. Store the resulting display bytes in ordinary RGBA8;
      // the copy shader must not tone-map or gamma-correct them again.
      target=new THREE.WebGLRenderTarget(width,height,{
        depthTexture:new THREE.DepthTexture(width,height,THREE.UnsignedIntType),
        minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
        colorSpace:renderer.outputColorSpace,internalFormat:'RGBA8'
      });
      target.isXRRenderTarget=true;
    }
    classify(scenery);
    camera.layers.set(1);
    try{
      renderer.setRenderTarget(target);
      const gl=renderer.getContext();
      if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete forest buffer');
      renderer.render(scene,camera);
    }catch(error){
      failed=true;console.warn('Forest using live view',error);
    }finally{
      renderer.setRenderTarget(null);
      camera.layers.set(0);
    }
    if(failed){release();return;}
    material.uniforms.paint.value=target.texture;material.uniforms.depthMap.value=target.depthTexture;
    previous=scenery;still.copy(camera.matrixWorld);projection.copy(camera.projectionMatrix);
    camera.layers.set(2);panel.visible=true;
  }
  return {prepare,invalidate,release,dispose(){release();panel.removeFromParent();panel.geometry.dispose();material.dispose();}};
}
