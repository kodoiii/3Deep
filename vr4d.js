/* 4Deep VR (WebXR) – Version 139. Wird von datenraum4d.html nachgeladen, sobald der Browser eine VR-Brille meldet
   (sonst nie). Nutzt die globalen Namen der Darstellung (T, renderer, scene, cam, K, N, welt, tCur, ablauf, waehle …).
   Bedienung (HTC Vive, auch Quest u. a.):
   Abzug = zeigen und wählen (Objekt → Profiltafel am linken Controller; Leiste: Abspielen, Einpassen, Ende, Zeitband)
   Griff = Datenraum greifen, verschieben, drehen (um die Hochachse); beide Griffe = zusätzlich größer/kleiner
   Touchpad drücken (bzw. Stick): links waagrecht = Zeit vor/zurück, rechts senkrecht = Größe; Menütaste = Ende. */
(()=>{
'use strict';
const R={rig:new T.Group(),hand:[],griff:[],sitz:null,letzt:0,einpassen:0,alt:null,tafel:null,leiste:null,schild:null,profI:-2,zeitT:-1,halten:[],hov:-1};
R.rig.name='vr-rig';
const mtx=new T.Matrix4(),mtx2=new T.Matrix4(),v1=new T.Vector3(),v2=new T.Vector3(),q1=new T.Quaternion();

// ---------- Tafeln (Canvas als Textur, Maße in Metern) ----------
function tafel(bpx,hpx,bm){const c=document.createElement('canvas');c.width=bpx;c.height=hpx;const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(bm,bm*hpx/bpx),new T.MeshBasicMaterial({map:tx,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
 m.renderOrder=1e6;m.userData={c,g:c.getContext('2d'),tx};m.frustumCulled=false;return m}
function rund(g,x,y,w,h,r){g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)}
function txt(s,n){s=String(s==null?'':s);return s.length>n?s.slice(0,n-1)+'…':s}

// Profiltafel des gewählten Objekts (wie die Profilkarte, gekürzt)
function profilMalen(){const i=sel;if(i===R.profI)return;R.profI=i;const m=R.tafel,{g,c,tx}=m.userData;g.clearRect(0,0,c.width,c.height);
 if(!(i>=0&&N[i])){m.visible=false;return}m.visible=true;const n=N[i],A=profilAttr(n).slice(0,14);
 g.globalAlpha=.93;g.fillStyle='#101a2e';rund(g,0,0,c.width,c.height,24);g.fill();g.globalAlpha=1;
 g.fillStyle='#ffb04a';g.font='700 34px system-ui,sans-serif';g.textBaseline='top';g.fillText(txt(n.name,30),22,18);
 g.fillStyle='#9fb2d6';g.font='22px system-ui,sans-serif';g.fillText('Profilkarte · '+txt((TY[n.ty]||{}).label||n.ty,30),22,60);
 let y=100;g.font='22px system-ui,sans-serif';for(const[a,b]of A){if(y>c.height-34)break;g.fillStyle='#9fb2d6';g.fillText(txt(a,16),22,y);g.fillStyle='#ffffff';g.fillText(txt(b,30),200,y);y+=31}
 tx.needsUpdate=true}

// Leiste: Zeitband und drei Knöpfe; Rückgabe der Knopfbereiche in Tafel-Koordinaten (0..1)
const KNOEPFE=[{id:'spiel',x0:.02,x1:.25},{id:'einp',x0:.27,x1:.6},{id:'ende',x0:.62,x1:.98}];
function leisteMalen(){const zt=hatZeit?Math.round(tCur/864e5):-1,k=zt+'|'+spiel+'|'+(R.hov>=0?R.hov:'')+'|'+(R.leisteHov||'');if(k===R.zeitT)return;R.zeitT=k;
 const{g,c,tx}=R.leiste.userData,W=c.width,H=c.height;g.clearRect(0,0,W,H);g.globalAlpha=.92;g.fillStyle='#101a2e';rund(g,0,0,W,H,20);g.fill();g.globalAlpha=1;
 g.textBaseline='middle';g.textAlign='center';g.font='600 26px system-ui,sans-serif';
 KNOEPFE.forEach(b=>{const x=b.x0*W,w=(b.x1-b.x0)*W;g.fillStyle=R.leisteHov===b.id?'#ff9f1c':'#24365a';rund(g,x,10,w,60,12);g.fill();g.fillStyle='#fff';
  g.fillText(b.id==='spiel'?(spiel?'❚❚ Pause':'▶ Zeit'):b.id==='einp'?'⌖ Einpassen':'✕ VR beenden',x+w/2,40)});
 if(hatZeit){const y=104,f=Math.max(0,Math.min(1,((isFinite(tCur)?tCur:tMax)-tMin)/((tMax-tMin)||1)));g.fillStyle='#24365a';rund(g,20,y-8,W-40,16,8);g.fill();g.fillStyle='#ff9f1c';rund(g,20,y-8,(W-40)*f,16,8);g.fill();
  g.beginPath();g.arc(20+(W-40)*f,y,14,0,7);g.fill();g.fillStyle='#ffffff';g.font='24px system-ui,sans-serif';g.fillText(zeitText(isFinite(tCur)?tCur:tMax),W/2,H-24)}
 else{g.fillStyle='#9fb2d6';g.font='22px system-ui,sans-serif';g.fillText('Datenraum ohne Zeitachse',W/2,H-40)}
 tx.needsUpdate=true}

// Namensschild am Zeigestrahl (immer zur Brille gedreht)
function schildMalen(i){const S=R.schild;if(i===S.userData.i)return;S.userData.i=i;if(!(i>=0&&N[i])){S.visible=false;return}S.visible=true;
 const{g,c,tx}=S.userData,n=N[i];g.clearRect(0,0,c.width,c.height);g.font='600 30px system-ui,sans-serif';const t=txt(n.name,40),w=Math.min(c.width,g.measureText(t).width+36);
 g.globalAlpha=.9;g.fillStyle='#101a2e';rund(g,(c.width-w)/2,4,w,56,14);g.fill();g.globalAlpha=1;g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,c.width/2,33);tx.needsUpdate=true}

// ---------- Controller ----------
function controllerBauen(){
 for(let j=0;j<2;j++){const h=renderer.xr.getController(j),gr=renderer.xr.getControllerGrip(j);
  const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(0,0,0),new T.Vector3(0,0,-1)]),strahl=new T.Line(geo,new T.LineBasicMaterial({color:0xffb04a,transparent:true,opacity:.8}));
  strahl.name='strahl';strahl.scale.z=4;h.add(strahl);
  const punkt=new T.Mesh(new T.SphereGeometry(.008,12,8),new T.MeshBasicMaterial({color:0xffb04a}));punkt.name='punkt';punkt.visible=false;h.add(punkt);
  // einfaches Controllermodell: Griffstück und Kopf
  const kp=new T.Group(),mat=new T.MeshStandardMaterial({color:0x2a3038,roughness:.6,metalness:.2});
  const stiel=new T.Mesh(new T.CylinderGeometry(.016,.02,.12,16),mat);stiel.rotation.x=Math.PI/2.4;stiel.position.set(0,-.01,.05);
  const kopf=new T.Mesh(new T.TorusGeometry(.04,.008,8,24),new T.MeshStandardMaterial({color:0x6a7480,roughness:.5}));kopf.rotation.x=Math.PI/2;kopf.position.set(0,0,-.03);
  kp.add(stiel,kopf);gr.add(kp);
  const H={j,ziel:h,grip:gr,strahl,punkt,quelle:null,greift:false,tasten:{},treffer:-1,trefferL:null};
  h.addEventListener('connected',e=>{H.quelle=e.data;anheften()});h.addEventListener('disconnected',()=>{H.quelle=null;H.greift=false;anheften()});
  h.addEventListener('selectstart',()=>abzug(H));h.addEventListener('squeezestart',()=>{H.greift=true;griffStart()});h.addEventListener('squeezeend',()=>{H.greift=false;griffStart()});
  R.rig.add(h,gr);R.hand.push(H)}}
