import * as T from '../vendor/three.module.js';
import {RoomRenderer} from '../room3d.mjs';
import {Fixtures} from '../shop/interior.mjs';
import {archiveKeeper} from './keeper.mjs';
import {archivePlan,table,clerk,cabinet,shelves} from './archive-plan.mjs';
const art=new URL('../../assets/generated/',import.meta.url);

function lettering(lines,background,ink){
  const c=document.createElement('canvas');c.width=512;c.height=320;
  const g=c.getContext('2d');g.fillStyle=background;g.fillRect(0,0,512,320);
  g.strokeStyle=ink;g.strokeRect(14,14,484,292);g.strokeRect(20,20,472,280);
  g.textAlign='center';g.fillStyle=ink;
  for(const [i,line] of lines.entries()){
    g.font=(lines.length===1?'bold 160px':i===0?'bold 33px':'25px')+' Georgia';g.fillText(line,256,lines.length===1?218:82+i*54,465);
  }
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function archiveLayout(sc){return {...archivePlan(sc),Interior:ArchiveInterior};}
class ArchiveInterior extends RoomRenderer{
  constructor(canvas){
    super(canvas);
    const scene=this.scene,loader=new T.TextureLoader();
    const load=(file,rx=1,ry=1)=>{
      const t=loader.load(new URL(file+'.webp',art).href);t.colorSpace=T.SRGBColorSpace;
      t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());return t;
    };
    const mat=(color,map,extra={})=>new T.MeshStandardMaterial({color,map:map??null,roughness:.79,...extra});
    const wood=mat(0xcbac89,load('shop-walnut')),dark=mat(0x523821,load('shop-walnut'));
    const stone=mat(0xcbc6be,load('shop-limewash',3,1)),trim=mat(0xc5ae85),brass=mat(0xbf914b,null,{metalness:.74,roughness:.27});
    const paper=mat(0xd7ba84),leather=mat(0x43382c);
    scene.environment=load('shop-reflections');scene.environment.mapping=T.EquirectangularReflectionMapping;
    const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
    const mesh=(parent,geo,material,x,y,z)=>{const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;};
    const box=(p,m,x,y,z,w,h,d)=>{const b=mesh(p,unit,m,x,y,z);b.scale.set(w,h,d);return b;};
    const group=(p,x,y,z,id)=>{const g=new T.Group();g.position.set(x,y,z);if(id)g.userData.station=id;p.add(g);return g;};
    const face=(p,m,x,y,z,w,h,up=false)=>{const b=mesh(p,plane,m,x,y,z);b.scale.set(w,h,1);if(up)b.rotation.x=-Math.PI/2;return b;};
    const label=(lines,bg,fg)=>mat(0xffffff,lettering(lines,bg,fg));
    const cyl=(p,m,x,y,z,t,b,h)=>mesh(p,new T.CylinderGeometry(t,b,h,16),m,x,y,z);
    scene.background=new T.Color(0x605342);
    scene.add(new T.HemisphereLight(0xd4e3ef,0x93847c,1.42));
    const day=new T.DirectionalLight(0xffecd1,1.65);day.position.set(7,6,4);scene.add(day);
    box(scene,mat(0xf4e2c2,load('season/archive-paving',4,3.6)),4.5,-.09,4,9,.18,8);
    box(scene,stone,4.5,1.95,-.08,9,3.9,.16);box(scene,stone,4.5,1.95,8.08,9,3.9,.16);
    for(const x of [-.08,9.08])box(scene,stone,x,1.95,4,.16,3.9,8);
    box(scene,dark,4.5,3.91,4,9,.08,8);
    for(const z of [.07,2,4,6,7.93])box(scene,wood,4.5,3.69,z,9,.28,.18);
    for(const x of [.05,3,6,8.95])box(scene,wood,x,3.74,4,.16,.22,8);
    const windowMap=load('season/archive-window');
    const glass=mat(0xffffff,windowMap,{emissive:0xe8c991,emissiveMap:windowMap,emissiveIntensity:.45});
    const window=(x,z,angle,w,h,y=.83)=>{
      const g=group(scene,x,y,z);g.rotation.y=angle;
      face(g,glass,0,h/2,.015,w,h);
      box(g,trim,0,-.04,.05,w+.14,.12,.22);
    };
    window(5.91,.01,0,1.22,2.32);
    for(const z of [1.5,4,6.5])window(8.99,z,-Math.PI/2,1.67,2.48);
    // A stone dado and a band of carved wood give the long walls a scale at eye level.
    for(const side of [0,9]){
      const x=side===0?.035:8.965;
      box(scene,trim,x,.36,4,.07,.68,8);
      box(scene,wood,x,.73,4,.09,.055,8);
      for(const z of [.28,2.76,5.25,7.76]){
        box(scene,trim,x,1.88,z,.15,3.60,.16);
        box(scene,trim,x,3.50,z,.22,.16,.31);
      }
    }
    for(const z of [.04,7.96])box(scene,wood,4.5,.11,z,9,.22,.09);
    for(const x of [.04,8.96])box(scene,wood,x,.11,4,.09,.22,8);
    const spines=mat(0xffffff,load('season/archive-shelves'));
    const bays=[spines,mat(0xffffff,load('season/shelf-books')),mat(0xffffff,load('season/shelf-packets'))];
    for(const [i,s] of shelves.entries()){
      const g=group(scene,s.x,0,s.z);if(s.side)g.rotation.y=Math.PI/2;
      const w=s.side?s.d:s.w,d=s.side?s.w:s.d;
      box(g,dark,0,1.38,0,w,2.76,d-.12);face(g,bays[[2,0,1,1,2,0][i]],0,1.44,d/2-.052,w-.09,2.42);
      for(const y of [.18,.83,1.44,2.05,2.69])box(g,wood,0,y,0,w,.07,d);
      for(const side of [-1,1])box(g,wood,side*(w/2-.035),1.43,0,.07,2.68,d);
      box(g,dark,0,2.78,0,w+.045,.13,d+.04);
    }
    const doorMat=mat(0xffffff,load('season/archive-cabinet'));
    // The locker's door slides into the case, so opening it never blocks the aisle.
    const cab=group(scene,cabinet.x,0,cabinet.z,'western_stacks');
    box(cab,dark,0,1.22,-.14,1.50,2.44,.35);
    face(cab,spines,0,1.35,.048,1.38,2.26);
    for(const sx of [-.72,.72])box(cab,wood,sx,1.3,0,.08,2.60,.68);
    for(const y of [.14,2.56])box(cab,wood,0,y,0,1.5,.14,.68);
    const leafMap=load('season/archive-cabinet');leafMap.repeat.x=.5;
    const leaf=mat(0xffffff,leafMap);
    face(cab,leaf,-.34,1.33,.31,.68,2.28);
    this.shutter=group(cab,.34,0,.33);
    face(this.shutter,leaf,0,1.33,.01,.68,2.28);
    box(this.shutter,brass,-.25,1.15,.048,.07,.20,.065);
    face(this.shutter,label(['47'],'#423625','#efcb76'),-.08,1.53,.022,.27,.14);
    box(this.shutter,brass,-.25,1.13,.024,.083,.32,.028);
    face(this.shutter,mat(0x25180e),-.25,1.032,.039,.022,.043);
    // Entrance door with top light, visible from inside the archive.
    const entry=group(scene,4.62,0,7.98);entry.rotation.y=Math.PI;
    face(entry,doorMat,0,1.2,.016,1.46,2.4);box(entry,brass,.44,1.08,.05,.16,.055,.08);
    window(4.62,7.97,Math.PI,1.44,.64,2.41);
    face(scene,mat(0xc4b49d,load('shop-runner')),table.x,.004,table.z,4.15,2.47,true);
    const shade=document.createElement('canvas');shade.width=shade.height=64;
    const ctx=shade.getContext('2d'),gradient=ctx.createRadialGradient(32,32,3,32,32,32);
    gradient.addColorStop(0,'rgba(28,17,10,.72)');gradient.addColorStop(.62,'rgba(28,17,10,.44)');gradient.addColorStop(1,'rgba(28,17,10,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
    face(scene,contact,table.x,.009,table.z,4.1,2.13,true);
    face(scene,contact,clerk.x,.012,clerk.z,.77,.52,true);
    const desk=group(scene,table.x,0,table.z);
    box(desk,wood,0,.846,0,table.w,.10,table.d);
    box(desk,dark,0,.72,0,table.w-.16,.16,table.d-.14);
    for(const x of [-1.32,1.32])for(const z of [-.48,.48]){
      box(desk,wood,x,.35,z,.14,.70,.14);box(desk,brass,x,.075,z,.16,.055,.16);
    }
    for(const x of [-1.32,1.32])box(desk,wood,x,.24,0,.13,.13,1.09);
    box(desk,dark,0,.24,0,2.69,.09,.09);
    box(desk,mat(0x38423c),0,.899,0,2.58,.005,.95);
    for(const z of [-.44,.44])box(desk,brass,0,.904,z,2.52,.002,.005);
    this.keeper=archiveKeeper(load);this.keeper.position.set(clerk.x,0,clerk.z);scene.add(this.keeper);
    // The delivery receipt book is where boatmen leave it, beneath the quay window.
    const quay=group(scene,8.75,0,4,'volume');quay.rotation.y=-Math.PI/2;
    box(quay,wood,0,1.00,0,1.31,.075,.49);
    for(const x of [-.44,.44])box(quay,dark,x,.82,-.065,.09,.32,.19);
    const written=mat(0xffffff,load('season/assay-leaf')),sealed=mat(0xffffff,load('season/sealed-slip'));
    box(quay,leather,0,1.055,0,.69,.045,.39);
    for(const x of [-.16,.16])face(quay,x<0?sealed:written,x,1.079,.01,.31,.37,true);
    face(quay,label(['QUAY RECEIPTS'],'#3f342b','#f2dcb5'),0,.97,.249,.61,.11);
    const book=group(scene,4,.906,4.44,'price');
    box(book,leather,0,.014,0,.51,.028,.48);box(book,paper,0,.043,0,.48,.044,.46);
    face(book,written,0,.067,0,.47,.45,true);
    this.cover=group(book,-.25,.072,0);
    box(this.cover,leather,.25,.01,0,.5,.020,.48);
    face(this.cover,label(['WESTERN ARCHIVE','Public register','Prices & disposals'],'#38433b','#deb978'),.25,.021,0,.48,.46,true);
    const flyleaf=face(this.cover,written,.25,-.001,0,.48,.46);
    flyleaf.rotation.x=Math.PI/2;flyleaf.rotation.z=Math.PI;
    const slip=group(scene,4.69,.907,4.62,'comparison');slip.rotation.y=-.13;
    face(slip,sealed,0,.005,0,.47,.26,true);
    const lamp=group(scene,5.65,.90,4.42,'lamp');
    cyl(lamp,brass,0,.024,0,.19,.22,.048);cyl(lamp,brass,0,.17,0,.035,.083,.26);
    cyl(lamp,brass,0,.31,0,.14,.07,.08);
    const glow=mat(0xffdc84,null,{emissive:0xffab38,emissiveIntensity:.85});
    mesh(lamp,new T.OctahedronGeometry(.135),glow,0,.47,0).scale.y=1.35;
    for(const y of [.045,.075,.25,.32,.61])cyl(lamp,brass,0,y,0,y<.1?.16:.094,y<.1?.17:.102,.026);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      cyl(lamp,brass,Math.sin(a)*.13,.47,Math.cos(a)*.13,.009,.013,.32);
    }
    cyl(lamp,brass,0,.65,0,.035,.135,.085);
    const light=new T.PointLight(0xffb45d,4,5);light.position.set(5.65,1.65,4.42);scene.add(light);
    this.hiddenLedger=group(scene,5.29,.907,4.51,'lamp');
    box(this.hiddenLedger,leather,0,.015,0,.45,.03,.43);
    face(this.hiddenLedger,written,0,.033,0,.42,.41,true);
    this.hiddenLedger.visible=false;
    // Keep selectable props separate while batching all stationary timber and stone.
    scene.updateMatrixWorld(true);
    const fixtures=new Fixtures(scene),joinery=[];
    scene.traverse(m=>{
      if(m.geometry!==unit&&m.geometry!==plane)return;
      for(let p=m;p;p=p.parent)if(p.userData.station)return;
      if(!m.material.transparent)joinery.push(m);
    });
    for(const m of joinery){
      fixtures.addMatrix(m.geometry,m.material,m.matrixWorld);
      m.removeFromParent();
    }
    fixtures.finish();fixtures.boxShape.dispose();
  }
  pickStation(ray){
    for(const hit of ray.intersectObjects(this.scene.children,true)){
      let item=hit.object,id,visible=true;
      while(item){visible&&=item.visible;id??=item.userData.station;item=item.parent;}
      if(visible)return id;
    }
  }
  update(time){
    this.keeper.userData.orient(this.camera.position.x,this.camera.position.z);
    const elapsed=Math.min(.1,(time-(this.lastFrame??time))/1000);this.lastFrame=time;
    if(this.shutterTarget!==undefined)this.shutter.position.x=T.MathUtils.damp(this.shutter.position.x,this.shutterTarget,8,elapsed);
  }
  setState({book,stacks}){
    this.cover.rotation.z=book?Math.PI*.98:0;
    const target=stacks?-.34:.34;
    if(this.shutterTarget===undefined||matchMedia('(prefers-reduced-motion: reduce)').matches)this.shutter.position.x=target;
    this.shutterTarget=target;
    this.hiddenLedger.visible=Boolean(stacks);
    this.renderer.render(this.scene,this.camera);
  }
}
