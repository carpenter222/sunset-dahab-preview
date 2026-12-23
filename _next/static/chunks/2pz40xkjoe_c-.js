(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,55885,e=>{"use strict";let t,r=`
precision highp float;
uniform vec2 res;
uniform float time;
uniform vec3 cam; // x, y: pointer; z: how far the page has scrolled past the hero

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }

float fold(vec2 p){ float s=0., a=.6; for(int i=0;i<3;i++){ s+=a*(1.-abs(2.*noise(p)-1.)); p=p*2.1+9.7; a*=.48; } return s; }

vec3 sun(){ return normalize(vec3(res.x>res.y ? .30 : .10, .115, 1.)); }

vec3 sky(vec3 rd){
  float h=max(rd.y,0.), d=max(dot(rd,sun()),0.);
  vec3 c=mix(vec3(1.,.60,.33), vec3(.80,.40,.38), smoothstep(0.,.14,h));
  c=mix(c, vec3(.34,.27,.42), smoothstep(.10,.30,h));
  c=mix(c, vec3(.07,.13,.25), smoothstep(.24,.62,h));
  c+=vec3(1.,.55,.22)*(.30*pow(d,14.)+.45*pow(d,140.));
  return c;
}

// Long evening clouds, lit from below on the sun's side.
vec3 clouds(vec3 c, vec3 rd){
  if(rd.y<.02) return c;
  vec2 q=rd.xz/(rd.y+.12);
  float n=fbm(q*vec2(.45,1.5)+vec2(time*.012,3.));
  float m=smoothstep(.50,.78,n)*smoothstep(.02,.14,rd.y)*(1.-smoothstep(.45,.75,rd.y));
  float d=max(dot(rd,sun()),0.);
  return mix(c, mix(vec3(.42,.28,.40), vec3(1.,.62,.40), pow(d,5.)), m*.75);
}

// One mountain range standing at depth z. Closer ranges only frame the sides.
vec3 range(vec3 c, vec3 ro, vec3 rd, float z, float gap, float high, float seed, float haze){
  float t=(z-ro.z)/rd.z; if(t<=0.) return c;
  vec3 p=ro+rd*t;
  float x=p.x/z;
  float side=smoothstep(gap,gap+.55,abs(x-.12));
  float r=fbm(vec2(p.x*3.2/z+seed,seed));
  float peak=1.-abs(2.*noise(vec2(p.x*7./z+seed*3.,2.))-1.);
  float h=z*high*side*(.35+.9*r+.22*peak);
  float w=1.6*t/res.y;
  float m=smoothstep(h+w,h-w,p.y)*step(.001,side);
  if(m<=0.) return c;
  // Rock faces: slope of a folded noise, brighter where it turns to the sun.
  vec2 q=vec2(p.x+p.y*.7,p.y*.8)*17./z+seed;
  q+=.35*noise(q*1.7);
  float a=fold(q), b=fold(q+vec2(.09*sign(sun().x*z-p.x),.05));
  float lit=clamp(.46+(a-b)*3.4,0.,1.);
  vec3 rock=mix(vec3(.10,.085,.15), vec3(.74,.34,.25), lit*(.55+.45*smoothstep(0.,h+.01,p.y)));
  vec3 air=mix(vec3(.55,.33,.38), vec3(1.,.60,.38), pow(max(dot(rd,sun()),0.),10.));
  return mix(c, mix(rock,air,haze), m);
}

// A felucca: hull, mast and one tall sail, turned slightly by the swell.
// soft is 1 for its reflection: blurred edges, and no mast, which would show as a hair on the water.
vec3 boat(vec3 c, vec3 ro, vec3 rd, float soft){
  float z=30., t=(z-ro.z)/rd.z; if(t<=0.) return c;
  vec3 p=ro+rd*t;
  vec2 q=p.xy-vec2(res.x>res.y ? -7.6 : -2.2, .02+.06*sin(time*.9));
  float s=.045*sin(time*.7); q=mat2(cos(s),-sin(s),sin(s),cos(s))*q;
  if(abs(q.x)>2.6||q.y>5.||q.y<-.6) return c;
  float w=1.5*t/res.y+soft*.25;
  float curve=.30+.10*q.x*q.x;
  float hull=smoothstep(w,-w,max(q.y-curve,max(-q.y-.12,abs(q.x)-1.35-q.y*.75)));
  float mast=smoothstep(w,-w,max(abs(q.x+.1)-.035,max(q.y-4.1,-q.y)));
  float belly=.18*sin(clamp((q.y-.6)/3.7,0.,1.)*3.14);
  float sail=smoothstep(w,-w,max(-(q.x+.02),max(.62-q.y,q.x-(1.75+belly)*(1.-(q.y-.6)/3.75))));
  c=mix(c, mix(vec3(.93,.62,.45),vec3(1.,.86,.68),clamp(q.x*.6+q.y*.1,0.,1.)), sail);
  c=mix(c, vec3(.16,.10,.12), max(hull,mast*(1.-soft)));
  return c;
}

// What the water mirrors: outlines only, because ripples hide the rock detail.
vec3 mirror(vec3 c, vec3 ro, vec3 rd){
  float x=rd.x/rd.z+ro.x/90.;
  float h=.115*smoothstep(.05,.85,abs(x-.12))*(.55+.6*noise(vec2(x*4.,4.)));
  float m=smoothstep(h+.012,h-.012,rd.y/rd.z)*step(0.,rd.z);
  return boat(mix(c,vec3(.50,.28,.27),m),ro,rd,1.);
}

float swell(vec2 p){
  float a=time*.55;
  return .11*sin(p.x*.55+p.y*.95+a*1.6)+.07*sin(-p.x*.9+p.y*1.7+a*2.1)+.16*noise(p*.9+vec2(a*.5,-a*.7))+.07*noise(p*2.3-vec2(a*.8,a*.4));
}

void main(){
  vec2 uv=(gl_FragCoord.xy*2.-res)/res.y;
  float tall=step(res.x,res.y);
  vec3 ro=vec3(cam.x*2.2, 1.75+cam.y*.55+cam.z*2.2, 0.);
  vec3 rd=normalize(vec3(uv.x+cam.x*-.05, uv.y-mix(.12,.47,tall)-cam.z*.35, mix(1.75,2.0,tall)));
  // Find where the ray meets the water, then colour sky and reflection with the same code.
  bool sea=rd.y<-.0008;
  float t=1e5; vec3 p=ro, n=vec3(0,1,0), dir=rd; float h=0.;
  if(sea){
    // Meet the moving surface, not a flat plane, so near swells have real height.
    t=-ro.y/rd.y;
    for(int i=0;i<2;i++) t=(swell((ro+rd*t).xz)*exp(-t*.035)-ro.y)/rd.y;
    p=ro+rd*t;
    float e=.02+t*.004, k=exp(-t*.016);
    h=swell(p.xz);
    vec2 g=vec2(swell(p.xz+vec2(e,0))-h, swell(p.xz+vec2(0,e))-h)/e;
    vec2 u=p.xz*4.5+vec2(time*.7,-time*.5);
    g+=.4*k*(vec2(noise(u),noise(u+31.7))-.5);
    n=normalize(vec3(-g.x*k*.8,1.,-g.y*k*.8));
    dir=reflect(rd,n); dir.y=.5*(dir.y+sqrt(dir.y*dir.y+.012)); dir=normalize(dir);
  }
  float s=max(dot(dir,sun()),0.);
  vec3 c=clouds(sky(dir),dir);
  c=mix(c,vec3(1.,.95,.78),smoothstep(.99925,.99950,s));
  if(sea){
    c=mirror(c,p,dir);
    float f=.03+.97*pow(1.-max(dot(n,-rd),0.),5.);
    vec3 deep=mix(vec3(.012,.13,.17),vec3(.03,.30,.33),clamp(.5+h*1.6,0.,1.)*exp(-t*.06));
    c=mix(deep, c, clamp(f*1.05,0.,1.));
    c+=vec3(1.,.66,.34)*(pow(s,420.)*1.6+pow(s,40.)*.16);
    vec3 air=mix(vec3(.62,.37,.38), vec3(1.,.66,.40), pow(max(dot(rd,sun()),0.),24.));
    c=mix(c, air, .7*smoothstep(60.,700.,t));
  }
  // Ranges stand in the water, so each hides the sea behind it. Far to near.
  for(int i=0;i<3;i++){
    vec4 a=i==0?vec4(150.,.02,.105,4.7):i==1?vec4(95.,.20,.150,9.2):vec4(58.,.44,.210,2.3);
    if(t>a.x) c=range(c,ro,rd,a.x,a.y,a.z,a.w,i==0?.66:i==1?.40:.16);
  }
  c=boat(c,ro,rd,0.);
  c=c*(1.-.10*dot(uv*.45,uv*.45));
  c=pow(clamp(c,0.,1.),vec3(.94));
  c+=(hash(gl_FragCoord.xy+fract(time))-.5)/160.;
  gl_FragColor=vec4(c,1.);
}`;async function a(e,t,a){let o=e.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,stencil:!1,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!o)return;let i=o.createProgram();for(let[e,t]of[[o.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"],[o.FRAGMENT_SHADER,r]]){let r=o.createShader(e);if(!r)return;o.shaderSource(r,t),o.compileShader(r),o.attachShader(i,r)}o.bindAttribLocation(i,0,"a"),o.linkProgram(i);let s=o.getExtension("KHR_parallel_shader_compile");for(;s&&!o.getProgramParameter(i,s.COMPLETION_STATUS_KHR);)if(await new Promise(e=>setTimeout(e,60)),o.isContextLost())return;if(!o.getProgramParameter(i,o.LINK_STATUS))return;o.useProgram(i),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0);let c=o.getUniformLocation(i,"res"),l=o.getUniformLocation(i,"time"),n=o.getUniformLocation(i,"cam"),m=t.phone?33e4:9e5,f={x:0,y:0,z:0},h=0,d=0,p=()=>{o.uniform2f(c,e.width,e.height),o.uniform1f(l,h),o.uniform3f(n,f.x,f.y,f.z),o.drawArrays(o.TRIANGLES,0,3)},v=()=>{let r=Math.min(t.ratio,Math.sqrt(m/Math.max(1,t.width*t.height))),a=Math.max(1,Math.round(t.width*r)),i=Math.max(1,Math.round(t.height*r));(a!==e.width||i!==e.height)&&(e.width=a,e.height=i,o.viewport(0,0,a,i),d&&p())},x=0,u=!1,y=0,g=0,w=e=>{x=requestAnimationFrame(w);let r=e-y;if(r<30)return;if(y=e,h+=Math.min(r,100)/1e3,(g=d>5&&r>48&&r<400?g+1:Math.max(0,g-1))>12){if(g=0,m<9e4)return z("still");m*=.55,v()}let o=t.phone?.55*Math.sin(.22*h):0;f.x+=(t.x+o-f.x)*.05,f.y+=(t.y-f.y)*.05,f.z+=(t.scroll-f.z)*.18,p(),0==d++&&a("live")},b=()=>{cancelAnimationFrame(x),x=0},z=e=>{u=!0,b(),a(e)};e.addEventListener("webglcontextlost",()=>z("off"));let q=()=>{if(u)return;v();let e=t.visible&&!t.paused;e&&!x&&(y=0,x=requestAnimationFrame(w)),e||b()};return q(),q}let o={width:0,height:0,ratio:1,phone:!1,x:0,y:0,scroll:0,visible:!1,paused:!1};onmessage=async({data:{canvas:e,...r}})=>{Object.assign(o,r),e?t=await a(e,o,e=>postMessage(e)):t?.()},e.s([],55885)}]);