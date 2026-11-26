/* Fragment shader for the Tashena hero (GLSL ES 1.00, WebGL1). Approved version; edit with care. */
const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec2 uPointer;
uniform vec2 uVel;
uniform float uPresence;
uniform float uClick;
uniform vec2 uClickPos;
uniform vec2 uCenter;
uniform float uZoom;
uniform vec3 uWave;
uniform float uFrom;
uniform float uTo;
uniform float uWaveAmp;
uniform vec4 uTrail[14];

float TH;

const vec3 C_PEARL=vec3(.965,.953,.992);
const vec3 C_BLUSH=vec3(.984,.78,.973);
const vec3 C_VIOLET=vec3(.494,.451,.953);
const vec3 C_LAV=vec3(.76,.73,.99);
const vec3 C_LILAC=vec3(.86,.8,1.);
const vec3 C_ICE=vec3(.72,.92,.97);
const vec3 C_MINT=vec3(.82,.96,.9);
const vec3 C_PEACH=vec3(.99,.87,.83);

mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float sdTorus(vec3 p,vec2 t){return length(vec2(length(p.xz)-t.x,p.y))-t.y;}
vec2 opU(vec2 a,vec2 b){return a.x<b.x?a:b;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}

vec3 iri(float x){
  x=fract(x)*6.;
  float f=fract(x);f=f*f*(3.-2.*f);
  if(x<1.) return mix(C_BLUSH,C_LAV,f);
  if(x<2.) return mix(C_LAV,C_ICE,f);
  if(x<3.) return mix(C_ICE,C_MINT,f);
  if(x<4.) return mix(C_MINT,C_LILAC,f);
  if(x<5.) return mix(C_LILAC,C_PEACH,f);
  return mix(C_PEACH,C_BLUSH,f);
}
float blob(vec2 uv,vec2 c,float k){vec2 d=uv-c;return exp(-k*dot(d,d));}
vec3 oil(float x){vec3 c=.5+.5*cos(6.2832*(x+vec3(0.,.33,.67)));return pow(c,vec3(1.35));}
/* muted oil-on-asphalt ramp: indigo violet, steel blue, teal, olive gold, dusty rose */
const vec3 O1=vec3(.27,.25,.52);
const vec3 O2=vec3(.24,.42,.62);
const vec3 O3=vec3(.24,.52,.5);
const vec3 O4=vec3(.56,.56,.3);
const vec3 O5=vec3(.52,.3,.44);
vec3 oilRamp(float x){
  x=fract(x)*5.;
  float f=fract(x);f=f*f*(3.-2.*f);
  if(x<1.) return mix(O1,O2,f);
  if(x<2.) return mix(O2,O3,f);
  if(x<3.) return mix(O3,O4,f);
  if(x<4.) return mix(O4,O5,f);
  return mix(O5,O1,f);
}
float vnoise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
}

/* dark mode: oil-slick drape. Height field of soft folds that lift toward the cursor,
   get dragged by its motion and ripple from clicks. */
