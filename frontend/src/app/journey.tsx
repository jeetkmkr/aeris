"use client";
import {Canvas,useFrame,useThree} from "@react-three/fiber";
import {useEffect,useRef} from "react";
import {Matrix4,MathUtils as M,PerspectiveCamera,PCFShadowMap} from "three";
import Room from "@/components/simulation/room/room";
function Move(){
 const matrix=useRef(new Matrix4());
 const invalidate=useThree(s=>s.invalidate), progress=useRef(0);
 useEffect(()=>{
   const refresh=()=>invalidate();
   window.addEventListener("scroll",refresh);
   refresh();
   return ()=>window.removeEventListener("scroll",refresh)
 },[invalidate]);
 useFrame(({camera,size},dt)=>{
   const c=camera as PerspectiveCamera,w=size.width,h=size.height;
   const goal=M.clamp(window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1);
   const v=matchMedia("(prefers-reduced-motion: reduce)").matches?goal:M.damp(progress.current,goal,7,Math.min(dt,.08));
   const t=progress.current=Math.abs(goal-v)<.0005?goal:v;
   if(t!==goal)invalidate();
   const intro=document.getElementById("intro")!;
   const fade=M.smoothstep(t,0,.26);
   intro.style.opacity=String(1-fade);
   intro.style.visibility=fade===1?"hidden":"visible";
   const u=M.smootherstep(t,0,1),a=w/h;
   const span=Math.max(9.8,7.2/a);
   const angle=.785*(1-u),d=16*Math.pow(.061,u);
   c.position.set(1.24*u+d*Math.sin(angle),d*.55-.32*u,-1.506*u+d*Math.cos(angle));
   c.lookAt(1.24*u,.09*u-.32*u*u,-1.506*u);
   c.fov=M.lerp(2*Math.atan(span/36)*180/Math.PI,Math.max(47,Math.atan(.41/a)*115),u);
   c.setViewOffset(w,h,0,-h*.175*(1-fade),w,h);
   const link=document.getElementById("lab-link");
   if(!link)return;
   link.hidden=t<.8;
   if(link.hidden)return;
   c.updateMatrixWorld();
   const m=matrix.current.makeScale(.615/984,-.35/560,1)
     .setPosition(.9325,-.055,-1.506)
     .premultiply(c.matrixWorldInverse).premultiply(c.projectionMatrix);
   const e=m.elements;
   for(const i of [0,4,8,12]){
     e[i]=(e[i]+e[i+3])*w/2;
     e[i+1]=(e[i+3]-e[i+1])*h/2;
     e[i+2]=0;
   }
   e[10]=1;
   link.style.transform="matrix3d("+e.join(",")+")";
 },-1);
 return null;
}
export default function Journey(){
return <div className="absolute inset-0">
<Canvas frameloop="demand" dpr={[1,1.5]} shadows={{type:PCFShadowMap}} camera={{near:.025,far:90}}>
<Room/><Move/>
</Canvas>
<style>{`
#lab-link{position:absolute;left:0;top:0;transform-origin:0 0;width:984px;height:560px;z-index:40;background:#030405;color:white;overflow:hidden;text-align:center;isolation:isolate}
#lab-link:not([hidden]){display:grid;place-content:center}
#lab-link:before,#lab-link:after{content:"";position:absolute;width:80%;height:58%;background:url(/images/aura-arc.webp) center/100% 100% no-repeat;z-index:-1;bottom:-5%;left:-15%;animation:ribbon 6s ease-in-out infinite alternate}
#lab-link:after{top:-7%;left:39%;rotate:180deg;animation-delay:-3s}
@keyframes ribbon{to{translate:6% 4%;opacity:.65}}
#lab-link b{display:inline-block;animation:drift 1.5s ease-in-out infinite alternate}
@keyframes drift{to{translate:10px}}
#lab-link:is(:hover,:focus-visible) span{color:white;text-shadow:0 0 24px #62ffbf}
@media(prefers-reduced-motion:reduce){#lab-link:before,#lab-link:after,#lab-link b{animation:none}}
`}</style>
<a hidden id="lab-link" href="/simulator?lab" onClick={e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 const a=e.currentTarget,box=a.parentElement!;
 if(!box.animate)return;
 e.preventDefault();
 if(box.getAnimations().length)return;
 box.animate([{transform:"scale(1)"},{transform:"scale(5)",opacity:0}],{duration:720,easing:"cubic-bezier(.6,0,.35,1)"}).onfinish=()=>location.assign(a.href)
}}>
<div style={{fontSize:54}}>Λ</div>
<div style={{fontSize:23,letterSpacing:18,paddingLeft:18}}>AERIS</div>
<div style={{fontSize:56,letterSpacing:-2,margin:"14px 0 22px"}}>Computer Lab</div>
<span style={{margin:"auto",fontSize:28,color:"#83ffce",borderBottom:"2px solid #83ffce",paddingBottom:6}}>Enter into the lab　<b>→</b></span>
</a>
</div>}
