import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { company } from './config.js';
import { createRoute, roadTexts, markerPositions, supermarket, journeyPosition } from './journey.js';
gsap.registerPlugin(ScrollTrigger);

export function createJourney(host, onFailure) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e6eadd');
  scene.fog = new THREE.Fog('#e6eadd', 85, 185);
  const mobile = innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance', alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.25 : 1.75));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  host.appendChild(renderer.domElement);
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, .1, 240);
  scene.add(new THREE.HemisphereLight('#fff8e5', '#6a8071', 2.4));
  const sun = new THREE.DirectionalLight('#fff4d9', 3.5);
  sun.position.set(-25, 45, 20); sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left:-75, right:75, top:75, bottom:-75, far:140 });
  sun.shadow.normalBias = .05; sun.shadow.bias = -.0002; scene.add(sun);
  const resources = new Set();
  const cairoReady = document.fonts.load('600 45px Cairo', 'توصيل').catch(() => []);
  const cameraObstacles = [];
  const material = color => { const m = new THREE.MeshStandardMaterial({ color, roughness:.82 }); resources.add(m); return m; };
  const palette = { stone:material('#ddd2b9'), white:material('#f2eada'), roof:material('#b87959'), road:material('#58655f'), pavement:material('#c9c9b8'), glass:material('#41635e'), dark:material('#203b33'), green:material(company.colors.accent), olive:material('#6e8454'), trunk:material('#80755b'), cream:material('#fff6dc'), black:material('#202a28'), metal:material('#939d92') };
  const boxGeo = new THREE.BoxGeometry(1,1,1); resources.add(boxGeo);
  function box(parent, mat, x,y,z, sx,sy,sz) {
    const mesh = new THREE.Mesh(boxGeo, mat); mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh); return mesh;
  }
  function cylinder(parent, mat, radius, height, x,y,z, segments=12) {
    const geo = new THREE.CylinderGeometry(radius,radius,height,segments); resources.add(geo);
    const mesh = new THREE.Mesh(geo,mat); mesh.position.set(x,y,z); mesh.castShadow=true; parent.add(mesh); return mesh;
  }
  function sphere(parent, mat, x,y,z, sx,sy,sz) {
    const geo = new THREE.IcosahedronGeometry(1,1); resources.add(geo); const mesh=new THREE.Mesh(geo,mat);
    mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function label(text, width=2.8, height=.65, bg='#203b33', fg='#f5f1dc') {
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');
    const drawLabel=()=>{ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.direction='rtl';ctx.font='600 45px Cairo, Tahoma, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,67,480);};
    drawLabel();
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;resources.add(texture);
    // Refresh baked lettering when Cairo arrives without blocking the scene.
    cairoReady.then(()=>{if(disposed)return;drawLabel();texture.needsUpdate=true;});
    const mat=new THREE.MeshBasicMaterial({map:texture});resources.add(mat);const geo=new THREE.PlaneGeometry(width,height);resources.add(geo);return new THREE.Mesh(geo,mat);
  }
  box(scene,material('#a7b597'),0,-.6,-12,86,1,116);
  box(scene,palette.pavement,0,-.13,-12,76,.22,104);
  const route = createRoute();
  const points = route.getPoints(220); const vertices=[]; const indices=[];
  points.forEach((p,i)=>{const tangent=route.getTangent(i/220);const n=new THREE.Vector3(-tangent.z,0,tangent.x).multiplyScalar(2.5);vertices.push(p.x+n.x,.015,p.z+n.z,p.x-n.x,.015,p.z-n.z);if(i<220){let k=i*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}});
  const roadGeo=new THREE.BufferGeometry();roadGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));roadGeo.setIndex(indices);roadGeo.computeVertexNormals();resources.add(roadGeo);
  const road=new THREE.Mesh(roadGeo,palette.road);road.receiveShadow=true;scene.add(road);
  const dashCount = Math.ceil(route.getLength() / 1.4);
  const dash = new THREE.InstancedMesh(boxGeo,palette.cream,dashCount);const dummy=new THREE.Object3D();
  for(let i=0;i<dashCount;i++){const t=(i+.5)/dashCount,p=route.getPointAt(t),v=route.getTangentAt(t);dummy.position.set(p.x,.04,p.z);dummy.rotation.y=Math.atan2(v.x,v.z);dummy.scale.set(.1,.02,markerPositions.some(marker=>Math.abs(marker-t)*route.getLength()<1.2)?0:.55);dummy.updateMatrix();dash.setMatrixAt(i,dummy.matrix);}scene.add(dash);
  // Arc-length sampling keeps all five road inscriptions equally far apart.
  roadTexts.forEach((text,index)=>{
    const t=markerPositions[index],p=route.getPointAt(t),v=route.getTangentAt(t);
    const inscription=label(text,4.35,1.08,'#58655f','#fff6dc');
    inscription.position.set(p.x,.055,p.z);
    inscription.rotation.set(-Math.PI/2,0,0);
    inscription.rotateOnWorldAxis(new THREE.Vector3(0,1,0),Math.atan2(-v.x,-v.z));
    scene.add(inscription);
  });
  // A cross street and pedestrian crossing connect the town blocks.
  box(scene,palette.road,-8,.005,1,45,.025,4);
  for(let i=0;i<6;i++)box(scene,palette.cream,-2.5+i*.9,.04,3,.5,.02,2);
  function building(x,z,w,d,h,index,name) {
    const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
    const facade=box(group,index%3===0?palette.white:palette.stone,0,h/2,0,w,h,d);
    cameraObstacles.push(facade);
    box(group,palette.cream,0,h+.12,0,w+.3,.25,d+.3);
    // Flat Mediterranean roofs, parapets, recessed shutters and balconies.
    box(group,palette.stone,0,h+.38,-d/2,w,.5,.16);box(group,palette.stone,-w/2,h+.38,0,.16,.5,d);box(group,palette.stone,w/2,h+.38,0,.16,.5,d);
    for(let floor=0;floor<Math.floor(h/2);floor++)for(let col=0;col<2;col++){
      const wx=(col-.5)*w*.5, wy=1.4+floor*2;
      box(group,palette.glass,wx,wy,d/2+.025,.75,1.15,.08);
      box(group,palette.dark,wx-.48,wy,d/2+.09,.17,1.22,.13);box(group,palette.dark,wx+.48,wy,d/2+.09,.17,1.22,.13);
      if(floor>0){box(group,palette.cream,wx,wy-.65,d/2+.35,1.4,.15,.85);box(group,palette.metal,wx,wy-.3,d/2+.75,1.4,.06,.05);}
    }
    box(group,palette.dark,0,.9,d/2+.04,.85,1.8,.1);
    if(name){box(group,palette.glass,0,1.3,d/2+.05,w-.5,2.4,.1);const sign=label(name,w-.2,.65);sign.position.set(0,3,d/2+.11);group.add(sign);const awning=box(group,palette.green,0,2.5,d/2+.65,w+.2,.12,1.5);awning.rotation.x=.16;for(let j=0;j<5;j++)box(group,palette.cream,-w/2+.5+j*(w/5),2.47,d/2+.65,.2,.14,1.5);}
    cylinder(group,palette.cream,.5,.9,w*.25,h+.65,0);
    return group;
  }
  building(-16,14,6,5,5,0,'دكان الحي');building(-7,10,5,6,8,1);building(-22,7,7,6,6,2);building(-14,-5,6,5,8,0);building(-24,-6,7,7,5,1,'الفرن');building(-9,-16,5,5,6,2);building(7,4,6,6,7,0);building(13,11,7,5,5,1,'المقهى');building(20,3,5,6,8,2);building(supermarket.x,supermarket.z,supermarket.width,supermarket.depth,5,0,'سوبرماركت');building(24,-5,6,5,6,1);building(31,-49,5,5,5,0);building(-24,-21,8,6,7,1);building(-5,-32,6,5,7,2);building(15,-42,6,5,6,0);
  const marketRearSign=label('سوبرماركت',6,.8);
  marketRearSign.position.set(supermarket.x,3,supermarket.z-supermarket.depth/2-.02);
  marketRearSign.rotation.y=Math.PI;scene.add(marketRearSign);
  function tree(x,z,scale=1) {cylinder(scene,palette.trunk,.13,1.6*scale,x,.8*scale,z);sphere(scene,palette.olive,x,2.2*scale,z,1.2*scale,1.1*scale,1.2*scale);sphere(scene,palette.olive,x+.6*scale,2*scale,z+.3,.8*scale,.8*scale,.8*scale);}
  [[-29,15],[-29,-15],[-18,-17],[-4,-9],[6,17],[20,14],[30,7],[8,-5],[-7,26],[-18,26],[30,-15],[-30,26],[29,25],[9,27],[-3,-27]].forEach(([x,z],i)=>tree(x,z,1+(i%3)*.2));
  for(let i=0;i<9;i++){const t=.06+i*.105,p=route.getPointAt(t),v=route.getTangentAt(t);const x=p.x-v.z*3.3,z=p.z+v.x*3.3;cylinder(scene,palette.dark,.055,3.8,x,1.9,z);box(scene,palette.dark,x+.35,3.85,z,.8,.09,.1);box(scene,palette.cream,x+.65,3.78,z,.35,.1,.24);}
  // Low hills frame the route without expensive geometry or texture downloads.
  // Keep the hills outside the expanded town: their near edge is z=-76,
  // safely beyond the delivery road and its destination at z=-49.
  for(let i=0;i<10;i++)sphere(scene,material(i%2?'#a4b29b':'#b5bfa7'),-70+i*16,-4,-90,15,8+(i%3)*3,14);

  const bike=new THREE.Group();scene.add(bike);const body=new THREE.Group();bike.add(body);
  const wheelGeo=new THREE.TorusGeometry(.43,.12,8,20);resources.add(wheelGeo);const wheels=[];
  for(const z of [-.86,.86]){
    const wheel=new THREE.Group();wheel.position.set(0,.56,z);body.add(wheel);wheels.push(wheel);
    const tire=new THREE.Mesh(wheelGeo,palette.black);tire.rotation.y=Math.PI/2;tire.castShadow=true;wheel.add(tire);
    const rim=cylinder(wheel,palette.metal,.3,.11,0,0,0,16);rim.rotation.z=Math.PI/2;
    for(let i=0;i<6;i++){const spoke=box(wheel,palette.dark,0,0,0,.13,.035,.6);spoke.rotation.x=i*Math.PI/3;}
    const fork=box(body,palette.metal,0,.95,z,.13,.85,.1);fork.rotation.x=.17;
  }
  const motorcyclePaint=material(company.colors.motorcycle);
  box(body,palette.dark,0,.85,0,.42,.35,1.3);const tank=sphere(body,motorcyclePaint,0,1.23,.25,.34,.3,.48);
  box(body,palette.black,0,1.35,-.32,.55,.16,.7);box(body,palette.dark,0,1.12,-.85,.65,.12,.65);
  box(body,motorcyclePaint,0,1.66,-.87,.88,.95,.85);box(body,palette.dark,0,2.15,-.87,.92,.06,.89);
  const brand=label(company.name,.73,.25,company.colors.motorcycle,company.colors.paper);brand.position.set(0,1.7,-1.301);brand.rotation.y=Math.PI;body.add(brand);
  const sideBrand=label(company.monogram,.5,.4,company.colors.motorcycle,company.colors.paper);sideBrand.position.set(.446,1.7,-.87);sideBrand.rotation.y=Math.PI/2;body.add(sideBrand);
  box(body,palette.metal,0,1.55,.7,.8,.07,.08);sphere(body,palette.cream,0,1.22,1.03,.2,.16,.08);
  // Helmeted rider, arms and legs remain part of the leaning motorcycle rig.
  const torso=box(body,palette.dark,0,1.8,-.1,.5,.73,.4);torso.rotation.x=.2;
  sphere(body,palette.cream,0,2.37,.02,.29,.31,.3);sphere(body,palette.black,0,2.38,.25,.23,.12,.07);
  for(const side of [-1,1]){const arm=box(body,palette.dark,side*.3,1.75,.3,.15,.55,.17);arm.rotation.x=-.8;const leg=box(body,palette.black,side*.33,1.15,-.12,.19,.65,.25);leg.rotation.x=-.35;box(body,palette.black,side*.33,.85,.05,.22,.16,.4);}
  bike.scale.setScalar(1.25);
  const parcel=box(scene,material('#c79d63'),-15,.5,17,.65,.65,.65);
  box(parcel,palette.cream,0,.02,0,.13,1.02,1.02);
  let scrollRange=Math.max(1,document.documentElement.scrollHeight-innerHeight);
  const trigger=ScrollTrigger.create({start:0,end:()=>ScrollTrigger.maxScroll(window),onRefresh:()=>{scrollRange=Math.max(1,document.documentElement.scrollHeight-innerHeight);},invalidateOnRefresh:true});
  const landing=document.querySelector('.landing-inner');
  let current=window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),frame=0,last=performance.now(),disposed=false,slow=0,samples=0;
  let cameraLift=0;
  const desiredCamera=new THREE.Vector3(),target=new THREE.Vector3(),look=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const sightRay=new THREE.Raycaster();
  const sightDirection=new THREE.Vector3();
  // Use actual world transforms when checking whether a shop hides the rider.
  scene.updateMatrixWorld(true);
  function smoothstep(a,b,x){const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
  function render(now){
    if(disposed)return;
    const dt=Math.min((now-last)/1000,.1);last=now;
    // Sample native scroll in the render frame: no extra ScrollTrigger update delay.
    const scrollProgress=THREE.MathUtils.clamp(window.scrollY/scrollRange,0,1);
    current=THREE.MathUtils.damp(current,scrollProgress,20,dt);
    if(Math.abs(current-scrollProgress)<.00001)current=scrollProgress;
    const p=current;
    const t=journeyPosition(p);
    const travel=t;
    const pos=route.getPointAt(t),tangent=route.getTangentAt(t),next=route.getTangentAt(Math.min(1,t+.015));
    bike.position.copy(pos);bike.rotation.y=Math.atan2(tangent.x,tangent.z);
    body.rotation.z=THREE.MathUtils.clamp(tangent.clone().cross(next).y*3,-.23,.23);
    wheels.forEach(wheel=>wheel.rotation.x=-(travel*route.getLength())/.43);
    bike.updateMatrixWorld(true);
    const cargo=body.localToWorld(new THREE.Vector3(0,1.7,-.87));
    const pickupAmount=smoothstep(.26,.31,p),dropAmount=smoothstep(.79,.84,p);
    parcel.visible=p<.31||p>.79;
    if(p>.79)parcel.position.copy(cargo).lerp(new THREE.Vector3(28,.5,-45.7),dropAmount);
    else parcel.position.copy(new THREE.Vector3(-15,.5,17)).lerp(cargo,pickupAmount);
    parcel.position.y+=Math.sin((p>.79?dropAmount:pickupAmount)*Math.PI)*1.2;
    const intro=smoothstep(0,.16,p),outro=smoothstep(.84,1,p),side=Math.sin(smoothstep(.35,.62,p)*Math.PI);
    const normal=new THREE.Vector3(tangent.z,0,-tangent.x);
    const follow=pos.clone().addScaledVector(tangent,-15+side*6).addScaledVector(normal,6+side*12).add(new THREE.Vector3(0,10+side*8,0));
    // Frame both stops from the open road, not from behind the shop facade.
    const pickupView=1-smoothstep(.32,.4,p);
    const deliveryView=smoothstep(.72,.79,p);
    follow.lerp(pos.clone().add(new THREE.Vector3(8,12,16)),pickupView);
    follow.lerp(pos.clone().add(new THREE.Vector3(-9,13,16)),deliveryView);
    desiredCamera.copy(new THREE.Vector3(mobile?17:22,mobile?30:34,46)).lerp(follow,intro);
    desiredCamera.lerp(new THREE.Vector3(48,mobile?100:85,67),outro);
    target.copy(new THREE.Vector3(-7,0,8)).lerp(pos.clone().add(new THREE.Vector3(0,1.2,0)),intro).lerp(new THREE.Vector3(0,0,-12),outro);
    // Ease obstruction correction instead of jumping upward in three-unit steps.
    const baseCameraHeight=desiredCamera.y;
    if(p>.14&&p<.85){
      for(let attempt=0;attempt<8;attempt++){
        sightDirection.subVectors(desiredCamera,target);
        sightRay.set(target,sightDirection.clone().normalize());
        sightRay.far=sightDirection.length();
        if(!sightRay.intersectObjects(cameraObstacles,false).length)break;
        desiredCamera.y+=3;
      }
    }
    const liftWeight=smoothstep(.14,.2,p)*(1-smoothstep(.81,.85,p));
    cameraLift=THREE.MathUtils.damp(cameraLift,(desiredCamera.y-baseCameraHeight)*liftWeight,12,dt);
    desiredCamera.y=baseCameraHeight+cameraLift;
    camera.position.copy(desiredCamera);look.copy(target);camera.up.copy(up);camera.lookAt(look);
    landing.style.transform=`rotateX(${intro*72}deg) translateY(${intro*120}px) scale(${1-intro*.12})`;landing.style.opacity=String(1-smoothstep(.045,.145,p));
    renderer.render(scene,camera);
    if(samples<180&&p>.16){samples++;if(dt>.038)slow++;if(samples===180&&slow>100){renderer.setPixelRatio(.85);if(slow>155){onFailure();return;}}}
    frame=requestAnimationFrame(render);
  }
  function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);ScrollTrigger.refresh();}
  function visibility(){cancelAnimationFrame(frame);if(!document.hidden){last=performance.now();frame=requestAnimationFrame(render);}}
  function contextLost(event){event.preventDefault();onFailure();}
  addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);renderer.domElement.addEventListener('webglcontextlost',contextLost);
  frame=requestAnimationFrame(render);
  return ()=>{disposed=true;cancelAnimationFrame(frame);trigger.kill();removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);renderer.domElement.removeEventListener('webglcontextlost',contextLost);resources.forEach(resource=>resource.dispose());renderer.dispose();renderer.domElement.remove();landing.style.transform='';landing.style.opacity='';};
}