float drape(vec2 uv){
  float t=uTime*.04;
  vec2 dp=uv-uPointer;
  float fall=exp(-dot(dp,dp)*7.)*uPresence;
  vec2 q=uv+dp*fall*.18+vec2(-dp.y,dp.x)*fall*clamp(length(uVel),0.,2.)*.3-uVel*fall*.05;
  vec2 cp=uv-uClickPos; float cr=length(cp);
  q+=cp/(cr+.001)*.03*sin(cr*26.-uClick*9.)*exp(-uClick*1.6)*exp(-cr*2.)*step(0.,uClick);
  vec2 w=q*1.15;
  w+=.55*vec2(sin(w.y*1.4+t*3.),cos(w.x*1.2-t*2.2));
  w+=.3*vec2(sin(w.y*2.9-t*2.4+1.3),cos(w.x*2.5+t*1.8));
  float h=sin(w.x*2.+w.y*1.2)*.6+sin(-w.x*1.3+w.y*3.1+t*1.5)*.3+sin(w.x*4.7+w.y*.9-t)*.1;
  return h+fall*.25;
}
vec3 bgOil(vec2 uv){
  float h=drape(uv);
  float e=.006;
  float hx=drape(uv+vec2(e,0.))-h, hy=drape(uv+vec2(0.,e))-h;
  /* asphalt grit: two octaves of value noise, used as texture and as a bump */
  vec2 gp=uv*240.;
  float g1=vnoise(gp), g2=vnoise(gp*.37+7.1);
  const float GS=.35;
  float grit=mix(.5,g1*.6+g2*.4,GS);
  float gx=vnoise(gp+vec2(.6,0.))-g1, gy=vnoise(gp+vec2(0.,.6))-g1;
  vec3 n=normalize(vec3(-hx/e*.07-gx*.9*GS,-hy/e*.07-gy*.9*GS,1.));
  vec3 v=vec3(0.,0.,1.);
  vec3 L1=normalize(vec3(-.45,.55,.7));
  vec3 Lc=normalize(vec3((uPointer-uv)*1.4,.45));
  float s1=pow(max(dot(reflect(-L1,n),v),0.),10.);
  float s2=pow(max(dot(reflect(-Lc,n),v),0.),8.)*uPresence;
  /* oil film: broad soft bands, patchy coverage so some asphalt stays bare */
  float t=uTime*.03;
  vec2 q=uv*1.3+vec2(sin(uv.y*1.7+t*2.),cos(uv.x*1.4-t*1.6))*.35;
  float thick=h*.55+vnoise(q*1.6)*1.1+t*.4+dot(uPointer,vec2(.25,.18));
  float cov=smoothstep(.22,.72,vnoise(q*1.1+3.7));
  vec3 film=oilRamp(thick);
  float tex=.55+.9*grit;
  vec3 c=vec3(.022,.025,.03)+vec3(.02)*grit;
  c+=film*cov*tex*(.32+.75*s1+.7*s2);
  c+=film*(1.-cov)*tex*.07;
  c+=vec3(.5,.55,.56)*pow(grit,5.)*(s1+s2)*.5*GS;
  float gh=hash(floor(uv*420.));
  c+=step(.985,gh)*(.5+.5*sin(uTime*2.+gh*40.))*(s1+s2*1.2)*.35*vec3(.85,.9,.9)*GS;
  return c;
}
/* Holographic silk film. Folds bend away from the cursor, get dragged by its motion,
   ripple out from clicks, and the foil sheen shifts with cursor position like tilting foil. */
void silk(vec2 uv,out vec3 ic,out float band,out float crease,out float fine,out float fall){
  float t=uTime*.045;
  vec2 dp=uv-uPointer;
  fall=exp(-dot(dp,dp)*7.)*uPresence;
  vec2 q=uv;
  q+=dp*fall*.22;
  q+=vec2(-dp.y,dp.x)*fall*clamp(length(uVel),0.,2.)*.35;
  q-=uVel*fall*.06;
  vec2 cp=uv-uClickPos;
  float cr=length(cp);
  q+=cp/(cr+.001)*.03*sin(cr*26.-uClick*9.)*exp(-uClick*1.6)*exp(-cr*2.)*step(0.,uClick);
  vec2 w=q*1.45;
  w+=.5*vec2(sin(w.y*1.6+t*3.),cos(w.x*1.3-t*2.2));
  w+=.28*vec2(sin(w.y*3.2-t*2.4+1.3),cos(w.x*2.7+t*1.8));
  w+=.12*vec2(sin(w.y*6.1+t*3.1),cos(w.x*5.3-t*2.6));
  float f=sin(w.x*2.1+w.y*1.25);
  band=.5+.5*f;
  crease=pow(1.-abs(f),7.);
  fine=pow(1.-abs(sin(w.x*7.3-w.y*4.1+t*2.)),14.);
  ic=iri(band*1.1+w.x*.12+dot(uPointer,vec2(.55,.35))*.9+t*.6);
}

vec3 bgLight(vec2 uv){
  float t=uTime*.05;
  vec3 c=mix(vec3(.925,.915,.99),vec3(.985,.905,.965),smoothstep(.6,-.6,uv.y));
  c=mix(c,C_ICE,.55*blob(uv,vec2(-.95+.2*sin(t*3.),.38+.1*cos(t*2.)),3.));
  c=mix(c,C_PEACH,.45*blob(uv,vec2(.9+.15*cos(t*2.3),-.38+.08*sin(t*1.9)),3.5));
  c=mix(c,C_LAV,.5*blob(uv,vec2(.35*sin(t*1.7),.58),2.6));
  c=mix(c,C_MINT,.3*blob(uv,vec2(-.62+.1*cos(t*1.3),-.52+.1*sin(t*2.)),4.));
  c=mix(c,C_BLUSH,.3*blob(uv,vec2(.55+.1*sin(t*1.1),.45),5.));
  return c;
}
vec3 bgDark(vec2 uv){
  float t=uTime*.05;
  vec3 c=mix(vec3(.025,.035,.12),vec3(.065,.065,.21),smoothstep(.7,-.7,uv.y));
  c+=vec3(.2,.17,.52)*.5*blob(uv,vec2(.4*sin(t*1.5),.08),2.4);
  c+=vec3(.3,.13,.38)*.3*blob(uv,vec2(.92+.1*cos(t*2.),-.45),3.);
  c+=vec3(.08,.24,.42)*.32*blob(uv,vec2(-.95+.12*sin(t*1.7),.42),3.);
  c+=vec3(.06,.2,.24)*.2*blob(uv,vec2(-.5,-.6+.1*cos(t)),4.);
  return c;
}
vec3 bg(vec2 uv){
  if(TH>.999) return bgOil(uv);
  vec3 ic; float band,crease,fine,fall;
  silk(uv,ic,band,crease,fine,fall);
  vec2 oc=uv-uCenter;
  float clear=mix(.55,1.,smoothstep(.12,.5,length(oc)*(uZoom/4.4)));
  vec3 l=bgLight(uv);
  l=mix(l,ic,(.16+.2*band)*clear);
  l=mix(l,C_VIOLET,.07*(1.-band)*clear);
  l+=vec3(1.)*crease*.22*clear+ic*fine*.12*clear;
  l+=(vec3(1.)*.10+ic*.18)*fall+vec3(1.)*crease*fall*.35;
  if(TH<.001) return l;
  vec3 d=bgOil(uv);
  return mix(l,d,TH);
}

