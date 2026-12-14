"use client";

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { COLORS, type CosmosGraph, type Kind } from './graph';
import type { HighlightArc } from './yogas';
import type { DrishtiBeam } from '@/lib/vedicEngine';

interface Props {graph:CosmosGraph;layers:Kind[];selected:string|null;focus:boolean;rotating:boolean;reset:number;highlightArcs?:HighlightArc[];drishtiBeams?:DrishtiBeam[];showDrishti?:boolean;compareAIds?:Set<string>;compareBIds?:Set<string>;onSelect:(id:string)=>void;onEdge:(index:number)=>void}
export default function CosmosScene(props:Props){
  const host=useRef<HTMLDivElement>(null),latest=useRef(props);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{latest.current=props;},[props]);
  useEffect(()=>{
    const root=host.current;if(!root)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{const timer=window.setTimeout(()=>setFailed(true),0);return()=>clearTimeout(timer);}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
    renderer.setClearColor('#050814');renderer.outputColorSpace=THREE.SRGBColorSpace;
    root.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label','Interactive Vedic Cosmos. Drag to orbit, pinch or scroll to zoom. Use the Explore list for keyboard access.');
    renderer.domElement.style.touchAction='none';renderer.domElement.style.cursor='grab';
    const scene=new THREE.Scene();scene.fog=new THREE.FogExp2('#050814',0.0022);
    const camera=new THREE.PerspectiveCamera(48,1,0.1,800);
    camera.position.set(0,48,85);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true;controls.dampingFactor=0.065;controls.minDistance=8;controls.maxDistance=220;controls.autoRotateSpeed=0.8;
    scene.add(new THREE.AmbientLight('#cad8ff',1.5));
    const light=new THREE.PointLight('#fff1c9',1400);light.position.set(-10,25,18);scene.add(light);
    const key=new THREE.DirectionalLight('#d1e6ff',2);key.position.set(10,20,30);scene.add(key);
    const textures:THREE.Texture[]=[];
    const meshes:THREE.Mesh[]=[],labels:THREE.Sprite[]=[],glows:THREE.Sprite[]=[];
    const edgeLines:THREE.Line[]=[];
    const positions=new Map(props.graph.nodes.map(n=>[n.id,new THREE.Vector3(...n.position)]));
    const nodeMap=new Map(props.graph.nodes.map(n=>[n.id,n]));
    const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
    const gc=glowCanvas.getContext('2d')!;
    const grad=gc.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'rgba(255,255,255,.8)');grad.addColorStop(.18,'rgba(255,255,255,.4)');grad.addColorStop(1,'rgba(255,255,255,0)');gc.fillStyle=grad;gc.fillRect(0,0,64,64);
    const glowTexture=new THREE.CanvasTexture(glowCanvas);textures.push(glowTexture);
    const sphere=new THREE.SphereGeometry(1,18,12);
    const smallNodes=new THREE.InstancedMesh(sphere,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5}),props.graph.nodes.length);
    smallNodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);smallNodes.frustumCulled=false;scene.add(smallNodes);
    const instanceDummy=new THREE.Object3D();
    props.graph.nodes.forEach(n=>{
      const color=COLORS[n.kind];
      const mesh=new THREE.Mesh(sphere,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.08,metalness:.3,roughness:.4}));
      mesh.position.copy(positions.get(n.id)!);mesh.scale.setScalar(n.size);mesh.userData={id:n.id,kind:n.kind};if(n.kind!=='person'&&n.kind!=='pada')scene.add(mesh);meshes.push(mesh);smallNodes.setColorAt(meshes.length-1,new THREE.Color(color));
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,depthWrite:false,blending:THREE.NormalBlending,opacity:.25}));
      glow.position.copy(mesh.position);glow.scale.setScalar(n.size*9);scene.add(glow);glows.push(glow);
      const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d')!;
      ctx.textAlign='center';ctx.fillStyle='#F8FAFC';ctx.font='600 30px Georgia';ctx.fillText(n.label,256,38);ctx.font='19px sans-serif';ctx.fillStyle=color;ctx.fillText(n.subtitle.slice(0,46),256,69);
      const texture=new THREE.CanvasTexture(c);textures.push(texture);
      const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false}));
      label.position.copy(mesh.position).add(new THREE.Vector3(0,n.size+1.15,0));label.scale.set(10,1.875,1);scene.add(label);labels.push(label);
    });
    props.graph.edges.forEach((edge,index)=>{
      const a=positions.get(edge.source)!,b=positions.get(edge.target)!;
      const mid=a.clone().lerp(b,.5);mid.y+=Math.min(6,a.distanceTo(b)*.14);
      const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)),new THREE.LineBasicMaterial({color:'#829698',transparent:true,opacity:.13,depthWrite:false}));
      line.userData={index};scene.add(line);edgeLines.push(line);
    });
    // Decorative stars and orbit guides do not represent database records.
    const stars=[];for(let i=0;i<1600;i++){const a=i*2.399963,y=1-2*(i+.5)/1600,r=180+18*Math.sin(i*17);stars.push(Math.cos(a)*Math.sqrt(1-y*y)*r,y*r,Math.sin(a)*Math.sqrt(1-y*y)*r);}
    const starMesh=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(stars,3)),new THREE.PointsMaterial({color:'#b8860b',size:.18,transparent:true,opacity:.35}));scene.add(starMesh);
    [11,25,37].forEach((r,i)=>{
      const pts=[];for(let j=0;j<=180;j++)pts.push(new THREE.Vector3(Math.cos(j*Math.PI/90)*r,i===0?5:0,Math.sin(j*Math.PI/90)*r));
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:i===2?'#9a8bd9':'#b79c62',transparent:true,opacity:.18})));
    });
    const ray=new THREE.Raycaster();ray.params.Line={threshold:.16};
    let down=[0,0];
    const pointerDown=(e:PointerEvent)=>{down=[e.clientX,e.clientY];target=null;camTarget=null;renderer.domElement.style.cursor='grabbing';};
    const pointerUp=(e:PointerEvent)=>{
      renderer.domElement.style.cursor='grab';
      if(Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
      const box=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1),camera);
      const hit=ray.intersectObjects(meshes.filter(m=>m.visible))[0];
      if(hit){latest.current.onSelect(hit.object.userData.id);return;}
      const line=ray.intersectObjects(edgeLines.filter(l=>l.visible))[0];if(line)latest.current.onEdge(line.object.userData.index);
    };
    renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',pointerUp);
    const lost=(e:Event)=>{e.preventDefault();setFailed(true);};renderer.domElement.addEventListener('webglcontextlost',lost);
    const homePosition=()=>new THREE.Vector3(0,48,85*Math.max(1,1/camera.aspect));
    let sized=false;
    const resize=new ResizeObserver(()=>{const w=root.clientWidth,h=root.clientHeight;if(w&&h){renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();if(!sized){camera.position.copy(homePosition());sized=true;}}});resize.observe(root);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let prevSelection:string|null=null,prevReset=latest.current.reset,prevFocus=false;
    let target:THREE.Vector3|null=null,camTarget:THREE.Vector3|null=null,last=0;
    renderer.setAnimationLoop((time:number)=>{
      if(document.hidden || time-last<30)return;
      const delta=Math.min((time-last)/1000,.1);last=time;
      const p=latest.current,visible=new Set(p.layers),selected=p.selected;
      if(p.reset!==prevReset){prevReset=p.reset;target=new THREE.Vector3();camTarget=homePosition();}
      if(selected!==prevSelection||p.focus!==prevFocus){prevSelection=selected;prevFocus=p.focus;
        if(selected&&positions.has(selected)){target=positions.get(selected)!.clone();camTarget=target.clone().add(new THREE.Vector3(0,p.focus?12:18,p.focus?24:36));}
      }
      if(target&&camTarget){controls.target.lerp(target,reduced.matches?1:.07);camera.position.lerp(camTarget,reduced.matches?1:.07);if(camera.position.distanceTo(camTarget)<.05){target=null;camTarget=null;}}
      const adjacent=new Set<string>(selected?[selected]:[]);
      props.graph.edges.forEach(e=>{if(e.source===selected)adjacent.add(e.target);if(e.target===selected)adjacent.add(e.source);});
      meshes.forEach((mesh,i)=>{const n=props.graph.nodes[i],related=adjacent.has(n.id),show=visible.has(n.kind)&&(!p.focus||!selected||related);mesh.visible=show;glows[i].visible=show&&((n.kind!=='person'&&n.kind!=='pada')||n.id===selected);glows[i].material.opacity=related?.4:.16;
        labels[i].visible=show&&(n.id===selected||((n.kind==='rashi'||n.kind==='graha'||n.kind==='nakshatra')&&camera.position.distanceTo(mesh.position)<110));
        const labelHeight=2*camera.position.distanceTo(labels[i].position)*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*30/Math.max(root.clientHeight,1);
        labels[i].scale.set(labelHeight*512/96,labelHeight,1);
        mesh.scale.setScalar(n.size*(n.id===selected?1.6:1));
        mesh.updateMatrixWorld();
        instanceDummy.position.copy(mesh.position);instanceDummy.scale.setScalar(show&&(n.kind==='person'||n.kind==='pada')?mesh.scale.x:0);instanceDummy.updateMatrix();smallNodes.setMatrixAt(i,instanceDummy.matrix);
      });
      smallNodes.instanceMatrix.needsUpdate=true;
      edgeLines.forEach((line,i)=>{const e=props.graph.edges[i],connected=e.source===selected||e.target===selected;
        const a=nodeMap.get(e.source)!,b=nodeMap.get(e.target)!;
        line.visible=visible.has(a.kind)&&visible.has(b.kind)&&(!p.focus||!selected||connected);
        const mat=line.material as THREE.LineBasicMaterial;mat.opacity=connected?.95:selected?.06:.26;mat.color.set(connected?'#FBBF24':'#64748B');
      });
      // Render dynamic Yoga highlightArcs
      let arcGroup=scene.getObjectByName('yoga-highlight-arcs') as THREE.Group|undefined;
      const arcs=p.highlightArcs??[];
      const arcSig=arcs.map(a=>`${a.from}->${a.to}`).join('|');
      if(!arcGroup||arcGroup.userData.sig!==arcSig){
        if(arcGroup)scene.remove(arcGroup);
        arcGroup=new THREE.Group();arcGroup.name='yoga-highlight-arcs';arcGroup.userData.sig=arcSig;
        const orbGeo=new THREE.SphereGeometry(0.45,12,12);
        const orbMat=new THREE.MeshBasicMaterial({color:'#FFF2CC'});
        arcs.forEach(a=>{
          const s=positions.get(a.from),e=positions.get(a.to);if(!s||!e)return;
          const mid=s.clone().lerp(e,0.5);mid.y+=Math.max(e.distanceTo(s)*0.28,3);
          const curve=new THREE.QuadraticBezierCurve3(s,mid,e);
          const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)),new THREE.LineBasicMaterial({color:'#FBBF24',transparent:true,opacity:0.95}));
          arcGroup!.add(line);
          const orb=new THREE.Mesh(orbGeo,orbMat);orb.userData={curve};arcGroup!.add(orb);
        });
        scene.add(arcGroup);
      }
      if(arcGroup){
        const t=((time*0.0004)%1);
        arcGroup.children.forEach(c=>{const curve=c.userData?.curve as THREE.QuadraticBezierCurve3|undefined;if(curve)c.position.copy(curve.getPointAt(t));});
      }
      // Render Drishti Beams & Dual-Profession Aura Rings
      let ovGroup=scene.getObjectByName('cosmos-overlays') as THREE.Group|undefined;
      const beams=p.showDrishti?(p.drishtiBeams??[]):[];
      const cA=p.compareAIds??new Set<string>(),cB=p.compareBIds??new Set<string>();
      const ovSig=`${beams.length}:${cA.size}:${cB.size}:${beams.map(b=>b.from+b.to).join(',')}`;
      if(!ovGroup||ovGroup.userData.sig!==ovSig){
        if(ovGroup)scene.remove(ovGroup);
        ovGroup=new THREE.Group();ovGroup.name='cosmos-overlays';ovGroup.userData.sig=ovSig;
        beams.forEach(b=>{
          const s=positions.get(b.from),e=positions.get(b.to);if(!s||!e)return;
          const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([s,e]),new THREE.LineBasicMaterial({color:b.nature==='benefic'?'#34d399':'#fb7185',transparent:true,opacity:0.85}));
          ovGroup!.add(line);
        });
        const ringGeo=new THREE.RingGeometry(1.1,1.45,24);
        cA.forEach(id=>{const pos=positions.get(id);if(!pos)return;const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:'#fbbf24',side:THREE.DoubleSide,transparent:true,opacity:0.9}));m.position.copy(pos);m.rotation.x=Math.PI/2;ovGroup!.add(m);});
        cB.forEach(id=>{const pos=positions.get(id);if(!pos)return;const m=new THREE.Mesh(ringGeo,new THREE.MeshBasicMaterial({color:'#38bdf8',side:THREE.DoubleSide,transparent:true,opacity:0.9}));m.position.copy(pos);m.rotation.x=Math.PI/2;ovGroup!.add(m);});
        scene.add(ovGroup);
      }
      controls.autoRotate=p.rotating&&!target;controls.update(delta);camera.updateMatrixWorld();
      const occupied:{x:number;y:number;width:number}[]=[];
      labels.map((label,i)=>({label,n:props.graph.nodes[i]})).filter(x=>x.label.visible).sort((a,b)=>Number(b.n.id===selected)-Number(a.n.id===selected)).forEach(({label,n})=>{
        const pt=label.position.clone().project(camera),x=(pt.x+1)*root.clientWidth/2,y=(1-pt.y)*root.clientHeight/2,width=Math.min(150,Math.max(60,n.label.length*6));
        if(pt.z>1||pt.z< -1||occupied.some(b=>Math.abs(x-b.x)<(width+b.width)/2&&Math.abs(y-b.y)<27)){label.visible=false;return;}occupied.push({x,y,width});
      });
      renderer.render(scene,camera);
    });
    return ()=>{renderer.setAnimationLoop(null);resize.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointerup',pointerUp);renderer.domElement.removeEventListener('webglcontextlost',lost);
      scene.traverse(o=>{const obj=o as THREE.Mesh;if(obj.geometry)obj.geometry.dispose();if(obj.material){for(const m of Array.isArray(obj.material)?obj.material:[obj.material])m.dispose();}});
      meshes.forEach(m=>(m.material as THREE.Material).dispose());textures.forEach(t=>t.dispose());renderer.dispose();renderer.domElement.remove();};
  },[props.graph]);
  return <div ref={host} style={{position:'absolute',inset:0}}>{failed&&<div style={{position:'absolute',inset:0,display:'grid',placeContent:'center',padding:40,color:'#E2E8F0',background:'#050814'}}>3D is unavailable on this device. Use the Explore list to browse every node and connection.</div>}</div>;
}