// Tafel und Leiste an die linke Hand (sonst an die zweite)
function links(){return R.hand.find(H=>H.quelle&&H.quelle.handedness==='left')||R.hand.find(H=>H.quelle&&H.quelle.handedness!=='right'&&H!==rechts())||null}
function rechts(){return R.hand.find(H=>H.quelle&&H.quelle.handedness==='right')||R.hand.find(H=>H.quelle)||null}
function anheften(){const L=links()||R.hand[1];const ziel=L?L.grip:R.hand[1].grip;
 R.leiste.position.set(0,.07,-.02);R.leiste.rotation.set(-Math.PI/3,0,0);R.tafel.position.set(0,.2,-.07);R.tafel.rotation.set(-Math.PI/5,0,0);ziel.add(R.leiste,R.tafel)}

// ---------- Zeigen ----------
const strahlRay=new T.Raycaster();
function zielStrahl(H){H.ziel.updateMatrixWorld();v1.setFromMatrixPosition(H.ziel.matrixWorld);v2.set(0,0,-1).transformDirection(H.ziel.matrixWorld);strahlRay.set(v1,v2);return strahlRay.ray}
function treffObjekt(ray){const o=ray.origin,d=ray.direction;let best=-1,bt=Infinity;
 for(const n of N){if(n.s<=.1)continue;const wx=n.pos.x-o.x,wy=n.pos.y-o.y,wz=n.pos.z-o.z,t=wx*d.x+wy*d.y+wz*d.z;if(t<=0)continue;const rr=n.r*n.s,q=wx*wx+wy*wy+wz*wz-t*t;if(q>rr*rr)continue;const te=t-Math.sqrt(rr*rr-q);if(te<bt){bt=te;best=n.i}}
 return{i:best,t:bt}}
