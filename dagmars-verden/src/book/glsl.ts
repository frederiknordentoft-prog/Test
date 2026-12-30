// Light in the room: one warm lamp above the table, a breath of cold night from the other side.
import { PAPER } from '../core/palette';

/** Lamp position in the room (tern), and where it points. */
export const LAMP = [-21, -52, 45] as const;
export const AIM = [0, 0.5, 0] as const;

const v3 = (c: readonly number[]) => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`;

export const ROOM_GLSL = `
uniform vec3 uEye; uniform float uLamp; uniform float uTime; uniform sampler2D uGrain;
const vec3 LAMP=${v3(LAMP)}; const vec3 AIM=${v3(AIM)}; const vec3 PAPER=${v3(PAPER)};
const vec3 WARM=vec3(1.0,0.765,0.505); const vec3 NIGHT=vec3(0.115,0.165,0.260);
vec4 gr(vec2 p){ return texture(uGrain,p*0.125); }
vec3 lin(vec3 c){ return pow(max(c,0.0),vec3(2.2)); }
// The shade of the lamp: a bright middle, a long soft edge, and never a perfect circle.
float cone(vec3 P){ vec3 d=normalize(P-LAMP), a=normalize(AIM-LAMP); float ang=acos(clamp(dot(d,a),-1.0,1.0));
  return 0.88*smoothstep(0.36,0.06,ang)+0.12*smoothstep(0.60,0.2,ang); }
// The moon stands in the window: four rows of panes laid across the far side of the table.
const vec3 MOON=vec3(0.52,-0.50,0.69);
float moon(vec3 P){ vec2 q=P.xy-MOON.xy/MOON.z*P.z-vec2(21.5,-11.5); q=mat2(0.914,0.407,-0.407,0.914)*q; vec2 d=vec2(8.2,15.0)-abs(q); float in1=smoothstep(-0.6,1.0,d.x)*smoothstep(-0.8,1.4,d.y);
  float bars=smoothstep(0.30,0.85,abs(q.x))*smoothstep(0.30,0.85,abs(abs(q.y)-7.4))*smoothstep(0.30,0.85,abs(q.y)); return in1*bars; }
vec3 lampAt(vec3 P,out vec3 L){ vec3 d=LAMP-P; float r2=dot(d,d); L=d/sqrt(r2); return WARM*(cone(P)*uLamp*7600.0/r2); }
// alb: linear colour. gloss 0..1. sh: how much of the lamp gets here. ao: how open the place is.
vec3 lit(vec3 alb,vec3 N,vec3 P,float gloss,float spec,float sh,float ao){ vec3 L; vec3 E=lampAt(P,L)*sh; vec3 V=normalize(uEye-P), H=normalize(L+V);
  float nl=dot(N,L), wrap=max((nl+0.12)/1.12,0.0), nh=max(dot(N,H),0.0), e=exp2(2.0+9.0*gloss), fr=pow(1.0-max(dot(N,V),0.0),4.0);
  vec3 c=alb*E*wrap; c+=E*spec*(e+2.0)*0.125*pow(nh,e)*max(nl,0.0);
  c+=(alb*0.42+spec*0.75)*vec3(0.20,0.32,0.50)*(moon(P)*ao*max(dot(N,MOON),0.0)*uLamp);
  // The room gives a little back: warm from the table, cold from a window far behind the player's left.
  c+=alb*ao*uLamp*(WARM*0.050*(0.6+0.4*N.z)+NIGHT*0.16*(0.55+0.45*dot(N,normalize(vec3(0.6,-0.5,0.6)))));
  // The lit table throws light up under everything that stands on it.
  c+=alb*WARM*(0.17*(1.0-N.z)*ao*uLamp*cone(vec3(P.xy,0.0)));
  c+=NIGHT*fr*ao*uLamp*(0.04+0.30*gloss*spec); return c; }
vec3 tone(vec3 c){ c*=1.12; c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14); return pow(clamp(c,0.0,1.0),vec3(1.0/2.2)); }
`;

/** Vertex shader for solids. uCast flattens them into the table's shadow map; uFall (lamp offset, height) onto a level surface in the picture. */
export const LAMP_GLSL = `const vec3 LAMP=${v3(LAMP)};`;
export const SOLID_VS = `in vec3 aP; in vec3 aN; in vec2 aM; uniform mat4 uVP; uniform mat4 uModel; uniform vec4 uCast; uniform vec3 uStretch; uniform vec3 uFall;
out vec3 vL; out vec3 vLN; out vec3 vP; out vec3 vN; out vec2 vM; ${LAMP_GLSL}
void main(){ vec3 p=aP*uStretch; vL=p; vLN=aN; vM=aM; vP=(uModel*vec4(p,1.0)).xyz; vN=mat3(uModel)*aN;
  if(uFall.z>0.0){ vec3 l=LAMP+vec3(uFall.xy,0.0); vP+=(vP-l)*((vP.z-uFall.z)/(l.z-vP.z)); }
  if(uCast.z>0.0){ vec3 f=vP+(vP-LAMP)*(vP.z/(LAMP.z-vP.z)); vec2 q=(f.xy-uCast.xy)/uCast.zw; gl_Position=vec4(q.x,-q.y,0.0,1.0); }
  else gl_Position=uVP*vec4(vP,1.0); }`;

export const SHADE_FS = `out vec4 o; void main(){ o=vec4(1.0); }`;

/** Table-space area covered by the shadow map: centre and half size. */
export const CAST = [0, -6, 52, 36] as const;

/** Needs uSharp, uSoft, uCast: how much of the lamp and of the open room is hidden at a place on the table. */
export const SHADED = `vec2 shaded(vec2 p){ vec2 q=(p-uCast.xy)/uCast.zw*0.5+0.5; float s1=texture(uSharp,vec2(q.x,1.0-q.y)).r, s2=texture(uSoft,vec2(q.x,1.0-q.y)).r; float in1=step(abs(q.x-0.5),0.5)*step(abs(q.y-0.5),0.5);
  return in1*vec2(clamp(0.55*s1+0.62*s2,0.0,0.985),0.80*clamp(s1*0.65+s2*0.65,0.0,1.0)); }`;

/** One direction of a small Gaussian. uD: step in texture coordinates. */
export const BLUR_FS = `uniform sampler2D uT; uniform vec2 uD; in vec2 vUv; out vec4 o; void main(){ vec2 t=vec2(vUv.x,1.0-vUv.y); vec4 s=texture(uT,t)*0.227;
  s+=(texture(uT,t+uD*1.38)+texture(uT,t-uD*1.38))*0.316+(texture(uT,t+uD*3.23)+texture(uT,t-uD*3.23))*0.0703; o=s; }`;