vec3 env(vec3 r){
  vec3 lo=mix(vec3(.86,.82,.96),vec3(.03,.035,.045),TH);
  vec3 hi=mix(vec3(1.,.99,1.),vec3(.46,.52,.56),TH);
  vec3 c=mix(lo,hi,smoothstep(-.3,.8,r.y));
  float sb=pow(max(dot(r,normalize(vec3(-.5,.75,.45))),0.),30.);
  c+=sb*mix(vec3(1.25),vec3(1.05,1.1,1.1),TH);
  float rim=pow(max(dot(r,normalize(vec3(.8,-.2,.3))),0.),6.);
  c+=rim*mix(C_BLUSH*.45,vec3(.3,.52,.52)*.7,TH);
  float lf=pow(max(dot(r,normalize(vec3(-.9,-.3,.2))),0.),5.);
  c+=lf*mix(C_ICE*.45,vec3(.38,.32,.48)*.5,TH);
  return c;
}

vec3 bubble(vec3 p,vec3 n,vec3 rd,float ndv,vec3 behind){
  vec3 r=reflect(rd,n);
  /* marbled film thickness: swirls that drift, thinner toward the top as the film drains */
  float t=uTime*.22;
  vec3 q=p*2.3;
  q.xy+=.45*vec2(sin(q.y*2.1+t),cos(q.x*1.8-t*1.3));
  q.yz+=.3*vec2(sin(q.z*3.3-t*.8),cos(q.y*2.7+t));
  q.xz+=.2*vec2(sin(q.z*5.1+t*1.6),cos(q.x*4.7-t));
  float sw=sin(q.x*3.+sin(q.y*4.+t)*1.5)+sin(q.y*5.-q.z*2.+t*1.4)*.6+sin(q.z*7.+q.x*3.)*.3;
  float thick=.55+.22*sw-p.y*.18;
  vec3 film=oil(thick*2.4);
  float Fr=.04+.96*pow(1.-ndv,5.);
  /* bright sky above, dark ground below: colour shows where the film reflects the sky */
  float sky=smoothstep(-.05,.65,r.y)*(.55+.45*smoothstep(-.6,.4,r.z));
  float key=pow(max(dot(r,normalize(vec3(-.5,.75,.45))),0.),70.);
  float curs=pow(max(dot(r,normalize(vec3(uPointer*1.5,1.))),0.),30.)*uPresence;
  vec3 c=behind*.9;
  c+=film*sky*(.28+.72*Fr)*.95;
  c+=film*curs*.35;
  c+=vec3(.92,.95,.96)*pow(1.-ndv,7.)*.55;
  c+=vec3(1.)*(key*1.4+curs*.4);
  return c;
}

vec3 freePearl(int i,float t){
  float fi=float(i);
  return vec3(cos(t*.15+fi*2.1)*1.85,sin(t*.2+fi*1.7)*.85,sin(t*.15+fi*2.1)*.6);
}