function treffLeiste(H){if(!R.leiste.parent||!R.leiste.visible)return null;const L=links();if(L===H)return null;strahlRay.ray.copy(zielStrahl(H));const x=strahlRay.intersectObject(R.leiste,false)[0];return x||null}
function zeigen(){const S=R.rig.scale.x;let hv=-1,hvPos=null;R.leisteHov=null;
 for(const H of R.hand){if(!H.quelle){H.strahl.visible=H.punkt.visible=false;continue}H.strahl.visible=true;const ray=zielStrahl(H);let lang=4;H.treffer=-1;H.trefferL=null;
  const xl=treffLeiste(H);if(xl){lang=xl.distance/S;H.trefferL=xl;const u=xl.uv;if(u){const b=KNOEPFE.find(b=>u.x>=b.x0&&u.x<=b.x1&&u.y>.62);R.leisteHov=b?b.id:(u.y<.62&&u.y>.3?'zeit':null)}}
  else{const r=treffObjekt(ray);if(r.i>=0){H.treffer=r.i;lang=r.t/S;if(hv<0||H===rechts()){hv=r.i;hvPos=ray.at(r.t,new T.Vector3())}}}
  H.strahl.scale.z=Math.max(.02,lang);H.punkt.visible=lang<4;H.punkt.position.set(0,0,-lang)}
 if(hv!==hov){hov=hv;faerben();neu()}
 schildMalen(hv);if(hv>=0&&hvPos){R.schild.position.copy(hvPos);R.schild.position.y+=N[hv].r*N[hv].s+.06*S;R.schild.scale.setScalar(S);R.schild.quaternion.copy(cam.getWorldQuaternion(q1))}}
function abzug(H){
 if(H.trefferL){const u=H.trefferL.uv;if(!u)return;const b=KNOEPFE.find(b=>u.x>=b.x0&&u.x<=b.x1&&u.y>.62);
  if(b){if(b.id==='spiel')spielen();else if(b.id==='einp')einpassen();else if(b.id==='ende')ende()}
  else if(hatZeit&&u.y<.62&&u.y>.3){spiel=false;$('zp').textContent='▶';tCur=tMin+(tMax-tMin)*Math.max(0,Math.min(1,(u.x*512-20)/472));zeitAnwenden()}
  R.zeitT=-1;return}
 if(H.treffer>=0){waehle(H.treffer);try{zeigeProfil(H.treffer)}catch(_){}}else{waehle(-1);try{schliesseProfil()}catch(_){}}}

// ---------- Greifen: Datenraum folgt der Hand (nur Drehung um die Hochachse); zwei Hände = auch Größe ----------
function gierVon(o){return new T.Euler().setFromRotationMatrix(o.matrix,'YXZ').y}
function handMatrix(){const G=R.hand.filter(H=>H.greift&&H.quelle);if(!G.length)return null;
 if(G.length===1){const h=G[0].grip;return new T.Matrix4().makeRotationY(gierVon(h)).setPosition(v1.setFromMatrixPosition(h.matrix))}
 const a=new T.Vector3().setFromMatrixPosition(G[0].grip.matrix),b=new T.Vector3().setFromMatrixPosition(G[1].grip.matrix),m=a.clone().add(b).multiplyScalar(.5),d=Math.max(.02,a.distanceTo(b)),w=Math.atan2(b.x-a.x,b.z-a.z);
 return new T.Matrix4().makeRotationY(w).scale(new T.Vector3(d,d,d)).setPosition(m)}
