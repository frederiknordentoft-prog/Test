// The two worn materials that would be too dear to work out every frame: the table's wood and the cover's cloth.
import { drawFull, FULL_VS, Program, Target, type GL, type Tex } from '../core/gl';
import { PAGE_H, PAGE_W } from './space';

const NOISE = `uniform sampler2D uGrain; in vec2 vUv; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.0-15.0)+10.0); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<6;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=0.5; } return s; }
vec4 gr(vec2 p){ return texture(uGrain,p*0.125); }
`;

/** Table area covered by the wood map, tern. */
export const WOOD = { x0: -60, y0: -40, w: 120, h: 80 } as const;
/** R colour, G height, B gloss, A how dark the pores are. Long boards across the picture. */
const WOOD_FS = NOISE + `
void main(){ vec2 p=vec2(${WOOD.x0}.0,${WOOD.y0}.0)+vUv*vec2(${WOOD.w}.0,${WOOD.h}.0);
  float yy=p.y+2.6+0.10*sin(p.x*0.05), bw=13.4, k=floor(yy/bw), y=yy-k*bw; float off=h1(vec2(k,3.0))*200.0; vec2 q=vec2(p.x+off,y+k*31.0);
  // Growth rings cut lengthwise: contours of a slowly bending field, tight at the sides, cathedral arches in the middle.
  float bend=2.6*vn(vec2(q.x*0.020,k*3.1))+1.1*vn(vec2(q.x*0.055,q.y*0.12+9.0)); float r=(y-bw*0.5+bend*1.6)*(0.55+0.10*k)+0.00035*pow(abs(q.x-off*0.5-20.0),1.7);
  float ring=r*2.1+1.6*vn(vec2(q.x*0.03,q.y*0.5)); float saw=fract(ring); float late=smoothstep(0.25,0.92,saw)*smoothstep(1.0,0.93,saw);
  float fib=fb(vec2(q.x*0.55,q.y*17.0)), fine=vn(vec2(q.x*2.2,q.y*46.0)), pore=smoothstep(0.60,0.92,vn(vec2(q.x*0.55,q.y*58.0+3.0)))*(0.25+0.6*late)*smoothstep(0.3,0.6,vn(q*vec2(0.3,1.1)));
  float tone=0.46+0.24*(h1(vec2(k,1.0))-0.5)+0.30*(fb(vec2(q.x*0.05,q.y*0.25))-0.5)-0.20*late+0.40*(fib-0.5)+0.10*(fine-0.5);
  // A few dead knots, scratches from many years of use, and rings where glasses stood.
  float knots=0.0; for(int i=0;i<3;i++){ vec2 c=vec2(h1(vec2(k,float(i)+20.0))*120.0-60.0,(0.25+0.5*h1(vec2(k,float(i)+30.0)))*bw); vec2 d=(p-vec2(c.x,p.y-y+c.y))*vec2(0.55,1.0); float l=length(d); knots+=exp(-l*l*2.2)*step(0.45,h1(vec2(k,float(i)+40.0))); }
  tone-=0.38*knots; float scr=0.0; for(int i=0;i<16;i++){ vec2 a=vec2(h1(vec2(float(i),51.0))*110.0-55.0,h1(vec2(float(i),52.0))*70.0-35.0); float t=(h1(vec2(float(i),53.0))-0.5)*1.6; vec2 e=vec2(cos(t),sin(t)); vec2 d=p-a; float l=dot(d,e), len=1.5+7.0*h1(vec2(float(i),54.0));
    float w=abs(dot(d,vec2(-e.y,e.x))+0.10*sin(l*0.6)); scr=max(scr,smoothstep(0.055,0.0,w)*smoothstep(len,len*0.4,abs(l))*(0.3+0.7*vn(vec2(l*3.0,float(i))))); }
  float stain=0.0; for(int i=0;i<2;i++){ vec2 c=i==0?vec2(24.0,12.5):vec2(26.8,10.2); float d=abs(length(p-c)-3.1-0.08*vn(p*1.5)); stain=max(stain,smoothstep(0.30,0.04,d)*(i==0?0.75:0.4)*smoothstep(0.25,0.7,vn(p*0.55+float(i)*4.0))); }
  tone-=0.10*stain; float gap=smoothstep(0.10,0.02,min(y,bw-y)); float edge=smoothstep(0.42,0.0,min(y,bw-y));
  float height=0.62-0.10*late+0.10*(fib-0.5)-0.12*pore-0.30*scr-0.55*gap-0.10*edge; float gloss=0.48+0.35*(fb(p*0.16+4.0)-0.5)*2.0-0.16*pore-0.10*late-0.30*gap+0.10*stain;
  tone+=0.13*scr; tone*=1.0-0.75*gap; o=clamp(vec4(tone,height,gloss,pore),0.0,1.0); }`;