vec2 map(vec3 p){
  float t=uTime;
  p.yz*=rot(uMouse.y*.22);
  p.xz*=rot(-uMouse.x*.32);
  float rip=.045*exp(-2.2*uClick)*sin(9.*length(p)-11.*uClick)*step(0.,uClick);
  vec3 mp=vec3(uMouse.x*1.1,uMouse.y*1.1,.9);
  float bul=.08*exp(-2.5*dot(p-mp,p-mp))*uPresence;
  float d=length(p)-.7;
  d+=.035*sin(2.6*p.x+t)*sin(2.4*p.y+t*1.2)*sin(2.2*p.z+t*.8);
  d+=.012*sin(7.*p.y+t*1.7+3.*sin(2.*p.x));
  for(int i=0;i<5;i++){
    float fi=float(i);
    float a=t*(.28+.06*fi)+fi*1.257;
    float rad=.95+.4*sin(t*.23+fi*1.7);
    vec3 c=vec3(cos(a)*rad,sin(t*.31+fi*2.3)*.48,sin(a)*rad*.8);
    float r=.13+.06*mod(fi,2.)+.03*sin(t+fi);
    d=smin(d,length(p-c)-r,.4);
  }
  d+=rip-bul;
  vec2 res=vec2(d*.85,1.);
  for(int i=0;i<3;i++){
    float fi=float(i);
    res=opU(res,vec2(length(p-freePearl(i,t))-(.045+.015*fi),3.));
  }
  vec3 r1=p; r1.xy*=rot(-.38); r1.yz*=rot(1.15+.06*sin(t*.3));
  res=opU(res,vec2(sdTorus(r1,vec2(1.62,.013)),2.));
  vec3 r2=p; r2.xy*=rot(.5); r2.yz*=rot(1.42+.05*sin(t*.21));
  res=opU(res,vec2(sdTorus(r2,vec2(1.98,.0075)),2.));
  for(int i=0;i<2;i++){
    float fi=float(i); float a=t*(.18+.05*fi)+fi*3.14;
    res=opU(res,vec2(length(r2-vec3(1.98*cos(a),0.,1.98*sin(a)))-.03,3.));
  }
  return res;
}

vec3 nrm(vec3 p){
  vec2 e=vec2(.0015,-.0015);
  return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);
}

/* object space -> screen uv (inverse of the cursor tilt in map) */
vec2 toScreen(vec3 c,out float z){
  c.xz*=rot(uMouse.x*.32);
  c.yz*=rot(-uMouse.y*.22);
  z=c.z;
  return c.xy*1.7/(uZoom-c.z)+uCenter;
}
float star(vec2 d,float s){
  d/=s;
  float core=exp(-dot(d,d)*90.);
  float arms=exp(-abs(d.x)*4.)*exp(-abs(d.y)*90.)+exp(-abs(d.y)*4.)*exp(-abs(d.x)*90.);
  return core+arms*.75;
}