function griffStart(){const M=handMatrix();R.halten=M?[M,R.rig.matrix.clone()]:[]}
function greifen(){if(!R.halten.length)return;const M=handMatrix();if(!M){R.halten=[];return}
 mtx.copy(R.halten[1]).multiply(R.halten[0]).multiply(mtx2.copy(M).invert());rigSetzen(mtx)}
function rigSetzen(m){const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();m.decompose(p,q,s);const S=Math.max(R.sMin,Math.min(R.sMax,s.x));
 R.rig.position.copy(p);R.rig.quaternion.copy(q);R.rig.scale.setScalar(S);R.rig.updateMatrix();R.rig.updateMatrixWorld(true);dirty=true}
// Größe um einen Punkt vor dem Kopf ändern (k > 1 = Datenraum kleiner)
function skalieren(k){const kp=cam.position,v=new T.Vector3(0,0,-.8).applyQuaternion(cam.quaternion).add(kp);
 mtx.copy(R.rig.matrix).multiply(mtx2.makeTranslation(v.x,v.y,v.z)).multiply(new T.Matrix4().makeScale(k,k,k)).multiply(mtx2.makeTranslation(-v.x,-v.y,-v.z));rigSetzen(mtx);if(R.halten.length)griffStart()}

// ---------- Touchpad / Stick / Menütaste ----------
function achse(gp,i){const st=gp.axes.length>3?gp.axes[i+2]:0,pad=gp.axes[i]||0,gedr=gp.buttons[2]&&gp.buttons[2].pressed;if(Math.abs(st)>.2)return st;return gedr&&Math.abs(pad)>.15?pad:0}
function tasten(dt){const L=links(),Rh=rechts();
 for(const H of R.hand){const gp=H.quelle&&H.quelle.gamepad;if(!gp)continue;
  for(let b=4;b<gp.buttons.length;b++){const an=gp.buttons[b].pressed;if(an&&!H.tasten[b]){H.tasten[b]=true;ende();return}H.tasten[b]=an}   // Menütaste (Vive) und weitere Zusatztasten
  if(H===L&&hatZeit){const x=achse(gp,0);if(x){spiel=false;$('zp').textContent='▶';const t=isFinite(tCur)?tCur:tMax;tCur=Math.max(tMin,Math.min(tMax,t+x*Math.abs(x)*(tMax-tMin)*.25*dt));zeitAnwenden()}}
  if(H===Rh&&H!==L){const y=achse(gp,1);if(y)skalieren(Math.exp(y*dt*1.2))}}}

// ---------- Einpassen: Datenraum als Modell vor der Brille (ca. 1,4 m Durchmesser), Blickrichtung wie am Bildschirm ----------
function einpassen(){const z=heimZiel(null),c=z?z.c:welt.c,rad=Math.max(1,(z?z.d:K.dist)*.41),S=rad/.7;
 const hp=cam.position.clone(),gier=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ').y,ziel=new T.Vector3(0,0,-1.3).applyAxisAngle(new T.Vector3(0,1,0),gier).add(hp);ziel.y=Math.max(.75,hp.y-.35);
 R.sMin=S/60;R.sMax=S*40;const w=K.gier-gier,m=new T.Matrix4().makeRotationY(w).scale(new T.Vector3(S,S,S));v1.copy(ziel).applyMatrix4(m);
 m.setPosition(c.x-v1.x,c.y-v1.y,c.z-v1.z);rigSetzen(m);R.halten=[]}

