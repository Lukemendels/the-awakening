import * as T from '../vendor/three.module.js';
import {views} from './keeper-views.mjs';

// The subject faces the desk (+Z). Keep her feet planted and choose the
// photographed bearing from the player's position, independent of camera yaw.
export function archiveKeeper(load){
  const person=new T.Group(),height=1.67;
  for(const [name,{aspect,outline}] of Object.entries(views)){
    const positions=[],uv=[],indices=[];
    for(const [i,[left,right,v]] of outline.entries()){
      for(const u of [left,right]){
        positions.push((u-.5)*aspect*height,(1-v)*height,0);uv.push(u,1-v);
      }
      if(i){const a=i*2;indices.push(a-2,a,a-1,a-1,a,a+1);}
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map:load('season/'+name),alphaTest:.45,side:T.DoubleSide}));
    mesh.visible=person.children.length===0;person.add(mesh);
  }
  let sector=0;
  person.userData.station='keeper';
  person.userData.orient=(x,z)=>{
    const angle=Math.atan2(x-person.position.x,z-person.position.z),step=Math.PI/4;
    const delta=angle-sector*step;
    if(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))>step*.56)sector=Math.round(angle/step);
    person.rotation.y=angle;
    for(const [i,mesh] of person.children.entries())mesh.visible=i===Math.abs(sector);
    person.scale.x=sector<0?-1:1;
  };
  return person;
}