void main(){
  vec2 uv0=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float dw=length(uv0-uWave.xy);
  TH=mix(uFrom,uTo,1.-smoothstep(uWave.z-.06,uWave.z+.06,dw));
  vec2 uv=uv0-uCenter;
  vec3 ro=vec3(0.,0.,uZoom);
  vec3 rd=normalize(vec3(uv,-1.7));
  vec3 col=bg(uv0);
  float zs=uZoom/4.4;
  float hal=exp(-3.2*dot(uv,uv)*zs*zs);
  col=mix(col,C_PEARL,.3*hal*(1.-TH));
  col+=vec3(.06,.08,.09)*.4*hal*TH;

  float b=dot(ro,rd); float cc=dot(ro,ro)-2.3*2.3; float h=b*b-cc;
  if(h>0.){
    float sh=sqrt(h);
    float t=max(-b-sh,0.); float tmax=-b+sh;
    float id=0.;
    for(int i=0;i<130;i++){
      vec2 m=map(ro+rd*t);
      if(m.x<.001){id=m.y;break;}
      t+=m.x; if(t>tmax) break;
    }
    if(id>.5){
      vec3 p=ro+rd*t; vec3 n=nrm(p);
      float ndv=clamp(dot(n,-rd),0.,1.);
      float F=.04+.96*pow(1.-ndv,5.);
      float Fs=pow(1.-ndv,2.);
      vec3 r=reflect(rd,n);
      vec3 refl=env(r);
      float film=Fs*1.1+dot(n,vec3(.3,.6,.2))*.45+p.y*.15+uTime*.025;
      vec3 ir=iri(film);
      ir=mix(ir,oilRamp(film*1.2)*1.15+.05,TH);
      vec3 Ld=normalize(vec3(-.5,.75,.45));
      float spec=pow(max(dot(r,Ld),0.),90.);
      float spec2=pow(max(dot(r,normalize(vec3(.6,.3,.6))),0.),40.)*.4;
      vec3 sc=mix(vec3(1.),vec3(.9,.95,.95),TH);
      if(id<1.5){
        vec3 rf=refract(rd,n,.7);
        vec3 tr=bg(uv0+rf.xy*.28-n.xy*.12);
        tr=mix(tr,tr*ir*1.25,.55);
        vec3 milk=mix(C_PEARL,ir,.5)*mix(.97,.42,TH);
        tr=mix(tr,milk,.22);
        /* iridescent threads suspended inside the glass */
        vec3 ip=p+rf*.35;
        float th1=sin(dot(ip,vec3(5.,3.7,2.9))+uTime*.45+2.5*sin(ip.y*3.1+uTime*.3));
        float th2=sin(dot(ip,vec3(-3.3,6.1,1.7))-uTime*.38+2.*sin(ip.x*2.7));
        float threads=pow(1.-abs(th1),18.)*.7+pow(1.-abs(th2),24.)*.5;
        tr+=iri(film+.35+ip.y*.2)*threads*mix(.35,.55,TH)*(1.-Fs);
        col=mix(tr,refl*mix(vec3(1.),ir,.6),clamp(F+Fs*.35,0.,1.));
        col+=ir*Fs*mix(.22,.45,TH);
        col+=(spec*1.4+spec2)*sc;
        col+=TH*vec3(.45,.62,.64)*pow(1.-ndv,3.)*.35;
        col=mix(col,C_VIOLET*.95,(1.-TH)*pow(1.-ndv,4.)*.4);
        col*=mix(1.,.86+.14*smoothstep(-.6,.6,n.y),1.-TH);
        if(TH>.001) col=mix(col,bubble(p,n,rd,ndv,bg(uv0+n.xy*.018)),TH);
      } else if(id<2.5){
        vec3 tr=bg(uv0+n.xy*.04);
        col=mix(tr,refl*mix(vec3(1.),ir,.5),.45+.5*Fs);
        col+=spec*1.6*sc+ir*.18;
        col=mix(col,C_VIOLET,(1.-TH)*.18);
        col+=TH*vec3(.4,.55,.58)*.16;
      } else {
        float dif=clamp(dot(n,Ld)*.5+.5,0.,1.);
        vec3 base=mix(C_PEARL,ir,.35+.3*Fs);
        base*=mix(.74,1.04,dif);
        base=mix(base,base*vec3(.6,.64,.68),TH*.5);
        col=base+refl*.15*Fs+(spec*1.2+spec2)*sc;
        col+=TH*vec3(.4,.55,.58)*pow(1.-ndv,3.)*.3;
        if(TH>.001) col=mix(col,bubble(p,n,rd,ndv,bg(uv0+n.xy*.018)),TH);
      }
    }
  }

  /* star glints on the free pearls and on the body's key highlight */
  vec3 glintC=mix(vec3(1.),vec3(.9,.95,.95),TH);
  for(int i=0;i<3;i++){
    float fi=float(i); float z;
    vec2 sp=toScreen(freePearl(i,uTime),z);
    float tw=pow(max(sin(uTime*(.9+.23*fi)+fi*2.4),0.),6.);
    float g=star(uv0-sp,.05/zs*(1.-.15*fi))*tw*step(-.2,z);
    col=mix(col,glintC,clamp(g,0.,1.)*mix(.75,.9,TH));
  }
  {
    float z;
    vec2 sp=toScreen(normalize(vec3(-.42,.62,.75))*.68,z);
    float tw=pow(max(sin(uTime*.55+1.),0.),10.);
    col=mix(col,glintC,clamp(star(uv0-sp,.085/zs),0.,1.)*tw*.9);
  }

  /* cursor sparkle trail */
  for(int i=0;i<14;i++){
    vec4 tr=uTrail[i];
    float age=uTime-tr.z;
    if(age<0.||age>1.1) continue;
    float life=1.-age/1.1;
    vec2 sp=tr.xy+vec2(sin(tr.w*40.)*.02,-.035)*age;
    float s=tr.w*(.7+.3*sin(age*14.+tr.w*30.))*life;
    float g=star(uv0-sp,s)*life;
    vec3 sc=mix(iri(tr.w*9.+age*.6),oilRamp(tr.w*9.+age*.6)*1.5,TH);
    col=mix(col,mix(C_VIOLET*.9,sc,.25),clamp(g,0.,1.)*(1.-TH)*.85);
    col+=sc*g*TH*1.1;
  }

  float ring=exp(-pow((dw-uWave.z)/.035,2.));
  col+=iri(dw*1.5+uTime*.2)*ring*.6*uWaveAmp;
  col*=1.-.14*dot(uv0*.7,uv0*.7)*TH;
  col+=(hash(gl_FragCoord.xy+fract(uTime*7.)*91.)-.5)*.034;
  gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;

export default FRAG;
