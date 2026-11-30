// Solid footprints are also used to place the furniture in archive.mjs.
export const table={x:4.55,z:4.35,w:3.14,d:1.32};
export const clerk={x:4.9,z:3.30,w:.48,d:.36};
export const cabinet={x:2.4,z:.34,w:1.5,d:.68};
export const shelves=[
  {x:.83,z:.34,w:1.62,d:.68}, {x:4.23,z:.34,w:2.05,d:.68},
  {x:7.8,z:.34,w:2.38,d:.68},
  ...[1.89,4.02,6.15].map(z=>({x:.32,z,w:.64,d:2.08,side:true})),
];
const quayDesk={x:8.75,z:4,w:.49,d:1.31};
const solids=[quayDesk,table,clerk,cabinet,...shelves];
export function archiveWalkable(x,z){
  const r=.19;
  if(x<r||x>9-r||z<r||z>8-r)return false;
  return solids.every(b=>Math.hypot(Math.max(Math.abs(x-b.x)-b.w/2,0),Math.max(Math.abs(z-b.z)-b.d/2,0))>=r);
}
export function archivePlan(sc){
  const anchors={
    price:[[4.00,.93,4.44],'record'],volume:[[8.75,1.08,4],'record'],
    comparison:[[4.69,.93,4.62],'record'],lamp:[[5.65,1.17,4.42],'optics'],
    keeper:[[clerk.x,1.38,clerk.z],'person'],western_stacks:[[cabinet.x,1.42,.72],'gate']
  };
  const stations={};
  for(const {id,label} of sc.objects){
    const [point,type]=anchors[id];
    const x=point[0];
    const approaches=id==='volume'?[[7.64,4],[8.22,3.05],[8.22,4.95]]:id==='western_stacks'?[[x,1.96]]:id==='keeper'?[[x,2.49],[x-.82,3.22],[x+.82,3.22]]:
      [[x,5.54],[x,3.23],[2.52,4.34],[6.56,4.34]].filter(p=>archiveWalkable(...p)&&Math.hypot(x-p[0],point[2]-p[1])<1.55);
    stations[id]={point,type,label:id==='volume'?'Quay receipt book':label,mark:label,approaches,approach:approaches[0]};
  }
  return {start:[4.65,7.35],yaw:-1.73,stations,walkable:archiveWalkable,height:()=>0,footstep:()=>'stone-step',physicalTargets:true};
}