// ---------- Schleife der Brille ----------
function bild(jetzt){const dt=Math.min(.1,Math.max(0,(jetzt-R.letzt)/1000));R.letzt=jetzt;
 if(R.einpassen>0){R.einpassen++;if(R.einpassen>3&&(cam.position.lengthSq()>1e-6||R.einpassen>60)){R.einpassen=0;einpassen()}}   // erst, wenn die Kopfhaltung da ist
 ablauf(jetzt,dt);tasten(dt);greifen();zeigen();profilMalen();leisteMalen();
 if(K.flug){K.ziel.lerp(K.zZiel,.12);K.dist+=(K.zDist-K.dist)*.12;if(K.ziel.distanceTo(K.zZiel)<.01)K.flug=false}
 try{entwirren();boegenTick()}catch(_){}
 punktGroesse();renderer.render(scene,cam);fz++;dirty=false;if(jetzt-fT>1000){fps=fz;fz=0;fT=jetzt}}

// Punktwolken (Leuchten, Ringe, Wolken) rechnen ihre Größe in Bildpunkten aus dem Abstand: in VR Abstand in Metern (Rig-Maßstab) und Augenbild der Brille
function punktGroesse(){if(!R.pm||(R.pmN=(R.pmN||0)+1)%30===0){R.pm=[];scene.traverse(o=>{const m=o.material;if(m&&m.uniforms&&m.uniforms.sk)R.pm.push(m)})}
 const xc=renderer.xr.getCamera(),c0=xc.cameras&&xc.cameras[0];if(!c0||!c0.viewport)return;const sk=c0.viewport.w*c0.projectionMatrix.elements[5]/2/R.rig.scale.x;for(const m of R.pm)m.uniforms.sk.value=sk}
async function start(){if(VR.an)return;if(typeof MB!=='undefined'&&MB.an){alert('Bitte zuerst die Modellbühne schließen.');return}
 let s;try{s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']})}
 catch(x){alert('VR-Brille konnte nicht starten: '+(x&&x.message||x)+'\n\nSteamVR gestartet und als OpenXR-Laufzeit eingestellt? Brille angeschlossen?');return}
 if(ST.on)stereoAus();
 R.alt={schatten:renderer.shadowMap.enabled,sonne:sonne.castShadow,nebel:scene.fog,near:cam.near,far:cam.far,eltern:cam.parent};
 renderer.shadowMap.enabled=false;sonne.castShadow=false;scene.fog=null;   // Leistung: Brille braucht 90 Bilder/s
 cam.near=.03;cam.far=Math.max(500,welt.r*40);
 scene.add(R.rig);R.rig.add(cam);
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(1);
 VR.an=true;R.sitz=s;R.einpassen=1;R.profI=-2;R.zeitT=-1;R.schild.userData.i=-2;anheften();
 s.addEventListener('end',ende2);
 try{await renderer.xr.setSession(s)}catch(x){console.error(x);alert('VR: Sitzung fehlgeschlagen – '+(x&&x.message||x));try{s.end()}catch(_){}ende2();return}
 R.letzt=performance.now();renderer.setAnimationLoop(bild)}
function ende(){if(R.sitz)try{R.sitz.end()}catch(_){ende2()}else ende2()}
function ende2(){if(!R.alt)return;renderer.setAnimationLoop(null);renderer.xr.enabled=false;R.sitz=null;
 const a=R.alt;R.alt=null;R.rig.remove(cam);if(a.eltern)a.eltern.add(cam);scene.remove(R.rig);cam.position.set(0,0,0);cam.quaternion.identity();cam.scale.set(1,1,1);
 renderer.shadowMap.enabled=a.schatten;sonne.castShadow=a.sonne;scene.fog=a.nebel;cam.near=a.near;cam.far=a.far;cam.updateProjectionMatrix();
 if(R.pm){const sk=renderer.domElement.height/(2*Math.tan(cam.fov*Math.PI/360));for(const m of R.pm)m.uniforms.sk.value=sk;R.pm=null}
 for(const H of R.hand){H.greift=false}R.halten=[];hov=-1;VR.an=false;faerben();dirty=true;groesse()}

// Aufbau
R.tafel=tafel(512,560,.24);R.tafel.visible=false;R.leiste=tafel(512,180,.22);
R.schild=new T.Mesh(new T.PlaneGeometry(.4,.04),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false}));
{const c=document.createElement('canvas');c.width=640;c.height=64;const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;R.schild.material.map=tx;R.schild.userData={c,g:c.getContext('2d'),tx,i:-2};}
R.schild.renderOrder=1e6+1;R.schild.visible=false;R.schild.frustumCulled=false;scene.add(R.schild);
controllerBauen();
window.VR4D={start,ende,R,einpassen,VERSION:'139'};
})();
