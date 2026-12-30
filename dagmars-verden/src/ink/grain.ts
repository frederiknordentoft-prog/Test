// One tileable texture holds every irregularity of paper, so no shader needs heavy noise per pixel.
import { drawFull, FULL_VS, Program, Target, type GL, type Tex } from '../core/gl';

/** The texture repeats every GRAIN_TILE tern. R tooth (laid paper relief), G fibres, B slow blotches, A fine ragged noise. */
export const GRAIN_TILE = 8;
const SIZE = 1024;

const FS = `in vec2 vUv; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h2(vec2 p){ float n=h1(p); return vec2(n,h1(p+n*17.0+3.1)); }
// Value noise on a lattice that wraps at period n.
float pn(vec2 u,vec2 n,float sd){ vec2 p=u*n,i=floor(p),f=p-i; f=f*f*f*(f*(f*6.0-15.0)+10.0);
  #define H(a) h1(mod(i+a,n)+sd)
  return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y); }
// Gradient noise: no visible lattice, for anything large and soft.
float gn(vec2 u,vec2 n,float sd){ vec2 p=u*n,i=floor(p),f=p-i,w=f*f*f*(f*(f*6.0-15.0)+10.0);
  #define G(a) dot(normalize(h2(mod(i+a,n)+sd)-0.5+1e-4),f-a)
  return 0.5+0.7*mix(mix(G(vec2(0)),G(vec2(1,0)),w.x),mix(G(vec2(0,1)),G(vec2(1,1)),w.x),w.y); }
float goct(vec2 u,float n,float sd){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*gn(u,vec2(n),sd+float(i)*7.0); n*=2.0; a*=0.5; } return s/0.97; }
float oct(vec2 u,float n,float sd){ float a=0.5,s=0.0; for(int i=0;i<5;i++){ s+=a*pn(u,vec2(n),sd+float(i)*7.0); n*=2.0; a*=0.5; } return s/0.97; }
// Short curved hairs scattered on a wrapped lattice; returns the strongest hair here.
float hairs(vec2 u,float n,float len,float wid,float sd){
  u+=0.012*(vec2(pn(u,vec2(24.0),sd+50.0),pn(u,vec2(24.0),sd+60.0))-0.5);
  vec2 p=u*n,c=floor(p); float m=0.0;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 g=c+vec2(x,y),w=mod(g,n); vec2 r=h2(w+sd);
    float a=(r.x-0.5)*3.1416*(h1(w+sd+9.0)<0.65?0.55:1.0); vec2 d=vec2(cos(a),sin(a)),q=p-g-r;
    float t=clamp(dot(q,d),-len,len); float k=length(q-d*t+vec2(-d.y,d.x)*0.18*(t*t/(len*len)-0.4));
    m=max(m,smoothstep(wid,0.0,k)*(1.0-0.6*abs(t)/len)*(0.35+0.65*h1(w+sd+4.0))); }
  return m; }
void main(){ vec2 u=vUv;
  float fine=goct(u,120.0,1.0), felt=goct(u,44.0,20.0), blot=goct(u+0.05*vec2(goct(u,6.0,80.0),goct(u,6.0,90.0)),6.0,40.0), rag=goct(u,110.0,70.0);
  float laid=0.5+0.5*sin(6.2831853*(u.y*96.0+0.35*(pn(u,vec2(12.0),5.0)-0.5)));
  float f=max(hairs(u,56.0,0.95,0.13,11.0),hairs(u+0.37,96.0,0.9,0.16,23.0)*0.75);
  float tooth=0.5+(fine-0.5)*1.25+(felt-0.5)*0.75+(laid-0.5)*0.10+(f-0.15)*0.16;
  o=vec4(clamp(tooth,0.0,1.0),f,clamp(0.5+(blot-0.5)*2.2,0.0,1.0),clamp(0.5+(rag-0.5)*2.2,0.0,1.0)); }`;

export function makeGrain(gl: GL): Tex {
  const t = new Target(gl, SIZE, SIZE, { repeat: true, mips: true });
  const p = new Program(gl, FULL_VS, FS);
  gl.disable(gl.BLEND);
  t.bind(); p.use(); drawFull(gl);
  gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  t.tex.genMips();
  gl.deleteProgram(p.prog);
  return t.tex;
}
