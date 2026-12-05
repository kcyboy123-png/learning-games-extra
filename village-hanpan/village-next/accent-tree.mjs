import * as T from '../lib/three.module.min.js';

const canopy=new T.SphereGeometry(1,12,8);
const leaflet=new T.SphereGeometry(1,6,4);
const fruitShape=new T.SphereGeometry(1,8,5);
const branchShape=new T.CylinderGeometry(.55,1,1,6);
const wood=new T.Color('#8d6244'),up=new T.Vector3(0,1,0);
const petalShape=new T.BufferGeometry();
petalShape.setAttribute('position',new T.Float32BufferAttribute([
 0,0,0,-.53,.02,.51,-.38,.10,.92,.32,.11,1,.57,.02,.49,0,.23,.54,
],3));
petalShape.setIndex([0,1,5,1,2,5,2,3,5,3,4,5,4,0,5]);
petalShape.computeVertexNormals();
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
const meshes=new Map();
const goldAngle=2.39996323;
const leafRipple=(x,y,z)=>Math.sin(x*9+y*4)*Math.sin(z*10-y*6);
const crownRadius=(x,z,ripple)=>1+.095*ripple+.055*Math.sin(x*17+z*15);

function buildTree(kind){
 const fruit=kind==='fruit',positions=[],normals=[],colors=[],indices=[];
 const matrix=new T.Matrix4(),normalMatrix=new T.Matrix3(),p=new T.Vector3(),n=new T.Vector3(),color=new T.Color();
 const origin=new T.Vector3(),scale=new T.Vector3(),rotation=new T.Quaternion();
 const crowns=[],direction=new T.Vector3();
 const greens=(fruit?['#829553','#8fa25c','#a4b36c']:['#7c985e','#88a263','#9daf70']).map(c=>new T.Color(c));
 function append(geometry,xyz,dimensions,tint,quaternion=rotation.identity(),leaf=false){
  origin.fromArray(xyz);scale.fromArray(dimensions);matrix.compose(origin,quaternion,scale);
  normalMatrix.getNormalMatrix(matrix);
  const pos=geometry.attributes.position,norm=geometry.attributes.normal,offset=positions.length/3;
  for(let k=0;k<pos.count;k++){
   p.fromBufferAttribute(pos,k);n.fromBufferAttribute(norm,k);
   const ripple=leafRipple(p.x,p.y,p.z);
   if(leaf)p.multiplyScalar(crownRadius(p.x,p.z,ripple));
   const face=p.y*.62+.32+.19*ripple;
   color.copy(tint).multiplyScalar(leaf?T.MathUtils.clamp(.86+face*.17,.78,1.10):.97+face*.07);
   p.applyMatrix4(matrix);n.applyMatrix3(normalMatrix).normalize();
   positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(color.r,color.g,color.b);
  }
  for(let k=0;k<geometry.index.count;k++)indices.push(offset+geometry.index.getX(k));
 }
 function branch(start,end,r){
  const d=new T.Vector3().fromArray(end).sub(new T.Vector3().fromArray(start)),len=d.length();
  const center=start.map((v,i)=>(v+end[i])*.5);
  append(branchShape,center,[r,len,r],wood,rotation.setFromUnitVectors(up,d.normalize()));
 }
 branch([0,.02,0],[.04,.65,-.025],.104);
 branch([.04,.58,-.025],[fruit?.11:-.09,1.22,.02],.079);
 for(const a of [.25,2.48,4.77])branch([0,.10,0],[Math.cos(a)*.21,.025,Math.sin(a)*.18],.064);
 for(let i=0;i<7;i++){
  const a=(i+.32)*goldAngle,apex=i===6;
  const r=apex?.07:.29+.08*(i%3)/2;
  const x=Math.cos(a)*r,z=Math.sin(a)*r;
  const y=apex?1.50:(fruit?1.12:1.17)+(i%3)*.10;
  branch([.035,.63+(i%2)*.11,0],[x,y-.025,z],.042);
  const l=apex?.26:.235+.03*(i%3);
  const width=l, height=l*(fruit?.79:.86), depth=l*.92;
  const axis=[width,height,depth];
  crowns.push({center:[x,y,z],axis,angle:a});
  append(canopy,[x,y,z],axis,greens[i%3],rotation.identity(),true);
  for(let k=0;k<6;k++){
   const b=a+(k-2)*.59, lift=.42+(k%3)*.13;
   const nx=Math.cos(b)*Math.sqrt(1-lift*lift),nz=Math.sin(b)*Math.sqrt(1-lift*lift);
   const origin=[x+width*nx*.96,y+height*lift*.96,z+depth*nz*.96];
   direction.set(nx*.58,.83,nz*.58).normalize();
   const tilt=rotation.setFromUnitVectors(up,direction).multiply(new T.Quaternion().setFromAxisAngle(up,-b+.36));
   append(petalShape,origin,[.061,.028,.10],greens[(i+k+1)%3],tilt);
  }
  const edge=r+.15;
  const offset=a+(i%2?.39:-.18);
  const highlight=greens[(i+1)%3];
  append(leaflet,[Math.cos(offset)*edge,y-.02,Math.sin(offset)*edge],[.144,.115,.14],
   highlight,rotation.setFromAxisAngle(up,offset),true);
 }
 const orange=['#d09555','#e9ad6f','#e8ab62'].map(c=>new T.Color(c));
 const petals=['#fff1cf','#f1e7c9','#fff8e2'].map(c=>new T.Color(c));
 const center=new T.Color('#d9b66f');
 if(fruit){
  for(let i=0;i<6;i++){
   const {center:[cx,cy,cz],axis:[sx,sy,sz],angle:a}=crowns[i];
   const sprig=[cx+Math.cos(a)*sx*.54,cy-sy*.60,cz+Math.sin(a)*sz*.54];
   const count=i===1||i===4?2:1;
   for(let j=0;j<count;j++){
    const offset=(j-(count-1)/2)*.15,b=a+Math.PI/2;
    const x=sprig[0]+Math.cos(a)*.05+Math.cos(b)*offset;
    const z=sprig[2]+Math.sin(a)*.05+Math.sin(b)*offset;
    const size=.067+(i%3)*.012+j*.008,y=sprig[1]-.105-size-(i%2)*.045-j*.035;
    branch([x,y+size*.79,z],sprig,.010);
    append(fruitShape,[x,y,z],[size,size*.94,size],orange[(i+j)%3]);
   }
  }
 }else{
  for(let i=0;i<14;i++){
   const crown=crowns[i%7], [cx,cy,cz]=crown.center,[sx,sy,sz]=crown.axis;
   const b=crown.angle+(i<7?.20:-.71),lift=(i<7?.43:.74)+(i%3)*.06;
   const nx=Math.cos(b)*Math.sqrt(1-lift*lift),nz=Math.sin(b)*Math.sqrt(1-lift*lift);
   const radius=crownRadius(nx,nz,leafRipple(nx,lift,nz))*.975;
   const px=cx+sx*nx*radius,pz=cz+sz*nz*radius,y=cy+sy*lift*radius;
   const outward=direction.set(nx*.83,lift+.29,nz*.83).normalize();
   const lean=new T.Quaternion().setFromUnitVectors(up,outward);
   const size=.87+i%4*.08;
   for(let j=0;j<5;j++){
    const direction=rotation.setFromAxisAngle(up,j*Math.PI*.4+i*.36).premultiply(lean);
    append(petalShape,[px,y,pz],[.056*size,.044,.079*size],petals[(j+i)%3],direction);
   }
   append(leaflet,[px+outward.x*.012,y+outward.y*.012,pz+outward.z*.012],[.017,.014,.017],center);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);
 geometry.computeBoundingSphere();
 return geometry;
}

export function addShapedAccentTree(group,kind){
 if(!meshes.has(kind))meshes.set(kind,buildTree(kind));
 const tree=new T.Mesh(meshes.get(kind),material);
 tree.castShadow=true;
 tree.receiveShadow=true;
 group.add(tree);
}