/** Cover coordinates in tern: spine at x = 0. R weave (height), G how much the dye is rubbed off, B blotches, A dents and folds. */
const CLOTH_FS = NOISE + `
void main(){ vec2 p=vUv*vec2(${PAGE_W}.0,${PAGE_H.toFixed(2)}); vec2 w=p*11.5+0.35*vec2(vn(p*3.0),vn(p*3.0+9.0)); vec2 c=floor(w), f=fract(w);
  float over=mod(c.x+c.y,2.0); vec2 th=vec2(0.72+0.5*h1(vec2(c.x,1.0)),0.72+0.5*h1(vec2(2.0,c.y))); float warp=sqrt(max(0.0,1.0-pow((f.x-0.5)*2.05,2.0)))*th.x, weft=sqrt(max(0.0,1.0-pow((f.y-0.5)*2.05,2.0)))*th.y;
  float weave=over>0.5?max(warp,weft*0.55*(0.4+0.6*abs(f.y-0.5))):max(weft,warp*0.55*(0.4+0.6*abs(f.x-0.5))); weave*=0.9+0.2*h1(c+5.0);
  vec2 d=min(p,vec2(${PAGE_W}.0,${PAGE_H.toFixed(2)})-p); d.x=${PAGE_W}.0-p.x; float e=min(d.x,d.y); float corner=length(max(vec2(2.4)-d,0.0));
  float rag=fb(p*0.9), mid=fb(p*2.6+3.0), soft=fb(p*0.22+8.0);
  float rub=smoothstep(0.40,-0.10,e+(rag-0.40)*0.7+(mid-0.5)*0.45)*0.95+smoothstep(1.3,2.7,corner+(mid-0.5)*1.2)*0.8;
  rub+=0.27*smoothstep(0.45,0.75,rag*0.5+mid*0.5)*smoothstep(0.35,0.70,soft); rub+=0.22*smoothstep(3.2,0.3,e)*smoothstep(0.35,0.7,mid);
  float scr=0.0; for(int i=0;i<13;i++){ vec2 a=vec2(h1(vec2(float(i),11.0))*14.0+1.0,h1(vec2(float(i),12.0))*20.0+1.0); float t=h1(vec2(float(i),13.0))*3.14; vec2 g=vec2(cos(t),sin(t)); vec2 q=p-a; float l=dot(q,g), len=0.4+2.4*pow(h1(vec2(float(i),14.0)),2.0); float k=abs(dot(q,vec2(-g.y,g.x))+0.05*sin(l*2.0));
    scr=max(scr,smoothstep(0.045,0.0,k)*smoothstep(len,len*0.3,abs(l))*(0.35+0.65*vn(p*4.0))); }
  rub+=0.55*scr; rub*=0.30+1.05*weave;
  float dent=0.0; for(int i=0;i<4;i++){ vec2 a=vec2(h1(vec2(float(i),31.0))*12.0+2.0,h1(vec2(float(i),32.0))*18.0+2.0); dent+=exp(-dot(p-a,p-a)*(0.6+3.0*h1(vec2(float(i),33.0))))*(0.5-h1(vec2(float(i),34.0))); }
  float ring=abs(length((p-vec2(11.6,17.4))*vec2(1.0,1.03))-2.25-0.07*vn(p*2.0)); float stain=smoothstep(0.17,0.02,ring)*smoothstep(0.30,0.62,vn(p*0.6+2.0))*0.6;
  float blot=0.5+0.9*(fb(p*0.33+1.0)-0.5)+0.35*(fb(p*1.3)-0.5)-0.35*stain;
  o=clamp(vec4(weave*0.8,rub,blot,0.5+0.35*(soft-0.5)+0.35*dent-0.25*scr),0.0,1.0); }`;

function bake(gl: GL, grain: Tex, fs: string, w: number, h: number): Tex {
  const t = new Target(gl, w, h, { mips: true }), p = new Program(gl, FULL_VS, fs);
  gl.disable(gl.BLEND);
  t.bind(); p.use().set('uGrain', grain); drawFull(gl);
  gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  t.tex.genMips();
  gl.deleteProgram(p.prog);
  return t.tex;
}
export const bakeWood = (gl: GL, grain: Tex) => bake(gl, grain, WOOD_FS, 2048, 1536);
export const bakeCloth = (gl: GL, grain: Tex) => bake(gl, grain, CLOTH_FS, 1440, 2002);
