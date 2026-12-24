// GLSL for the car, the garage and the finishing pass
export const NM = {}; // material name -> id, filled from the model file
const TONE = `
uniform vec2 uLook;
vec3 agx(vec3 v){ const mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
 v=m*max(v,0.); v=clamp((log2(max(v,1e-8))+12.47393)/16.5,0.,1.); vec3 a=v*v,b=a*a; v=15.5*b*a-40.14*b*v+31.96*b-6.868*a*v+.4298*a+.1191*v-.00232; v=pow(max(v,0.),vec3(uLook.x)); float l=dot(v,vec3(.2126,.7152,.0722)); v=l+uLook.y*(v-l);
 const mat3 n=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(n*v,0.,1.); }
uniform float uExp; uniform int uOut;
vec4 give(vec3 c,float a){ return uOut==1?vec4(sqrt(clamp(c*uExp,0.,4.)/4.),a):vec4(agx(c*uExp),a); }`;
const LU = `
uniform vec3 uSH[9]; uniform vec3 uEnvK; uniform vec3 uFill; uniform int uLn; uniform vec4 uLc[5],uLu[5],uLv[5]; uniform vec3 uLe[5]; uniform vec4 uSgn; uniform vec3 uSgc; uniform vec3 uEye; uniform float uFlm;
vec3 fire(vec3 P,vec3 N){ if(uFlm<=0.) return vec3(0.); vec3 q=vec3(clamp(P.x,-.4,.4),.32,-2.35)-P; float r=dot(q,q)+.10; return vec3(1.,.44,.12)*uFlm*(max(dot(N,q*inversesqrt(r))*.8+.2,0.)/r); }
vec3 irr(vec3 n){ return max(uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*(n.x*n.y)+uSH[5]*(n.y*n.z)+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*(n.x*n.z)+uSH[8]*(n.x*n.x-n.y*n.y),0.)*uEnvK+uFill*(.8+.2*n.y); }
vec3 dl(vec3 P,vec3 N){ vec3 c=vec3(0.); for(int i=0;i<uLn;i++){ vec3 o=P-uLc[i].xyz,q=uLu[i].xyz*(clamp(dot(o,uLu[i].xyz),-uLu[i].w,uLu[i].w)*.8)+uLv[i].xyz*(clamp(dot(o,uLv[i].xyz),-uLv[i].w,uLv[i].w)*.8)-o; float r=dot(q,q)+.15; vec3 l=q*inversesqrt(r); float e=abs(dot(l,cross(uLu[i].xyz,uLv[i].xyz))); c+=uLe[i]*(max(dot(N,l)*.92+.08,0.)*e*uLu[i].w*uLv[i].w*1.27/r); }
 if(uSgn.w>0.){ vec3 q=vec3(clamp(P.x,-uSgn.y*.7,uSgn.y*.7),uSgn.z,uSgn.x)-P; float r=dot(q,q)+.4; vec3 l=q*inversesqrt(r); c+=uSgc*uSgn.w*(max(dot(N,l)*.9+.1,0.)*max(-l.z,.0)*uSgn.y*uSgn.y*.10/r); } return c; }`;
