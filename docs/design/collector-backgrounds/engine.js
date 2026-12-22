// Proposed Collector backgrounds: a review draft, not used by the game.
const KIT=`precision highp float;
uniform vec2 S;        // picture size in pixels
uniform float t;       // seconds
uniform sampler2D tx;  // the Collector's own portrait, as pixel art
float A, T;            // half height (u units) and distance down from the top edge
#define PX (2./S.x)
#define TAU 6.2831853
#define sat(x) clamp(x,0.,1.)
float ss(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);} // works with a > b too
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.1030)+.017);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.+p.y*91.);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s/.94;}
float ci(vec2 p,float r){return length(p)-r;}
float el(vec2 p,vec2 r){return (length(p/r)-1.)*min(r.x,r.y);}
float bx(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)));}
float gl(float d,float k){return exp(-max(d,0.)*k);}
vec3 g3(vec3 a,vec3 b,vec3 c,float x){return x<.5?mix(a,b,x*2.):mix(b,c,x*2.-1.);}
void ov(inout vec3 c,vec3 k,float d){if(d<0.)c=k;}
vec2 sn(vec2 c){return floor(c/PX+.5)*PX;}
// the portrait at c, n pixels wide (its own size, so its pixels land on the scene's grid); f = -1 flips it
vec4 sp(vec2 p,vec2 c,float n,float f){vec2 q=(p-sn(c))/(n*PX);q.x*=f;q+=.5;if(q.x<0.||q.y<0.||q.x>=1.||q.y>=1.)return vec4(0);vec4 k=texture2D(tx,q);k.a=step(.5,k.a);return k;}
// drifting specks on a jittered grid: g spacing, v velocity, z half size, den how many
float mo(vec2 p,float g,vec2 v,float z,float sd,float den){p-=v*t;vec2 c=floor(p/g),f=p-c*g;float h=h2(c+sd);if(h>den)return 0.;vec2 o=(vec2(h2(c+sd+17.),h2(c+sd+41.))*.6+.2)*g;o.x+=sin(t*.9+h*70.)*g*.16;vec2 d=abs(f-o);return step(max(d.x,d.y),z)*(.6+.4*sin(t*1.7+h*90.));}
float st(vec2 p,float g,float den){vec2 c=floor(p/g),f=p-c*g;float h=h2(c+5.);if(h>den)return 0.;vec2 o=(vec2(h2(c+19.),h2(c+47.))*.7+.15)*g;vec2 d=abs(f-o);float b=.35+.65*pow(.5+.5*sin(t*(.4+h*3./den)+h*200.),3.);float m=max(d.x,d.y);return step(m,PX*.6)*b+step(min(d.x,d.y),PX*.5)*step(m,PX*2.2)*step(h,den*.15)*b*b*.6;}
// ragged ridge line: height of a far range at x
float rg(float x,float k,float sd){return fb(vec2(x*k+sd*9.7,sd));}
// market rooftops: x = height, y = 1 where a window is lit
vec2 rf(vec2 p,float k,float sd){float c=floor(p.x*k),f=fract(p.x*k),h=h1(c+sd),hh=.05+.11*h+.05*h1(c+sd+9.)*(1.-abs(f-.5)*2.);vec2 w=vec2(p.x*k*9.,p.y*k*8.),wf=fract(w);float on=step(.3,wf.x)*step(wf.x,.7)*step(.3,wf.y)*step(wf.y,.8)*step(.8,h2(floor(w)+sd));return vec2(hh,on);}
vec3 orb(vec2 p,float r,vec3 li,vec3 dk){float d=length(p)/r;vec2 q=p/r;float m=fb(q*2.3+4.);float l=.78+.3*dot(q,vec2(-.55,.6))-.5*pow(d,5.);l-=.3*ss(.5,.62,m);l-=.13*step(length(q-vec2(.35,-.3)),.2)+.1*step(length(q-vec2(-.35,-.05)),.13)+.1*step(length(q-vec2(.1,.5)),.1);return mix(dk,li,sat(l));}
vec2 lan(vec2 p,vec2 c,float s){p-=c;float b=el(p,vec2(.72,.9)*s);float cap=bx(p-vec2(0,s*.95),vec2(.35,.14)*s);float cb=bx(p+vec2(0,s*.95),vec2(.35,.14)*s);float body=b<0.?(.65+.35*step(.25,fract(p.y/s*2.2+.1)))*(1.-.45*abs(p.x)/s/.72):0.;return vec2(body,min(cap,cb)<0.?1.:0.);}
`;
// One WebGL canvas draws every scene; each card copies the picture it asked for.
function makeEngine(KIT,SPRITES){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  // #rrggbb in a scene's source becomes a colour
  const colours=s=>s.replace(/#([0-9a-f]{6})\b/gi,(_,h)=>'vec3('+[0,2,4].map(i=>(parseInt(h.slice(i,i+2),16)/255).toFixed(4)).join(',')+')');
  // The finish: 20 light steps with an ordered 4x4 dither, so every glow and sky stays pixel art.
  const MAIN='\nfloat b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);}\nvoid main(){vec2 f=floor(gl_FragCoord.xy);A=S.y/S.x;vec2 p=(f+.5-S*.5)*PX;T=A-p.y;vec3 c=at(p);'
    +'c*=1.-.22*smoothstep(.75,1.35,length(p));float d=b2(f*.5)*.25+b2(f);gl_FragColor=vec4(floor(clamp(c,0.,1.)*20.+d*.94+.03)/20.,1.);}';
  const sh=(ty,src)=>{const s=gl.createShader(ty);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const progs={},tex={};
  return {canvas,gl,
    load(id){return tex[id]?tex[id].p:(tex[id]={t:gl.createTexture()},tex[id].p=new Promise(ok=>{const im=new Image();im.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex[id].t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ok()};im.onerror=ok;im.src=SPRITES[id]}))},
    compile(id,src){if(progs[id])return'';try{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,colours(KIT+src)+MAIN));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));progs[id]={p,a:gl.getAttribLocation(p,'a'),S:gl.getUniformLocation(p,'S'),t:gl.getUniformLocation(p,'t'),tx:gl.getUniformLocation(p,'tx')};return''}catch(e){return String(e.message||e)}},
    draw(id,W,H,time,art=id){const q=progs[id];if(!q)return false;if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
      gl.viewport(0,0,W,H);gl.useProgram(q.p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(q.a);gl.vertexAttribPointer(q.a,2,gl.FLOAT,false,0,0);gl.uniform2f(q.S,W,H);gl.uniform1f(q.t,time);gl.activeTexture(gl.TEXTURE0);if(tex[art])gl.bindTexture(gl.TEXTURE_2D,tex[art].t);gl.uniform1i(q.tx,0);gl.drawArrays(gl.TRIANGLES,0,3);return true}
  };
}
