import * as T from '../vendor/three.module.js';
import {sections} from './keeper-shape.mjs';

// One fixed surface for both rendering and picking. Each ring runs from the
// back seam around the costume and returns to the same point at U=1.
export function archiveKeeper(load){
  const positions=[],uv=[],indices=[],scale=1.67/10000;
  for(const {top,bottom,rings} of sections){
    const offset=positions.length/3,columns=(rings[0].length-1)/2;
    for(const [i,ring] of rings.entries()){
      const t=(ring[0]-rings[0][0])/(rings.at(-1)[0]-rings[0][0]);
      const v=1-top-(bottom-top)*t;
      for(let j=0;j<columns;j++){
        positions.push(ring[1+2*j]*scale,(10000-ring[0])*scale,ring[2+2*j]*scale);
        uv.push(j/(columns-1),v);
        if(i&&j){
          const d=offset+i*columns+j,a=d-columns-1;
          indices.push(a,d-1,a+1,a+1,d-1,d);
        }
      }
    }
    for(let j=1;j<columns-2;j++){
      const end=offset+(rings.length-1)*columns;
      indices.push(offset,offset+j,offset+j+1,end,end+j+1,end+j);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
  const keeper=new T.Mesh(geometry,new T.MeshBasicMaterial({map:load('season/keeper-costume')}));
  keeper.userData.station='keeper';
  return keeper;
}