export const LIGHT = TONE + LU + `
uniform samplerCube uEnv; uniform vec3 uSunD,uSunC; uniform sampler2D uSign; uniform vec3 uGnd; uniform sampler2D uGao;
uniform vec4 uRun; // travel (m), side reflection strength, tunnel lamps, tree height
uniform sampler2D uSide;
vec3 envL(vec3 d,float l){ vec3 e=textureLod(uEnv,d,l).rgb; return e*e*(4.*uEnvK)+uFill*(.75+.35*d.y); }
float gao(vec2 p){ return texture(uGao,vec2((p.x+2.6)/5.2,(3.6-p.y)/7.2)).r; }
// strip lights mirrored in the surface: x = crisp, second result = wide sheen
void rects(vec3 P,vec3 R,float s,float s2,out vec3 A,out vec3 B){ A=vec3(0.); B=vec3(0.); for(int i=0;i<uLn;i++){ vec3 n=cross(uLu[i].xyz,uLv[i].xyz),o=uLc[i].xyz-P; float t=dot(o,n)/dot(R,n); if(t>0.){ vec3 h=R*t-o; vec2 w=vec2(uLu[i].w,uLv[i].w),q=abs(vec2(dot(h,uLu[i].xyz),dot(h,uLv[i].xyz))); float b=s*t+.004; vec2 a=clamp((w+b-q)/(2.*b),0.,1.); a=a*a*(3.-2.*a)*min(w/b,1.); A+=uLe[i]*(a.x*a.y); b=s2*t+.004; a=clamp((w+b-q)/(2.*b),0.,1.); a=a*a*(3.-2.*a)*min(w/b,1.); B+=uLe[i]*(a.x*a.y); } } }
vec3 signs(vec3 P,vec3 R,float s){ if(uSgn.w<=0.||R.z>=-.02) return vec3(0.); float t=(uSgn.x-P.z)/R.z; vec2 h=P.xy+R.xy*t,q=vec2(h.x/(2.*uSgn.y)+.5,.5-(h.y-uSgn.z)/uSgn.y); if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return vec3(0.); vec2 d=textureLod(uSign,q,s*7.).rg; float b=.05+s*1.2; return uSgc*((clamp((d.x-.5+b)/(2.*b),0.,1.)+d.y*d.y*.035)*uSgn.w); }
vec3 world(vec3 P,vec3 R,float s,vec3 li){
 float l=s<.5?s*6.2:3.1+(s-.5)*3.8; vec3 c=envL(R,l);
#ifdef ROAD
 if(uRun.y>0.){ float t=(R.x>0.?7.5-P.x:-11.-P.x)/(abs(R.x)<1e-3?1e-3:R.x); vec3 h=P+R*t; float w=uRun.y*smoothstep(-.4,.2,h.y)*step(h.y,uRun.w)*(1.-smoothstep(22.,70.,abs(h.z))); if(w>0.){ vec4 e=textureLod(uSide,vec2((h.z+uRun.x)/24.,1.-h.y/uRun.w),2.2+s*5.); c=mix(c,e.rgb*e.rgb*1.15*uEnvK,min(1.,w)*min(1.,e.a)*.85); } }
 if(uRun.z>0.){ float t=(R.x>0.?2.8-P.x:-6.4-P.x)/(abs(R.x)<1e-3?1e-3:R.x); vec3 h=P+R*t; float b=.02+s*t*.5; float up=smoothstep(2.6-b,2.6+b,h.y); vec3 w=mix(vec3(.30,.28,.24),vec3(.40,.22,.02),smoothstep(1.02-b,1.02+b,h.y)*(1.-smoothstep(1.24-b,1.24+b,h.y))); w*=.55+.45*sin((h.z+uRun.x)*1.0472)*exp(-b*3.); w=mix(w,vec3(.085,.075,.06),up)*(1.-smoothstep(12.,80.,abs(h.z))*.75); c=mix(c,w*uRun.z,min(1.,uRun.z)*step(-.0,h.y)); }
 if(uRun.z>0.&&R.y>0.02){ float t=(5.1-P.y)/R.y; vec3 h=P+R*t; float b=.12+s*t; float x=1.-smoothstep(.16,.16+b,abs(abs(h.x)-2.1)); float z=abs(fract((h.z+uRun.x)/6.)-.5)*6.; c+=vec3(1.,.80,.55)*uRun.z*x*(1.-smoothstep(.75-b*.5,.75+b,z))*min(1.,.32/b)*exp(-abs(h.z)*.02); }
#endif
 if(R.y<.02+s*.3){ vec2 h=P.xz-R.xz*(P.y/min(R.y,-.01)); float a=gao(h); c=mix(uGnd*a*a,c,clamp((R.y+.03+s*.35)/(.05+s*.65),0.,1.)); }
#ifndef ROAD
 c+=signs(P,R,s);
#endif
 return c+li; }
float dap(vec3 P){
#ifdef ROAD
 if(uRun.y>0.&&uSunD.x>.05){ float t=(7.2-P.x)/uSunD.x; float y=P.y+uSunD.y*t; if(t>0.&&y<uRun.w) return 1.-.86*uRun.y*textureLod(uSide,vec2((P.z+uSunD.z*t+uRun.x)/24.,1.-y/uRun.w),clamp(t*.09,.4,3.)).a; }
#endif
 return 1.; }
float dgg(vec3 N,vec3 V,vec3 L,float r){ vec3 H=normalize(V+L); float a=r*r,a2=a*a,n=max(dot(N,H),0.),d=n*n*(a2-1.)+1.; return a2/(3.14159*d*d); }
`;
export const SHADOW = `
uniform sampler2DShadow uShad; uniform mat4 uShM; uniform float uShOn;
float shade(vec3 P,vec3 N){ if(uShOn<.5) return 1.; vec4 q=uShM*vec4(P+N*.02,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.)))) return 1.; c.z-=.0016; const float e=1.4/1024.; return .25*(texture(uShad,c+vec3(e,e*.4,0.))+texture(uShad,c+vec3(-e*.4,e,0.))+texture(uShad,c+vec3(-e,-e*.4,0.))+texture(uShad,c+vec3(e*.4,-e,0.))); }`;
export const carVS = (wheel, lit = 1) => (lit ? LU : 'uniform vec4 uNo;') + `
layout(location=0) in vec3 aP; layout(location=1) in uvec2 aPM; layout(location=2) in vec2 aN; layout(location=3) in vec2 aUV; layout(location=4) in float aAO;
uniform mat4 uVP; uniform mat4 uM[8]; uniform vec3 uLo,uHi; ${wheel ? 'uniform mat4 uW[4];' : ''} uniform float uMir;
out vec3 vP,vN,vR,vNr,vD; out vec2 vUV; out float vA; flat out int vMat;
void main(){ vec3 p=mix(uLo,uHi,aP); mat4 m=${wheel ? 'uW[gl_InstanceID]' : 'uM[aPM.x]'}; vec4 w=m*vec4(p,1.); vP=w.xyz; gl_Position=uVP*vec4(w.x,w.y*uMir,w.z,1.);
${lit ? ` vec3 n=vec3(aN,1.-abs(aN.x)-abs(aN.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); n=normalize(n); vN=mat3(m)*n; vR=p; vNr=n; vUV=aUV/1024.; vA=aAO; vMat=int(aPM.y); vD=(irr(vN)+dl(vP,vN)+fire(vP,vN)*.5)*aAO;` : ''} }`;
export const paintFS = () => LIGHT + SHADOW + `
in vec3 vP,vN,vR,vNr,vD; in vec2 vUV; in float vA; flat in int vMat; out vec4 o;
uniform vec3 uPa,uPb; uniform float uFl; uniform sampler2DArray uDet;
void main(){ vec3 N=normalize(vN),V=normalize(uEye-vP); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02); float nv=clamp(dot(N,V),0.,1.); vec3 R=reflect(-V,N);
 vec3 a=abs(vNr); vec2 q=a.y>a.x&&a.y>a.z?vR.xz:a.x>a.z?vR.zy:vR.xy; vec3 f=texture(uDet,vec3(q*7.,9.)).rgb-.5; vec3 Nf=normalize(N+f*uFl);
 vec3 La,Lb; rects(vP,R,.0,.30,La,Lb); Lb*=1.+f.r*.55; float occ=mix(.18,1.,vA); vec3 col=mix(uPb,uPa,nv*nv*.35+nv*.65);
 vec3 g=envL(normalize(mix(R,N,.30)),2.7)*(1.+f.g*.5)+Lb*.85;
#ifdef ROAD
 if(uRun.z>0.) g+=vec3(1.,.82,.58)*uRun.z*(.34*max(N.y,0.)+.10);
#else
 g+=signs(vP,R,.22);
#endif

 if(R.y<.15){ vec3 h=vP-vec3(R.x,min(R.y,-.12),R.z)*(vP.y/min(R.y,-.12)); float k=gao(h.xz); g=mix(g,uGnd*k*k*.8,smoothstep(.15,-.25,R.y)); }
 float sh=1.;
#ifdef ROAD
 if(uSunC.x>0.){ sh=shade(vP,N)*dap(vP); g+=uSunC*sh*max(dot(N,uSunD),0.)*(dgg(Nf,V,uSunD,.42)*.85+.10); }
#endif

 vec3 base=col*(g*occ*1.15+vD*.42);
 float F=.04+.96*pow(1.-nv,5.); vec3 c=world(vP,R,.0,La)*mix(.35,1.,vA);
#ifdef ROAD
 if(uSunC.x>0.) c+=uSunC*sh*dgg(N,V,uSunD,.055)*max(dot(N,uSunD),0.)*.06/max(F,.04);
#endif
 o=give(base*(1.-F)+c*F,1.); }`;
export const solidFS = () => LIGHT + SHADOW + `
in vec3 vP,vN,vR,vNr,vD; in vec2 vUV; in float vA; flat in int vMat; out vec4 o;
uniform vec4 uA[44],uB[44]; uniform sampler2DArray uDet; uniform sampler2D uTyre,uArt,uDash; uniform vec3 uGlow; // head, brake, signal
uniform float uPlOn,uWh; uniform sampler2D uPlate;
void main(){ if(uWh>.5&&(vMat==${NM.rim1}||vMat==${NM.rim2})&&dot(vR.yz,vR.yz)<.0686) discard; vec4 A=uA[vMat],B=uB[vMat]; vec3 G=normalize(vN),V=normalize(uEye-vP); if(dot(G,V)<0.) G=normalize(G-V*dot(G,V)*1.02); vec3 N=G,alb=A.rgb,em=vec3(0.); float rough=B.x,ao=vA;
 if(vMat==${NM.tyreside}||vMat==${NM.tread}||vMat==${NM.disc}){ vec3 p1=dFdx(vP),p2=dFdy(vP); vec2 u1=dFdx(vUV),u2=dFdy(vUV); vec3 T=normalize(p1*u2.y-p2*u1.y+1e-7),Bt=normalize(p2*u1.x-p1*u2.x+1e-7);
  if(vMat==${NM.tyreside}){ vec2 d=(uWh>.5?textureLod(uTyre,vUV,5.5):texture(uTyre,vUV)).rg*2.-1.; N=normalize(G+(T*d.x+Bt*d.y)*.9); } else { vec3 d=uWh>.5?(vMat==${NM.disc}?textureLod(uDet,vec3(vUV,B.z),4.5).rgb:(textureLod(uDet,vec3(vUV,B.z),2.).rgb+textureLod(uDet,vec3(vUV+vec2(0.,.33),B.z),2.).rgb+textureLod(uDet,vec3(vUV+vec2(0.,.66),B.z),2.).rgb)/3.):texture(uDet,vec3(vUV,B.z)).rgb; if(vMat==${NM.disc}){ if(d.b<.42) discard; alb*=.55+.45*d.b; } else { vec2 e=d.rg*2.-1.; N=normalize(G+(T*e.x+Bt*e.y)*1.1); ao*=.35+.65*d.b; } } }
 else if(B.z>=0.){ vec3 a=abs(vNr),T,Bt; vec2 q; if(a.y>a.x&&a.y>a.z){ q=vR.xz; T=vec3(1.,0.,0.); Bt=vec3(0.,0.,1.); } else if(a.x>a.z){ q=vR.zy; T=vec3(0.,0.,1.); Bt=vec3(0.,1.,0.); } else { q=vR.xy; T=vec3(1.,0.,0.); Bt=vec3(0.,1.,0.); }
  vec3 d=texture(uDet,vec3(q*B.w,B.z)).rgb; vec2 e=d.rg*2.-1.; N=normalize(G+(T*e.x+Bt*e.y)*(vMat==${NM.e_copper}?1.25:.8)); alb*=d.b; }
 if(vMat==${NM.art}){ alb=texture(uArt,vec2((1.10-vR.x)/2.2,1.-(2.45-vR.z)/1.6)).rgb; alb*=alb; ao=max(ao,.5); if(vR.z>2.21||vR.y<.38){ alb=vec3(.007); ao=vA; } }
 if(uPlOn>.5&&(vMat==${NM.plate}||vMat==${NM.ink})){ vec2 q=vec2((.195-vR.x)/.39,(0.3625-vR.y)/.095); if(vMat==${NM.ink}){ if(q.x>.007&&q.x<.993&&q.y>.03&&q.y<.97) discard; } else if(vNr.z<-.5) alb=texture(uPlate,q).rgb*.72; }
 if(vMat==${NM.dash}) { vec3 d=texture(uDash,vUV).rgb; em=d*d*uGlow.z*2.4; }
 if(vMat==${NM.head}) em=vec3(.80,.90,1.)*uGlow.x; if(vMat==${NM.brake}) em=vec3(1.,.035,.018)*uGlow.y; if(vMat==${NM.signal}) em=vec3(1.,.36,.03)*.02;
 float nv=clamp(dot(N,V),0.,1.); vec3 R=reflect(-V,N),F0=mix(vec3(.04),alb,A.a); vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.);
 vec3 d=vD*(ao/max(vA,.02)),La,Lb; rects(vP,R,rough,.02,La,Lb); 
#ifdef ROAD
 if(uRun.z>0.) d+=vec3(1.,.82,.58)*uRun.z*(.55*max(N.y,0.)+.16)*ao;
#endif
 float so=mix(ao,1.,.25*(1.-rough))*(.25+.75*ao); vec3 s=world(vP,R,rough,La)*so; vec3 c=alb*(1.-A.a)*d;
 float sh=1.;
#ifdef ROAD
 if(uSunC.x>0.){ sh=shade(vP,G)*dap(vP); float nl=max(dot(N,uSunD),0.); c+=alb*(1.-A.a)*uSunC*sh*nl; s+=uSunC*sh*nl*dgg(N,V,uSunD,max(rough,.12))*.28; }
#endif

 c+=s*F; if(B.y>0.){ float gv=clamp(dot(G,V),0.,1.),f=(.04+.96*pow(1.-gv,5.))*B.y; vec3 r=reflect(-V,G); vec3 k=world(vP,r,.02,Lb)*(.3+.7*ao);
#ifdef ROAD
 if(uSunC.x>0.) k+=uSunC*sh*dgg(G,V,uSunD,.07)*max(dot(G,uSunD),0.)*.5;
#endif
 c=c*(1.-f)+k*f; }
 o=give(c+em,1.); }`;
export const glassFS = () => LIGHT + `
in vec3 vP,vN,vR,vNr,vD; in vec2 vUV; in float vA; flat in int vMat; out vec4 o; uniform float uGt;
void main(){ vec3 N=normalize(vN),V=normalize(uEye-vP); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.),F=.05+.95*pow(1.-nv,5.); vec3 R=reflect(-V,N),La,Lb; rects(vP,R,0.,.02,La,Lb); vec3 c=world(vP,R,0.,La);
#ifdef ROAD
 if(uSunC.x>0.) c+=uSunC*dgg(N,V,uSunD,.05)*.05;
#endif
 vec4 k=give(c*F,1.); o=vec4(k.rgb,clamp(F+(1.-F)*uGt,0.,1.)); }`;
export const liteFS = () => LIGHT + `
in vec3 vP,vN,vR,vNr,vD; in vec2 vUV; in float vA; flat in int vMat; out vec4 o; uniform vec4 uA[44],uB[44]; uniform vec3 uPa,uPb,uGlow;
void main(){ if(vP.y<0.) discard; vec3 E=vec3(uEye.x,-uEye.y,uEye.z),N=normalize(vN),V=normalize(E-vP); float nv=clamp(abs(dot(N,V)),0.,1.); vec3 R=reflect(-V,N); vec4 A=uA[vMat]; bool p=vMat==${NM.paint}; vec3 alb=p?mix(uPb,uPa,nv):A.rgb; float F=.04+.96*pow(1.-nv,5.); vec3 e=vMat==${NM.head}?vec3(.8,.9,1.)*uGlow.x:vMat==${NM.brake}?vec3(1.,.035,.018)*uGlow.y:vec3(0.);
 vec3 La,Lb; rects(vP,R,.05,.32,La,Lb); vec3 s=envL(R,1.5)+La+signs(vP,R,.1); vec3 c=p?alb*((envL(N,3.)+Lb)*vA+vD*.5)*1.1+s*F*vA:alb*(1.-A.a)*vD+s*mix(vec3(F),alb,A.a)*vA; if(vMat==${NM.glass}) c=s*F; o=give(c+e,1.); }`;
export const depthFS = `void main(){}`;
export const planeVS = LU + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; out vec3 vP,vD; flat out vec3 vG; void main(){ vP=aP; vG=aN; vD=(aN.y>.5?dl(aP,aN):irr(aN)+dl(aP,aN))+fire(aP,aN)*(aN.y>.5?1.25:1.1); gl_Position=uVP*vec4(aP,1.); }`;
export const floorFS = () => LIGHT + `
in vec3 vP,vD; flat in vec3 vG; out vec4 o; uniform sampler2D uTex,uRef; uniform vec2 uRes; uniform float uRefOn,uRefL;
void main(){ vec3 V=normalize(uEye-vP); vec3 t=texture(uTex,vP.xz*.21).rgb,t2=texture(uTex,vP.xz*.057+.37).rgb; float alb=mix(t.r,t2.r,.45); alb=alb*alb*.24; float gl=mix(t.g,t2.g,.4);
 vec2 e=vec2(dFdx(t.b),dFdy(t.b)); float ao=gao(vP.xz); vec3 N=vec3(0.,1.,0.); vec2 j=min(abs(fract(vP.xz/4.+.5)-.5)*4.,vec2(9.)); float jn=min(j.x,j.y),line=1.-smoothstep(.004,.010+fwidth(vP.x)*.7,jn); alb*=1.-.75*line; gl*=1.-.7*line;
 float rough=mix(.34,.07,clamp(gl,0.,1.)); float nv=max(V.y,0.02),F=.045+.80*pow(1.-nv,5.); vec3 R=vec3(-V.x,V.y,-V.z);
 vec3 La,Lb; rects(vP,R,rough*.55,.4,La,Lb); vec3 c=vec3(alb)*(irr(N)*ao+vD*(.12+.88*ao)); vec3 s=envL(R,rough*6.)*.8+La+signs(vP,R,rough*.42);
 float d=length(uEye-vP); vec2 uv=gl_FragCoord.xy/uRes; float l=max(0.,clamp(rough*9.-.4,0.,4.2)-uRefL);
 if(uRefOn>0.){ float k=(2.5+rough*34.)/uRes.y; vec4 q=textureLod(uRef,uv,l),q1=textureLod(uRef,uv+vec2(0.,k),l+.4),q2=textureLod(uRef,uv-vec2(0.,k*.8),l+.4); s=s*(1.-(q.a*2.+q1.a+q2.a)*.25)+q.rgb*q.rgb*2.+q1.rgb*q1.rgb+q2.rgb*q2.rgb; }
 c+=s*F*(.35+.65*smoothstep(.0,.6,gl))*mix(.55,1.,ao); float fog=1.-exp(-max(d-9.,0.)*.055); o=give(c*(1.-fog)+irr(vec3(0.,0.,1.))*.02*fog,1.); }`;
export const roomFS = () => LIGHT + `
in vec3 vP,vD; flat in vec3 vG; out vec4 o; uniform sampler2D uTex; uniform float uShut; uniform vec3 uDawn; uniform vec3 uRoom; // half width, height, front z
void main(){ vec3 P=vP,N=vG; vec2 q=abs(N.x)>.5?P.zy:abs(N.y)>.5?P.xz:P.xy;
 float alb=texture(uTex,q*.11).r*.35+texture(uTex,q*.031+.2).r*.65; alb=mix(.5,alb,.55); alb=alb*alb*.34; vec3 c;
 if(N.y<-.5){ float b=smoothstep(.42,.46,abs(fract(q.y/2.4)-.5)); alb*=.35+.3*b; }
 if(N.z<-.5){ float w=3.1,H=3.5; float inside=step(abs(q.x),w)*step(q.y,H); float open=uShut*H; if(inside>.5){ if(q.y<open){ float g=q.y/H; c=uDawn*mix(1.15,.55,g); o=give(c,1.); return; } float s=fract((q.y-open)/.085); alb=.16*(.55+.45*smoothstep(0.,.18,s))*(.7+.6*s); } else alb*=1.-.6*smoothstep(.12,.0,max(abs(q.x)-w,q.y-H)); }
 vec2 h=vec2(P.x/(2.*uSgn.y)+.5,.5-(P.y-uSgn.z)/uSgn.y),d=texture(uSign,h).rg; float f=fwidth(d.x)*.8+.02; float corner=smoothstep(0.,.8,P.y)*.5+.5; c=vec3(alb)*vD*corner; if(N.z>.5){ if(all(greaterThan(h,vec2(0.)))&&all(lessThan(h,vec2(1.)))){ float face=smoothstep(.5-f,.5+f,d.x),edge=smoothstep(.5-f,.5+f,d.x+.10)-face; vec2 e=smoothstep(vec2(0.),vec2(.12,.2),min(h,1.-h)); c+=vec3(alb)*uSgc*uSgn.w*pow(d.y,1.7)*1.5*e.x*e.y; c=mix(c,vec3(.02),edge*.8); c=mix(c,uSgc*uSgn.w*mix(.75,1.1,smoothstep(.5,.95,d.x))+vec3(.012),face); } }
 o=give(c,1.); }`;
export const quadVS = `out vec2 vT; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vT=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
export const glowVS = `uniform mat4 uVP; uniform vec4 uG; uniform vec2 uGs; uniform float uAsp; out vec2 vQ; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=q; vec4 c=uVP*vec4(uG.xyz,1.); gl_Position=c+vec4(q.x*uGs.x/uAsp,q.y*uGs.y,-.02*0.,0.)*mix(1.,c.w,.0)*vec4(1.); }`;
export const glowFS = `in vec2 vQ; out vec4 o; uniform vec3 uGc; void main(){ float r=length(vQ); float a=exp(-r*r*7.)*.7+exp(-r*26.)*1.3+exp(-abs(vQ.y)*42.)*exp(-abs(vQ.x)*3.6)*.30; a*=smoothstep(1.,.7,r); o=vec4(uGc*a,0.); }`;
// unburnt fuel going off in the four tail pipes; the second four are the same flames mirrored in the floor
export const fireVS = `uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uF; uniform vec3 uBody; out vec2 vQ; flat out vec2 vS; float h(float n){ return fract(sin(n*91.345+uF.z*47.853)*43758.5453); }
void main(){ int i=gl_InstanceID&3; float m=gl_InstanceID>3?-1.:1.,k=float(i); vec3 P=vec3((i&1)==0?-1.:1.,1.,1.)*vec3(i>1?.401:.303,.262,-1.90)+uBody; float L=(.42+.78*h(k+.7))*uF.y*(.55+.45*uF.x),W=.135+.05*h(k+3.); vec3 a=normalize(vec3((h(k+5.)-.5)*.30,.02+.16*h(k+9.),-1.)); P.y*=m; a.y*=m;
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vec3 s=normalize(cross(a,uEye-P)); vec3 p=P+a*(L*(q.x*1.12-.06))+s*(W*(q.y*2.-1.)); vQ=vec2(q.x*1.12-.06,q.y*2.-1.); vS=vec2(h(k+13.),m>0.?1.:.20); gl_Position=uVP*vec4(p,1.); }`;
export const fireFS = `in vec2 vQ; flat in vec2 vS; out vec4 o; uniform vec4 uF; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
void main(){ float x=vQ.x,y=vQ.y; vec2 p=vec2(x*3.4-uF.w*21.,y*1.9+vS.x*37.); float t=n(p)*.62+n(p*2.3+5.)*.38,e=t-.5; float w=mix(.20,.66,smoothstep(0.,.5,x))*(1.-smoothstep(.45,1.05,x)*.8); float d=abs(y+e*.7*x)/w; float b=(1.-smoothstep(.30,1.,d+e*1.5*x))*(1.-smoothstep(.50,1.,x+e*.8))*smoothstep(-.05,.03,x);
 float core=1.-smoothstep(0.,.62,d+x*.62+e*.3); vec3 c=mix(vec3(1.,.20,.02),vec3(1.,.62,.16),smoothstep(.10,.80,b*(.55+.75*t))); c=mix(c,vec3(1.,.93,.74),core); float bl=(1.-smoothstep(.02,.30,x))*(1.-smoothstep(.15,.95,d)); c=mix(c,vec3(.30,.48,1.),bl*.7); o=vec4(c*(b*uF.x*1.55*vS.y),0.); }`;
const L3 = `float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }`;
const EDGE = `uniform float uFly,uHw; uniform sampler2D uH; uniform vec2 uHs; vec3 gLo,gHi; float gA; vec3 clean(vec2 vS){ vec4 c4=textureLod(uT,vS,0.),a4=textureLod(uT,vS+vec2(-1.,-1.)*uPx*.5,0.),b4=textureLod(uT,vS+vec2(1.,-1.)*uPx*.5,0.),d4=textureLod(uT,vS+vec2(-1.,1.)*uPx*.5,0.),e4=textureLod(uT,vS+vec2(1.,1.)*uPx*.5,0.); vec3 c=c4.rgb,a=a4.rgb,b=b4.rgb,d=d4.rgb,e=e4.rgb; gA=max(c4.a,max(max(a4.a,b4.a),max(d4.a,e4.a))); gLo=min(c,min(min(a,b),min(d,e))); gHi=max(c,max(max(a,b),max(d,e))); vec3 gx=(gHi-gLo)*.35+.012; gLo-=gx; gHi+=gx; float la=L(a),lb=L(b)+1./384.,ld=L(d),le=L(e),lm=L(c); if(uFly>.5&&lm>(la+lb+ld+le)*.40+.04){ vec3 q=max(max(textureLod(uT,vS+vec2(uPx.x,0.),0.).rgb,textureLod(uT,vS-vec2(uPx.x,0.),0.).rgb),max(textureLod(uT,vS+vec2(0.,uPx.y),0.).rgb,textureLod(uT,vS-vec2(0.,uPx.y),0.).rgb)); if(lm>L(q)*1.12){ c=min(c,q); lm=L(c); } } float mn=min(lm,min(min(la,lb),min(ld,le))),mx=max(lm,max(max(la,lb),max(ld,le)));
  if(mx-mn>max(.028,mx*.10)){ vec2 g=vec2(-((la+lb)-(ld+le)),(la+ld)-(lb+le)); float r=max((la+lb+ld+le)*.03125,.0078); g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*uPx; vec3 A=.5*(textureLod(uT,vS+g*(1./3.-.5),0.).rgb+textureLod(uT,vS+g*(2./3.-.5),0.).rgb),Bb=A*.5+.25*(textureLod(uT,vS+g*-.5,0.).rgb+textureLod(uT,vS+g*.5,0.).rgb); float l=L(Bb); c=(l<mn||l>mx)?A:Bb; } return c; }`;
// last pass: stretch, soft dark corners, the dark side behind the text, a little grain, cuts
export const postFS = aa => `in vec2 vT; out vec4 o; uniform sampler2D uT; uniform vec2 uPx,uVs; uniform float uTime,uFade,uFlash,uVig; uniform vec3 uFlashC; uniform vec4 uSa; uniform vec2 uSb;\n` + L3 + (aa ? EDGE : '') + `
float gV,gN,gK; vec3 grade(vec3 c){ c=c*gV+gN; c=mix(c,uFlashC,uFlash); return mix(c,vec3(.035,.039,.043),gK)*uFade; }
void main(){ vec2 vS=min(vT*uVs,uVs-uPx*.75); vec3 c=${aa ? 'clean(vS)' : 'textureLod(uT,vS,0.).rgb'};
 vec2 q=vT-.5; gV=1.-uVig*dot(q,q)*1.25; float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; gN=n*.018*(1.-.5*L(c));
 float x=uSb.x>.5?vT.y:vT.x; gK=(x<uSa.z?mix(uSa.x,uSa.y,x/uSa.z):uSa.y*(1.-smoothstep(uSa.z,uSa.w,x)))*uSb.y; vec3 k=grade(c);${aa ? ' if(uHw>0.&&gA>.02){ vec3 h=textureLod(uH,min(vT*uHs,uHs-uPx*.75),0.).rgb; k=mix(k,clamp(h,grade(gLo),grade(gHi)),uHw*min(1.,gA*1.5)); }' : ''} o=vec4(k,1.); }`;
// stretch a small picture over the whole canvas, a little crisper than plain smoothing
export const upFS = `in vec2 vT; out vec4 o; uniform sampler2D uT; uniform vec4 uS; uniform vec2 uO; void main(){ vec2 p=vT*uS.xy-.5+uO,i=floor(p),f=p-i; f=mix(f,f*f*(3.-2.*f),.55); p=clamp(i+f+.5,vec2(.5),uS.xy-.5); o=vec4(textureLod(uT,p*uS.zw,0.).rgb,1.); }`;
export const copyFS = `in vec2 vT; out vec4 o; uniform sampler2D uT; uniform float uW; void main(){ o=vec4(textureLod(uT,vT,0.).rgb,uW); }`;
