// Proposed Collector backgrounds: a review draft, not used by the game.
const SC={};
SC.tax_man={place:"The counting house",see:"A long abacus does the sums above the Loom, bead by bead. Paper tapes unroll down both sides, and a lamp swings over walls of figures.",glsl:`
float dig(vec2 q,float sd){vec2 c=floor(q),f=floor(fract(q)*vec2(5.,8.));if(f.x>2.||f.y>4.)return 0.;float h=h2(c+sd);float i=f.y*3.+f.x;float on=mod(f.y,2.)<.5?1.:(f.x==1.?0.:1.);if(on<.5)return 0.;return step(.22,h1(floor(h*40.)+i*3.));}
vec3 at(vec2 p){
 float sw=sin(t*.7)*.16;vec2 L=vec2(sw,A+.25);float cone=ss(.75,.0,abs(atan(p.x-L.x,L.y-p.y)-sw*.5));
 float lit=cone*(.35+.65*gl(length(p-L)-.3,.9));
 // ledger wall: ruled pages in tall frames
 float cw=.19;float ci0=floor(p.x/cw),fx=fract(p.x/cw);
 vec3 c=mix(#120c0e,#3a2a24,lit);
 float page=step(.07,fx)*step(fx,.93);
 c=mix(c,mix(#1f1617,#7a5f48,lit),page);
 vec2 q=vec2((p.x-ci0*cw-.022)/(5.*PX),(p.y-t*(.018+.012*h1(ci0)))/(8.*PX));
 float row=floor(q.y);
 c=mix(c,c*.72,page*step(fract(q.y),.13));
 float skip=step(.25,h2(vec2(row,ci0)))*step(.25+h1(ci0+row)*.35,fx)*step(fx,.88);
 float d=dig(q,ci0*3.)*skip*page;
 float hot=step(.9,h2(vec2(row,ci0+7.)));
 c=mix(c,mix(mix(#59443a,#f1dcb4,lit),#ffcf6a,hot),d);
 // paper tapes unroll down both sides
 for(int j=0;j<2;j++){float s=float(j)*2.-1.;float x=p.x-s*.436-.004*sin(p.y*7.+t*.8+s);float pd=abs(x)-.036;if(T>.2){c*=1.-.45*gl(max(pd,0.),45.);if(pd<0.){float sc=p.y+t*.05;vec3 k=mix(#a88a66,#fbeccb,.35+.65*lit);k*=.86+.16*sat(.5-x*16.);vec2 g=vec2((x+.030)/(4.*PX),sc/(8.*PX));float rw=floor(g.y);float dd=dig(vec2(g.x*1.25,g.y),rw+s*9.);float tot=step(mod(rw,9.),.5);k=mix(k,tot>.5?#c8283c:#5a3a34,dd*step(.10,h1(rw+s)));if(mod(rw,9.)>7.5&&fract(g.y)<.2)k=#5a3a34;k=mix(k,k*.7,step(-.006,pd));c=k;}}}
 // the abacus: beads count themselves
 float rt=T;if(rt<.262){float w=.083;float rx=p.x/w;float ri=floor(rx);float x=p.x-(ri+.5)*w;vec3 k=mix(#1c0f10,#4a2c20,lit*.8);if(rt>.03&&rt<.245)c=mix(c,k,.72);
  if(abs(x)<.0045)c=mix(#8a5a28,#ffe0a0,step(x,.0));float tt=t*(.22+.12*h1(ri))+h1(ri+5.)*9.;float k0=floor(h1(ri*3.+floor(tt))*6.),k1=floor(h1(ri*3.+floor(tt)+1.)*6.);float sl=ss(.72,.92,fract(tt));
  for(int j=0;j<5;j++){float f=float(j);float up=mix(step(f+.5,k0),step(f+.5,k1),sl);float by=mix(.233-.0145-.0285*(4.-f),.047+.0145+.0285*f,up);vec2 q=vec2(x,by-rt);float d=max(abs(q.x)*.42+abs(q.y)-.0185,abs(q.y)-.0135);vec3 a=f<1.5?#d8323c:f<3.5?#e89a34:#2f8f80;ov(c,#140a0c,d-.003);if(d<0.){c=a*(.62+.55*lit);c=mix(c,#fff0d0,step(abs(q.y-.0055),.0022)*step(abs(q.x+.006),.012)*.85);c*=1.-.4*step(q.y,-.007);}}
  for(int j=0;j<2;j++){float y=j==0?.022:.248;float d=abs(rt-y)-.016;ov(c,#140a0c,d-.004);if(d<0.){c=mix(#5a2a1c,#a8623a,fb(vec2(p.x*4.,rt*90.))*.7+.3*lit);c=mix(c,#e8b070,step(d,-.0)*step(rt,y-.011));vec2 rv=vec2(x,rt-y);ov(c,#ffd070,length(rv)-.007);}}}
 c+=#ffdca8*mo(p,.13,vec2(.004,.012),PX*.6,3.,.5)*lit*.6;
 return c;}`};

SC.fog={place:"The drowned village",see:"Rooftops and pines drift in and out of rolling banks. The fog winds slowly into itself behind the Loom, like water going down a drain.",glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(0,A-.545);vec2 q=p-m;float r=length(q*vec2(.86,1.05)),a=atan(q.y,q.x);
 vec3 c=mix(#5f5f70,#1d1c2a,sat(T/(2.*A)*1.1));
 float w=sin(3.*a-7.*log(r+.05)-t*.45+1.2*fb(q*3.))*.5+.5;w*=ss(1.15,.30,r);
 c=mix(c,#b9b8c0,w*.66);c+=#d8d6da*gl(r,7.)*.25;
 for(int i=0;i<4;i++){float f=float(i);float sp1=(.01+.012*f)*t;
  float x=p.x+sp1+f*3.3;vec3 k=mix(#6e6d7c,#0f0e18,f/3.);
  float base=A-.5-.27*f;
  vec2 rr=rf(vec2(x,p.y-base),2.6-.3*f,f*31.);float tr=0.;
  float tc=floor(x*4.+.5),tx1=(x*4.+.5-tc-.5)/4.;float th=.24+.12*h1(tc+f*7.);float ty=(p.y-base)/th;
  if(h1(tc*3.+f)>.45&&ty<1.)tr=step(abs(tx1),(1.-ty)*.075*(.55+.45*fract(ty*-5.)));
  if(p.y<base+rr.x*1.7||tr>.5){c=k;if(rr.y>.5&&p.y<base+rr.x*1.5&&tr<.5&&p.y>base-.1)c=mix(k,#e8b87a,.35+.2*f);}
  float b=fb(vec2(x*1.7+t*.05*(1.+f*.5),p.y*4.5-f*2.+t*.02));
  float bank=ss(.36,.74,b)*ss(base+.34,base-.05,p.y);
  c=mix(c,mix(#a9a8b3,#4a495a,f/3.+.1),bank*.85);
 }
 c=mix(c,#b4b3be,w*w*.62*ss(.25,.42,r));
 return c;}`};

SC.ox={place:"The bull in the stars",see:"A bull made of stars crosses the sky over a field of ripe wheat. Light runs along his outline while the wind rolls through the grain.",glsl:`
float ear(vec2 q,float s){float d=1.;for(int i=0;i<4;i++){float f=float(i);vec2 z=vec2(abs(q.x)-.0065*s,q.y-(.012*f)*s);d=min(d,el(rot(.5)*z,vec2(.0048,.0105)*s));}return min(d,el(q-vec2(0,.05*s),vec2(.0045,.011)*s));}
#define L(a,b,c,d) {vec2 u=vec2(a,A-b),v=vec2(c,A-d);float e=sg(p,u,v);if(e<ln)ln=e;sr=min(sr,min(length(p-u),length(p-v)));pt=max(pt,gl(length(p-mix(u,v,fract(t*.35+a*3.))),60.)*step(e,.004));}
vec3 at(vec2 p){
 vec3 c=g3(#0b0f2c,#2c2458,#c8704a,sat(T/.62));c=mix(c,#ffc070,.55*ss(.36,.60,T));
 float mw=fb(vec2(p.x*2.2+p.y*1.2+t*.006,p.y*4.-p.x*2.));c+=mix(#40306a,#6a4a6a,mw)*ss(.42,.8,mw)*ss(.5,.05,T)*.75;
 c+=#fff0e0*st(p,.045,.36)*ss(.5,.15,T)*.85;
 float ln=9.,sr=9.,pt=0.;
 L(.235,.075,.30,.055)L(.30,.055,.315,.015)L(.255,.085,.335,.085)L(.335,.085,.375,.045)L(.255,.085,.285,.13)L(.285,.13,.335,.165)L(.335,.165,.30,.185)L(.30,.185,.235,.15)
 L(.235,.075,.14,.045)L(.14,.045,-.06,.085)L(-.06,.085,-.24,.07)L(-.24,.07,-.305,.12)L(-.305,.12,-.33,.19)L(-.24,.07,-.255,.15)L(-.255,.15,-.225,.225)L(-.255,.15,-.06,.165)L(-.06,.165,.14,.17)L(.14,.17,.235,.15)L(.14,.17,.12,.23)L(.17,.165,.225,.20)
 c+=#8ab0ff*.34*gl(ln,34.);c=mix(c,#c8d8ff,step(ln,PX*.6)*.7);c+=#ffe8b0*pt;
 float tw=.75+.25*sin(t*1.7+p.x*30.);c+=#ffe0a0*.7*gl(sr,42.)*tw;ov(c,#fffbe8,sr-.0085*tw);
 float hz=A-.60;for(int i=0;i<2;i++){float f=float(i);float y=hz+.05-.03*f+.09*rg(p.x+f*2.,2.2+f,4.+f)*1.;if(p.y<y)c=mix(#8a4a4a,#5a2c3a,f);}
 for(int i=0;i<9;i++){float f=float(i);float s=.60+.13*f;float wv=sin(p.x*3.2-t*.95+f*.5)+.5*sin(p.x*7.-t*1.5+f);float y=hz+.03-.008*f*f-.046*f+.012*wv;float k=.022*s;float x0=p.x+.021*s*wv*sat((p.y-y+.10*s)/(.12*s))+f*.37;float id=floor(x0/k);vec2 q=vec2(x0-(id+.5)*k,p.y-y-.03*s*h1(id+f*17.));
  vec3 li=mix(#f0b868,#a85c30,f/7.),dk=mix(#b06a3c,#2c1424,f/7.);float gu=.5+.5*sin(p.x*3.2-t*.95+f*.5);
  if(q.y<.0){float dd=-q.y;c=mix(dk,dk*.45,sat(dd*4./s));if(abs(q.x)<PX*.7)c=mix(li*.8,dk*.6,sat(dd*5./s));}
  float d=ear(q,s);ov(c,dk*.55,d-PX*.9);ov(c,li*(.78+.38*gu),d);ov(c,mix(li,#fff0b8,.6),max(d,-q.x-.001)+step(gu,.5));}
 c+=#ffd890*mo(p,.13,vec2(.05,.012),PX*.8,2.,.5)*ss(.2,.6,T);
 return c;}`};

SC.weaver={place:"Under the great cloth",see:"Silk crosses on the diagonal as far as you can see. The Weaver hangs from its own thread, and light runs down each strand it plucks.",glsl:`
float cloth(vec2 p,float k,out float over,out float puls,out float shade){
 vec2 q=vec2(p.x+p.y,p.x-p.y)*k;q+=.12*vec2(sin(q.y*.7+t*.5),sin(q.x*.6-t*.43));
 vec2 c=floor(q),f=abs(fract(q)-.5);float A1=step(f.x,.17),B1=step(f.y,.17);
 over=mod(c.x+c.y,2.);bool a=A1>.5&&(over<.5||B1<.5);bool b=B1>.5&&!a;
 float w=a?f.x:f.y;shade=1.-w*3.6;float id=a?c.x*1.7:c.y*2.3+50.;float along=a?q.y:q.x;
 float under=(A1*B1>.5)?1.:.0;if(a&&over>.5)shade*=.8;
 shade*=1.-.45*step(.17,a?f.y:f.x)*step(a?f.y:f.x,.27);
 float ph=fract(along*.045-t*(.09+.08*h1(id))+h1(id+3.));puls=pow(ph,14.)*step(.45,h1(id+9.));
 return (a||b)?1.:0.;}
vec3 at(vec2 p){
 float o,u,s;vec2 hub=vec2(.0,A-.14);
 vec3 c=mix(#2c1a17,#0a0608,sat(length(p-vec2(0,A*.7))*1.0));
 c+=#8a4a2a*.35*gl(length(p-vec2(0,A)),2.2);
 float m=cloth(p*rot(.05)+vec2(t*.006,0.),15.,o,u,s);
 c=mix(c,mix(#1d1110,#5a3a2c,s),m*.8);c+=#e8a860*u*m*.5;
 m=cloth(p+vec2(0,t*.01),6.5,o,u,s);
 float sh=cloth(p+vec2(.02,t*.01+.03),6.5,o,u,s);c*=1.-.4*sh;
 m=cloth(p+vec2(0,t*.01),6.5,o,u,s);
 float li=.35+.65*gl(length(p-hub)-.1,1.5);
 vec3 k=mix(#3a221b,#d8b48c,sat(s*li*1.15));k=mix(k,#ffe2a8,sat(u*1.6));
 c=mix(c,k,m);c+=#ffb860*u*m*.35;
 float bob=.018*sin(t*.8);vec2 w=vec2(.02*sin(t*.5),A-.13+bob);
 ov(c,#f4dcb8,max(abs(p.x-w.x*(A-p.y)/.13)-PX*.7,w.y-p.y+.0));
 c*=1.-.55*gl(length((p-w)*vec2(.8,1.))-.12,18.);
 vec4 z=sp(p,w,128.,1.);if(z.a>.5)c=z.rgb*1.55+#2a1208;
 float ey=0.;for(int i=0;i<4;i++){vec2 e=p-sn(w+vec2(-.052+.034*float(i),.035-.012*mod(float(i),3.)));ey=max(ey,step(max(abs(e.x),abs(e.y)),PX*1.2)*step(.06,abs(sin(t*.4+float(i)*.12))));}
 c=mix(c,#ffcf6a,ey);
 c+=#ffdca0*st(p,.12,.3)*.6;
 return c;}`};

SC.glutton={place:"Inside the smile",see:"You are already in his mouth. Two rows of teeth close slowly on the Loom while sparks and heat are pulled down his throat.",glsl:`
float teeth(vec2 q,float n,out float shade){ // q.x along the gum, q.y length down from the gum
 float x=q.x*n,i=floor(x),f=fract(x)-.5;float L=.15+.035*h1(i)-.03*step(1.5,mod(i,4.));
 float w=.46-.1*sat(q.y/L-.5);float d=max(abs(f)-w,(q.y-L+.05*pow(abs(f)*2.,3.))*n);
 shade=.62+.5*(-f)+.25*(q.y/L)-.3*step(q.y,.03);return d;}
vec3 at(vec2 p){
 float ch=.022*sin(t*.9)+.012*sin(t*2.1);
 vec2 q=p-vec2(0,.05);float r=length(q*vec2(.85,1.15)),a=atan(q.y,q.x);
 float v=sin(5.*a+8.*log(r+.08)+t*1.1)*.5+.5,n=fb(vec2(cos(a+log(r+.1)*1.6),sin(a+log(r+.1)*1.6))*1.7+vec2(0.,log(r+.05)*2.5+t*.35));
 vec3 c=mix(#14040c,#7a1c26,ss(.1,1.,r)*(.35+.65*v));c=mix(c,#ff8a3a,ss(.52,.85,n*.7+v*.3)*ss(1.1,.35,r)*.85);
 c=mix(c,#080208,ss(.24,.02,r));
 float sr=mo(vec2(a*.35,log(r+.02)*.35),.05,vec2(.004,-.09),.003,2.,.35);c+=#ffd08a*sr;
 // cheeks
 float ck=abs(p.x)-(.78-.25*p.y*p.y);c=mix(c,mix(#8a2a30,#3a0e1a,sat(ck*3.)),ss(-.03,.03,ck+.02*sin(p.y*20.+t)));
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;float y=s>0.?T:A+p.y;float gum=.022+.17*p.x*p.x+(s>0.?ch:-ch*.6)+.02*step(s,0.);
  float sh;float d=teeth(vec2(p.x+.045*s,y-gum),7.2,sh);
  c*=1.-.5*step(y-gum,.25)*ss(.25,.14,y-gum);
  if(d<0.&&y>gum-.03)c=mix(mix(#8a4a3a,#f3c890,sat(sh*1.4)),#fff4dc,ss(.72,1.,sh));
  float gd=y-gum-.022-.014*cos((p.x+.045*s)*7.2*TAU);if(gd<0.){c=mix(#e2604a,#7a1c2c,sat(-gd*13.));c=mix(c,#ffb08a,step(.7,ns(p*vec2(14.,60.)+3.))*step(-gd,.03));}
 }
 float dr=0.;for(int i=0;i<3;i++){float f=float(i);float x=(h1(f+2.)-.5)*1.1;float k=fract(t*.07+f*.37);float y0=A-.19-.17*x*x;float l=.5*k*k;vec2 z=p-vec2(x+.03,y0);dr=max(dr,step(abs(z.x),PX*(z.y<-l+.02?1.8:.8))*step(-l,z.y)*step(z.y,0.));}
 c=mix(c,#ffd8b0,dr*.75);
 return c;}`};

SC.thief={place:"Rooftop, lights going out",see:"The moon wears his mask. A searchlight hunts along the rooftops and finds nobody, and windows go dark just ahead of it.",glsl:`
vec3 at(vec2 p){
 float run=fract(t*.055);float x0=-1.25+2.5*run;
 vec3 c=mix(#1b1726,#4a4256,sat(T*1.5));
 c+=#e8e0e8*st(p,.07,.25)*ss(.4,.0,T);
 float s=ci(p-vec2(-.24,A-.17),.27);c=mix(c,#a89aa8,gl(s,6.)*.5);
 vec4 m=sp(p,vec2(-.24,A-.16),128.,1.);if(m.a>.5)c=mix(m.rgb,#d8ccd0,.18);
 float cl=fb(vec2(p.x*2.-t*.03,T*8.+t*.01));c=mix(c,#2a2433,ss(.52,.7,cl)*.8*ss(.5,.1,T));
 // searchlight
 vec2 L=vec2(.75,-A*.5);float la=atan(x0-.22+.1*sin(t*.8)-L.x,A-.2-L.y);vec2 d=p-L;float aa=atan(d.x,d.y)-la;float bm=ss(.085,.05,abs(aa))*gl(length(d),.45);c+=#fff0c8*bm*.34;
 for(int i=0;i<3;i++){float f=float(i);float base=A-.42-.2*f;float k=2.2-.35*f;vec2 w=rf(vec2(p.x+f*.37,p.y-base),k,f*17.+4.);vec3 col=mix(#352e3f,#0c0912,f/2.);
  float hh=base+w.x*1.2;if(p.y<hh){c=mix(col,col*1.35,ss(.02,.0,hh-p.y));c+=#fff0c8*bm*.1;float wx=(floor((p.x+f*.37)*k*4.)+.5)/(k*4.)-f*.37;float dark=step(wx,x0-.03)*step(x0-.9,wx);if(w.y>.5&&hh-p.y>.03)c=mix(#f2c27a,#1c1824,dark);}}
 // the ridge above the Loom
 float rd=A-.232+.012*step(.5,fract(p.x*1.7))-.0;float tile=fract(p.x*24.+step(.5,fract(T*20.))*.5);
 if(p.y<rd&&p.y>rd-.075){c=mix(#1f1a28,#3a3346,step(.15,tile)*step(.25,fract(T*20.)));ov(c,#8a7e92,rd-p.y-PX*1.2);}
 return c;}`};

SC.crooked={place:"The broken gallery",see:"One candlelit hall in a few dozen slivers of glass, each holding it at the wrong angle. Something in the mirror grins, then moves to another piece.",glsl:`
vec3 hall(vec2 p){
 float y=abs(p.y);vec3 c=mix(#5a2c26,#1a0e16,sat(y*1.6));float z=.16/max(y,.04);
 if(p.y<-.06){float ck=mod(floor(p.x*z*5.+40.)+floor(z*6.+t*.2),2.);c=mix(#2a161c,#9a5c34,ck)*sat(1.35-z*.3);}
 if(p.y>.3)c=mix(#2a1620,#6a3a28,step(.5,fract(p.x*z*4.)))*sat(1.35-z*.3);
 float k=3.4;float fx=(fract(p.x*k)-.5)/k,id=floor(p.x*k);
 float arch=min(bx(vec2(fx,p.y-.05),vec2(.085,.11)),ci(vec2(fx,p.y-.16),.085));ov(c,#d89a4a,arch-.014);ov(c,mix(#2b1a2a,#7a4a3a,sat(p.y*3.)),arch);
 vec2 q=vec2(fx,p.y-.075);float fl=el(q-vec2(.004*sin(t*5.+id*2.),0.),vec2(.013,.034+.005*sin(t*7.+id)));
 c+=#ffb050*.6*gl(fl,12.);ov(c,#fff0c0,fl);ov(c,#e8d0a8,bx(q-vec2(0,-.07),vec2(.013,.035)));return c;}
vec3 at(vec2 p){
 vec2 cc=vec2(.1,A-.17);float b1=9.,b2=9.;float id=0.;vec2 n1=vec2(0),n2=vec2(0);
 for(int i=0;i<34;i++){float f=float(i);float a=f*2.39996+.5*h1(f);float r=.045+1.28*pow(f/33.,1.25);vec2 o=cc+r*vec2(cos(a)*1.1,sin(a)*.8);float d=dot(p-o,p-o);if(d<b1){b2=b1;n2=n1;b1=d;n1=o;id=f;}else if(d<b2){b2=d;n2=o;}}
 float h=h1(id+2.),g=h1(id+31.);float e=(b2-b1)/(2.*length(n2-n1));
 float dr=.03*sin(t*.4+h*20.);
 vec2 q=rot((h-.5)*1.3+dr)*(p-n1)*(.75+.5*g)+vec2(h*3.+t*.012*(g-.5),.07*(g-.5)*2.+.05);if(g>.5)q.x=-q.x;
 vec3 c=hall(q);
 float ft=t*.2+h*5.,k=floor(ft);float show=step(.6,h1(k*3.1+id))*ss(0.,.12,fract(ft))*ss(1.,.88,fract(ft));
 vec4 f=sp(rot((h-.5)*.7)*(p-n1),vec2(.0,-.01),128.,g>.5?-1.:1.);if(f.a>.5)c=mix(c,f.rgb*1.5+#2a120a,show);
 c*=.6+.6*g;float sw=fract((p.x-p.y)*1.1+h*2.-t*.045);c+=#ffe9c0*.13*step(sw,.12)+#ffe9c0*.08*step(.16,sw)*step(sw,.19);
 vec2 nd=normalize(n2-n1);float hi=sat(.5+.7*dot(nd,vec2(.5,-.8)));
 ov(c,mix(#6a4632,#fff2d0,hi),e-.0115);ov(c,#0c060a,e-.0055);
 c+=#ffcf8a*.3*gl(length(p-cc),13.);
 return c;}`};

SC.ash={place:"Where the hill was",see:"A buried mountain still burning inside. Its veins pulse, a plume lifts off the peak behind the Loom, and ash falls without stopping.",glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#1a1620,#4a3340,#8a4a3a,sat(T/.95));
 vec2 pk=vec2(.02,A-.17);
 float w=.12+.9*max(0.,p.y-pk.y);vec2 q=p-pk;float n=fb(vec2(q.x*3.4-sign(q.x)*.0,q.y*3.-t*.16)+vec2(0,3.));
 float pl=fb(vec2((q.x-.25*q.y+.05*sin(t*.2))*3.4+n*1.4,q.y*2.6-t*.13));float sm1=ss(.33,.6,pl)*ss(1.,.05,abs(q.x-q.y*.55-.10*(fb(vec2(q.y*9.-t*.35,3.))-.5)*sat(q.y*9.))/(.04+1.35*max(q.y,0.)))*ss(-.045,.01,q.y);
 float hz=fb(vec2(p.x*1.3+t*.025,T*3.4));c=mix(c,#2b2430,ss(.45,.7,hz)*.75);
 c=mix(c,mix(#ff9a54,#4b3a46,sat(q.y*7.+pl*.5)),sm1);
 c+=#ff7a3a*.6*gl(length(q*vec2(.7,1.)),6.);
 float bk=A-.42+.12*rg(p.x,2.6,4.);if(p.y<bk)c=mix(#33283a,#4a3340,sat((bk-p.y)*3.));
 float hh=pk.y-.55*pow(abs(q.x),.78)+.05*(rg(p.x,7.,2.)-.5)+(abs(q.x)<.06?-.02:0.);
 if(p.y<hh){float dep=hh-p.y;c=mix(#3c343f,#15111a,sat(dep*2.2));c=mix(c,#5a4c56,step(.62,fb(p*vec2(9.,14.)+7.))*step(q.x,.02)*.5);
  vec2 v=vec2(q.x*2.6+.4*fb(p*4.),q.y*1.5);float a=abs(fb(v*2.2+vec2(5.,1.))-.5);float pu=.55+.45*sin(t*.8+q.y*9.+fb(p*3.)*5.);
  float ve=ss(.05,.0,a)*gl(dep*.0+length(q)*.9,1.);c=mix(c,mix(#c8402a,#ffc070,ss(.02,.0,a)),ve*pu);c+=#ff5a2a*.32*ss(.14,.0,a)*pu*gl(length(q),1.2);}
 float fg=-A*.52+.14*rg(p.x,3.,8.);if(p.y<fg){c=mix(#5a525e,#1d1922,sat((fg-p.y)*7.));c+=#ff8a4a*.5*step(.975,h2(floor(p/PX/2.)))*(.5+.5*sin(t*1.4+p.x*40.));}
 c=mix(c,#c8b8c0,.75*mo(p,.09,vec2(-.02,-.055),PX*.6,1.,.55));c=mix(c,#e8dce0,.8*mo(p,.17,vec2(-.035,-.1),PX*1.1,6.,.5));
 c+=#ffb060*mo(p,.2,vec2(.02,.09),PX*.9,9.,.4);
 return c;}`};

SC.hollow_monk={place:"The hood",see:"The Loom hangs inside an empty hood the size of a temple. Folds breathe, incense threads upward, and where a face should be there are only stars.",glsl:`
vec3 at(vec2 p){
 float br=1.+.012*sin(t*.6);vec2 q=(p-vec2(0,.02))/br;float ax=abs(q.x);
 float top=A-.13;float w=.475*sqrt(sat((top-q.y)/(top+.1)));w=q.y>top?top-q.y:q.y<-.1?.475-.35*max(0.,-q.y-.22):w;
 float d=(ax-w)*.8;                                        // inside the hood when below 0
 float a=2.*atan(q.x,q.y+.85);
 float fo=sin(d*46.+1.6*fb(vec2(a*2.5,d*3.))*4.+.25*sin(t*.5+a*3.));
 vec3 c=mix(#3a2820,#8f6a50,sat(.5+.5*fo));c=mix(c,#d0a27a,ss(.75,1.,fo)*.55*sat(.9-q.x*.8+q.y*.4));
 c*=mix(1.15,.25,sat(d*2.1));c=mix(c,#c99a74,ss(.034,.02,d));c=mix(c,#5b3f31,ss(.008,.0,abs(d-.034)));
 vec3 v=mix(#0a0709,#1b1316,fb(q*3.+vec2(t*.02,0.)));
 v+=#e8c8a0*st(q-vec2(0,t*.004),.062,.33)*1.1;
 v+=#7a4a3a*.35*fb(vec2(q.x*2.+t*.03,q.y*3.-t*.02))*ss(.3,-.4,q.y);
 float dk=ss(-.16,.0,d);v*=1.-.7*dk;
 for(int i=0;i<2;i++){float s=float(i)*2.-1.;float x=q.x-s*.425-.028*sin(q.y*9.-t*.9+s)*sat(q.y+.35)-.012*sin(q.y*23.-t*1.6);v+=#d8c0b0*.5*ss(.012,.0,abs(x))*sat(.8-q.y*1.2)*step(-A+.12,q.y)*(.6+.4*sin(q.y*31.-t*2.));}
 c=mix(c,v,step(d,0.));
 float fy=-A+.09;if(p.y<fy+.012*sin(p.x*3.)){float dd=fy-p.y;float rp=sin(length(vec2(p.x,dd*6.))*38.-t*1.3)*.5+.5;c=mix(#1a100e,#5a3c2e,rp*ss(1.1,.1,abs(p.x))*.8);}
 for(int i=0;i<11;i++){float f=float(i)-5.;float hh=.035+.045*h1(f+2.);vec2 e=p-vec2(f*.165+.02*h1(f),fy+.0-.02*h1(f+7.));ov(c,mix(#a8865f,#ead2a8,sat(e.y/hh)),bx(e-vec2(0,hh*.5),vec2(.012,hh*.5)));float fl=el(e-vec2(.002*sin(t*5.+f*3.),hh+.02),vec2(.007,.018+.003*sin(t*6.+f*2.)));c+=#ff9a44*.38*gl(fl,15.);ov(c,#fff0c0,fl);}
 return c;}`};

SC.ink_thief={place:"The inkwell",see:"Thick ink folds over itself and swallows a page of gold writing. The letters lift, bend and go under.",glsl:`
float gly(vec2 q){vec2 c=floor(q),f=floor(fract(q)*vec2(7.,9.));if(f.x>4.||f.y>6.)return 0.;float m=abs(f.x-2.);float h=h2(c+3.);return step(.5,h1(floor(h*60.)+m*3.+f.y*11.));}
vec3 at(vec2 p){
 vec2 q=p*1.5+vec2(0,t*.018);
 vec2 w=vec2(fb(q+vec2(0,t*.05)),fb(q+vec2(5.2,1.3-t*.04)));
 vec2 w2=vec2(fb(q+2.4*w+vec2(1.7,9.2)),fb(q+2.4*w+vec2(8.3,2.8)+t*.03));
 float n=fb(q+2.6*w2);
 float line=sin((n*1.7+w.x*.9+q.y*.35)*21.);float band=line*.5+.5;
 // the page beneath
 vec2 g=p+(w-.5)*.10;vec3 pg=mix(#b98a5e,#ecd0a0,fb(g*4.));float cw=step(abs(fract(g.x*4.5)-.5),.36);
 float gl1=gly(vec2(g.x/(7.*PX),(g.y+t*.012)/(9.*PX)))*cw;pg=mix(pg,#5a2c1c,gl1*.85);pg*=.75;
 float cover=ss(.47,.50,n*.8+w.y*.35-.05*sin(t*.25)+.18*ss(.1,.9,length(p*vec2(.8,1.)))-.16*gl(abs(p.y-(A-.17)),5.));
 vec3 ink=mix(#050304,#24161a,band);ink=mix(ink,#8a4c3a,ss(.80,.93,band)*.8);ink=mix(ink,#ffc09a,ss(.955,.985,band)*sat(w2.x*2.-.55));
 float ed=ss(.44,.475,n*.8+w.y*.35-.05*sin(t*.25)+.18*ss(.1,.9,length(p*vec2(.8,1.)))-.16*gl(abs(p.y-(A-.17)),5.));
 vec3 c=mix(pg,#1a0c0c,ed);c=mix(c,ink,cover);
 // letters floating on the ink
 for(int i=0;i<9;i++){float f=float(i);float k=fract(t*.035+h1(f));vec2 o=vec2((h1(f+3.)-.5)*1.7+.06*sin(t*.4+f*2.),mix(-A,A,k));vec2 z=(p-sn(o))/(PX*2.)+vec2(3.5,4.5);if(z.x>0.&&z.y>0.&&z.x<7.&&z.y<9.)c=mix(c,#ffc66a,gly((z+vec2(f*7.,0))/vec2(7.,9.))*sin(k*3.14)*.95);}
 // drips
 for(int i=0;i<12;i++){float f=float(i);float x=(f-5.5)*.17+.05*h1(f);float l=.05+.13*h1(f+5.)*(.65+.35*sin(t*.35+f*2.));float dx=abs(p.x-x);float d=min(max(dx-.017-.02*sat(1.-T/l*1.4),T-l),ci(p-vec2(x,A-l),.024));d=min(d,T-.018-.01*sin(p.x*17.+f));ov(c,#060304,d);if(d<0.&&p.x-x<-.006&&p.x-x>-.014&&T>.03)c=#b8705a;}
 return c;}`};

SC.gate={place:"The last gate",see:"Iron bars across a furnace sky. Chains run up both sides, and a padlock as big as a house swings over the Loom.",glsl:`
float chain(vec2 q){float y=fract(q.y*9.);float k=mod(floor(q.y*9.),2.);y-=.5;float a=k<.5?abs(el(vec2(q.x,y/9.),vec2(.026,.066)))-.0085:bx(vec2(q.x,y/9.),vec2(.008,.066));return a;}
vec3 at(vec2 p){
 float n=fb(vec2(p.x*2.4,p.y*2.2-t*.22)+.6*fb(p*3.-vec2(0,t*.3)));
 float hot=sat(n*1.5-.35+.35*(-p.y));
 vec3 c=g3(#2a0a16,#a82c36,#ffb060,hot);
 c+=#ff6a4a*.25*gl(length(p-vec2(0,-.2)),1.6);
 c+=#ffd090*mo(p,.12,vec2(.015,.12),PX*.7,2.,.5);
 float ry=.0;for(int i=0;i<4;i++){float f=float(i);ry+=ss(.10,.0,abs(sin(atan(p.x,p.y+A+.5)*9.+f*1.7+t*.06*(f-1.5))))*.12;}c+=#ff9060*ry*ss(-A,A,-p.y+.3);
 // back lattice, small and dark
 float bk=min(abs(fract(p.x*7.+.03*sin(t*.2))-.5)/7.-.006,abs(fract(p.y*5.)-.5)/5.-.005);ov(c,#3a0d1a,bk);
 // bars
 float k=6.5;float fx=(fract(p.x*k+.5)-.5)/k;float bar=abs(fx)-.027;
 float li=sat(.55-fx*17.);vec3 ir=mix(#1a0a14,#6e2a3e,li);ir=mix(ir,#e0707a,step(.93,li)*.8);
 ov(c,c*.55,abs(fx+.012)-.034);ov(c,ir,bar);
 for(int i=0;i<4;i++){float y=i==0?A-.055:i==1?A-.255:i==2?-A*.52:-A+.06;float d=abs(p.y-y)-.024;float l=sat(.5+(p.y-y)*22.);ov(c,c*.5,abs(p.y-y+.016)-.026);ov(c,mix(#240d18,#8a3246,l),d);ov(c,#f08a86,max(d,-(p.y-y-.019)));float rv=ci(vec2(fx,p.y-y),.0125);ov(c,#e8a06a,rv);ov(c,#5a1c2a,ci(vec2(fx-.003,p.y-y+.004),.0085));}
 // chains
 for(int i=0;i<2;i++){float s=float(i)*2.-1.;vec2 q=vec2(p.x-s*.437-.004*sin(t*.7+p.y*3.),p.y+t*.035*s);float d=chain(q);ov(c,#1a0810,d-.006);ov(c,mix(#8a5a44,#f0c07a,sat(.5-(q.x)*22.)),d);}
 // padlock
 float an=.09*sin(t*.85);vec2 h=rot(an)*(p-vec2(0,A-.055));
 float sh=max(abs(length(vec2(h.x,max(h.y+.045,0.)))-.058)-.013,-h.y-.10);
 ov(c,#1a0810,sh-.006);ov(c,mix(#6a5a60,#f0e0d8,sat(.4-h.x*7.)),sh);
 vec2 b=h-vec2(0,-.155);float bd=bx(b,vec2(.086,.068))-.012;
 ov(c,#1a0810,bd-.007);float gg=sat(.62-b.x*3.2+b.y*3.);ov(c,mix(#8a4a20,#ffd27a,gg),bd);ov(c,#5f2e18,abs(bd+.013)-.003);
 ov(c,#2a0f10,min(ci(b-vec2(0,.014),.019),bx(b-vec2(0,-.016),vec2(.008,.026))));
 c+=#ffb050*.5*gl(length(b-vec2(0,.01)),30.)*(.5+.5*sin(t*1.2));
 float gx=fract(t*.12)*1.4-.7;if(bd<0.)c+=#fff0c0*.5*ss(.02,.0,abs(b.x+b.y*.6-gx*.6));
 return c;}`};

SC.sleeper={place:"Asleep above the weather",see:"A masked moon breathes in a slow sea of cloud. Paper stars hang on threads from the top of the sky and turn as she sighs.",glsl:`
float puff(vec2 p,float k,float sd){float x=p.x*k+sd;float i=floor(x);float d=9.;for(int j=-1;j<=1;j++){float c=i+float(j)+.5;float r=.42+.3*h1(c);d=min(d,length(vec2(x-c-.25*(h1(c+7.)-.5),p.y*k-.12*h1(c+3.)))-r);}return min(d/k,p.y);}
vec3 at(vec2 p){
 float br=sin(t*.7);
 vec3 c=g3(#141032,#3b2456,#a85a68,sat(T/1.05));
 c+=#ffe8d0*st(p,.075,.3)*ss(.6,.1,T);
 vec2 m=p-vec2(0,A-.118-.006*br);float R=.185+.004*br;
 for(int i=0;i<3;i++){float f=float(i);c=mix(c,#e88a6a,.13*step(length(m),R+.05+.055*f+.012*br));}
 if(length(m)<R)c=orb(m,R,#ffeccb,#e08a66);
 vec4 k=sp(p,vec2(0,A-.118-.006*br),112.,1.);if(k.a>.5)c=mix(#1e1850,#9a8ae0,sat(dot(k.rgb,vec3(.4,.5,.1))*1.35-.1));
 // stitched lashes on the mask
 for(int i=0;i<2;i++){vec2 e=p-vec2(float(i)*.132-.066,A-.127-.006*br);float d=max(abs(length(e-vec2(0,.018))-.030)-.004,e.y-.004);ov(c,#2a1636,d);}
 for(int i=0;i<9;i++){float f=float(i);float x=(f-4.)*.205+.05*h1(f);if(abs(x)<.2)continue;float L=.05+.2*h1(f+4.);float an=.07*sin(t*.6+f*1.7);vec2 q=rot(an)*(p-vec2(x,A));ov(c,#c08a8a,max(abs(q.x)-PX*.55,-q.y-L));vec2 z=q+vec2(0,L+.022);z.x/=max(.18,abs(cos(t*.5+f)));float a=atan(z.x,z.y);float r=length(z)*(1.+.42*cos(a*5.+3.14));float s=r-.021;c+=#ffcf8a*.3*gl(s,26.);ov(c,mix(#ffb870,#fff0c8,step(0.,cos(t*.5+f))),s);}
 for(int i=0;i<6;i++){float f=float(i);float y=A-.47-.15*f+.013*sin(t*.7-f*.7);float d=puff(vec2(p.x+(.012+.01*f)*t*(mod(f,2.)*2.-1.)*.8+f*3.,p.y-y),3.2-.32*f,f*9.);vec3 hi=mix(#ffc4a0,#4a3470,f/5.);vec3 lo=mix(#a85a78,#1d1640,f/5.);if(d<0.){c=mix(hi,lo,ss(0.,.13,-d));c=mix(c,hi*1.12,step(-d,PX*1.6));}}
 float zf=fract(t*.12);for(int i=0;i<3;i++){float k2=fract(t*.1+float(i)/3.);vec2 z=p-vec2(.24+.17*k2+.02*sin(t+float(i)*2.),A-.2+.16*k2);float s=.016+.014*k2;float d=min(min(bx(z-vec2(0,s),vec2(s,.0035)),bx(z+vec2(0,s),vec2(s,.0035))),sg(z,vec2(-s),vec2(s))-.0035);c=mix(c,#fff0d8,step(d,0.)*sin(k2*3.14));}
 return c;}`};

SC.spider={place:"The dew web",see:"The Loom sits at the heart of a web strung with dew. The four lines that still score hum with light, and the dew shivers when the threads move.",glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#0d1220,#1d2030,#3a2f38,sat(.5-p.y*.7));
 vec2 mo1=vec2(-.3,A-.12);c+=#c8c0d0*.5*gl(length(p-mo1)-.1,4.);if(length(p-mo1)<.115)c=orb(p-mo1,.115,#f4ead8,#8a7a80);
 for(int i=0;i<3;i++){float f=float(i);float s=mod(f,2.)*2.-1.;float bx1=abs(p.x*s-(-.78+.12*f)-.06*sin(p.y*3.+f))-.05+.02*f;float br=fb(vec2(p.x*5.+f*7.,p.y*2.));}
 float tr=min(sg(p,vec2(-1.05,-A),vec2(-.62,A))-.035-.03*fb(p*vec2(8.,3.)),sg(p,vec2(1.05,-A),vec2(.66,A))-.04-.03*fb(p*vec2(8.,3.)+4.));
 tr=min(tr,sg(p,vec2(-.72,.2),vec2(-.2,A+.06))-.012);tr=min(tr,sg(p,vec2(.72,.15),vec2(.25,A+.05))-.013);ov(c,#0b0a10,tr);ov(c,#4a3c44,max(tr,-tr-.007));
 vec2 h=vec2(.0,.08);vec2 q=p-h;q+=.006*vec2(sin(t*.9+q.y*4.),sin(t*.8+q.x*4.));float r=length(q),a=atan(q.y,q.x);
 float N=16.;float sa=a/TAU*N;float sf=abs(fract(sa+.5)-.5)*TAU/N*r;float si=floor(sa+.5);
 float main=step(mod(si,2.),.5);                              // the lines through the center
 float sag=.10*cos((fract(sa)-.5)*3.1416)*r;float rr=r+sag+.0;float rk=rr*13.;float ri=floor(rk);float rf1=abs(fract(rk)-.5)/13.;
 float pw=ss(.0,.2,r);float ring=step(rf1,PX*.62)*step(r,1.15)*step(.05,h2(vec2(ri,floor(sa))));
 vec3 silk=mix(#7f7a88,#efe4d8,sat(1.1-r*.6));
 float pulse=pow(.5+.5*sin(r*9.-t*2.2),10.);
 c=mix(c,silk,ring*.75);
 c=mix(c,mix(silk,#ffe0a0,main*.6),step(sf,PX*(main>.5?.95:.55)));
 c+=#ffd080*main*(ss(.02,.0,sf)*.25+pulse*ss(.016,.0,sf)*1.);
 // dew where ring and spoke cross, and along the rings
 float dw=max(abs(fract(sa*4.)-.5)/4.*TAU/N*r,rf1);float dh=h2(vec2(floor(sa*4.),ri));float tw=.4+.6*pow(.5+.5*sin(t*1.3+dh*40.),4.);
 if(dh>.45&&dw<.0058)c=mix(#a8c8e0,#ffffff,tw);c+=#cfe4ff*.35*step(.45,dh)*tw*ss(.02,.0,dw);
 return c;}`};

SC.carousel={place:"Under the big wheel",see:"You are standing under the canopy, looking straight up. The whole roof turns clockwise around the Loom, with its lights chasing round the rim.",glsl:`
vec3 bulb(vec3 c,vec2 q,float r,float a,float R,float n,float s,float sp1){float k=a*n/TAU;float id=floor(k);float al=(fract(k)-.5)*TAU/n*R;float d=length(vec2(al,r-R));float ph=fract((id+t*sp1)/4.);float on=ph<.26?1.:ph<.51?.55:.12;c+=#ffa040*(.10+.5*on)*gl(d-s,26.);ov(c,#5a2414,d-s-.004);ov(c,mix(#c87038,#fff4c8,on),d-s);return c;}
vec3 at(vec2 p){
 vec2 q=p-vec2(0,A-.545);float r=length(q);float a=atan(q.y,q.x)+t*.11;a=mod(a,TAU);
 float N=24.;float k=a*N/TAU;float id=floor(k),f=fract(k);
 vec3 red=#b8263a,cr=#f8e2b8;
 // canopy panels, sagging between their ribs
 vec3 c=mix(red,cr,mod(id,2.));float sh=sin(f*3.1416);c*=.50+.55*sh;c*=.62+.5*ss(1.15,.3,r);c*=1.-.22*step(fract(r*9.-.25*sh),.12);
 c=mix(c,#ffd070,step(min(f,1.-f)*TAU/N*r,.0035));
 // painted medallions in every other panel
 float mr=.80;vec2 z=vec2((f-.5)*TAU/N*r,r-mr);float md=ci(z,.055);ov(c,#e8a838,md);ov(c,mod(id,2.)<.5?#1c4a5a:#7a1c34,md+.008);float sa=atan(z.y,z.x);ov(c,#ffe0a0,length(z)*(1.+.35*cos(sa*8.+t))-.03);
 // scalloped inner ring: mirrors and paint
 float R0=.50+.016*abs(sin(a*N*.5));
 if(r<R0){float kk=a*16./TAU;float mi=floor(kk),mf=abs(fract(kk)-.5);c=mix(#5a1430,#8a2440,ss(.5,.34,r));float al=mf*TAU/16.*r;
  float pan=max(al-.052*r/.44,abs(r-.375)-.026);ov(c,#f0b040,pan-.007);vec3 mir=mix(#f8d8b0,#7a4a7a,fract(fract(kk)*1.5+r*3.-t*.12));mir=mix(mir,#fff8e0,step(.90,fract(fract(kk)*1.5+r*3.-t*.12)));ov(c,mir,pan);
  vec2 g=vec2(al,r-.462);float s2=atan(g.y,g.x);ov(c,mod(mi,2.)<.5?#5ac0b0:#f0b040,length(g)*(1.+.3*cos(s2*6.))-.019);}
 ov(c,#ffc850,abs(r-R0)-.006);ov(c,#6a2a1a,abs(r-R0-.010)-.003);
 ov(c,mix(#8a4a1a,#ffd878,ss(-.012,.012,r-.425+.004*sin(a*96.))),abs(r-.425)-.016);
 if(r<.335){c=mix(#2a0c20,#6a1c34,r*3.);c=mix(c,#e8a838,step(abs(r-.33),.005));}
 c=bulb(c,q,r,a,.425,40.,.0115,3.);c=bulb(c,q,r,a,.60,48.,.0125,3.);c=bulb(c,q,r,a,1.02,72.,.013,3.);
 c*=1.+.10*sin(a-t*.11-t*.5);
 c+=#ffd890*mo(p,.16,vec2(.01,-.02),PX*.8,6.,.35)*.5;
 return c;}`};

SC.ferryman={place:"The black river",see:"A still river under a low moon. Paper lanterns drift by with their reflections, and moonlight breaks on the water.",glsl:`
vec3 sky(vec2 p){float U=A-p.y;vec3 c=g3(#0d0a20,#2b1c3a,#8a4a4a,sat(U/.42));c+=#ffe8d0*st(p,.07,.3)*ss(.3,.0,U);vec2 m=p-vec2(-.22,A-.15);c+=#ffc890*.5*gl(length(m)-.1,6.);if(length(m)<.105)c=orb(m,.105,#ffeccb,#b87a5c);
 float cl=fb(vec2(p.x*2.-t*.02,U*13.));c=mix(c,#4a2a40,ss(.54,.7,cl)*.7);
 float y1=A-.40+.2*rg(p.x,2.4,1.);if(p.y<y1)c=mix(#4a2c40,#7a4650,sat((y1-p.y)*7.));y1=A-.43+.15*rg(p.x+3.,4.,6.);if(p.y<y1)c=#23152a;return c;}
vec3 at(vec2 p){
 float hz=A-.365;vec3 c;
 if(p.y>hz)c=sky(p);else{float d=hz-p.y;float wv=(ns(vec2(p.x*7.+t*.25,p.y*34./(1.+d*2.)+t*.7))-.5)*(.02+.10*d);c=sky(vec2(p.x+wv,hz+d*.9+wv*.6))*mix(.75,.42,sat(d*1.4));c=mix(c,#100b1e,sat(d*.75));
  float gx=p.x+.22;float gs=ns(vec2(p.x*9.,p.y*60./(1.+3.*d)+t*1.1));c+=#ffc88a*step(.60+.35*sat(abs(gx)/(.06+.25*d)),gs)*.7*ss(.9,.0,d);
  c+=#8a5a7a*.25*step(.9,ns(vec2(p.x*5.+t*.1,p.y*70./(1.+3.*d)-t*.4)));}
 c=mix(c,#a86a6a,.3*gl(abs(p.y-hz),22.)*fb(vec2(p.x*3.+t*.05,p.y*9.)));
 for(int i=0;i<13;i++){float f=float(i);float d=.03+.75*pow(h1(f+3.),1.5)+.005*sin(t+f);float s=.012+.034*d;float x=mod(h1(f)*2.6+t*(.01+.035*d),2.6)-1.3;vec2 o=vec2(x,hz-d+.004*sin(t*1.2+f*2.));vec2 q=p-o;float fl=.85+.15*sin(t*3.+f*4.);
  float rf1=abs(q.x+.012*sin(p.y*90.+t*3.))-s*.7;if(q.y<-s&&q.y>-s*7.)c+=#ffa040*step(rf1,0.)*.5*fl*(1.+q.y/(s*7.))*step(.3,fract(p.y*42.+t*.3));
  vec2 l=lan(p,o,s);c+=#ff9a40*.5*gl(length(q)-s,16.)*fl;if(l.x>0.)c=mix(#d8602a,#ffe4a0,l.x*fl);if(l.y>0.)c=#4a1c1c;}
 return c;}`};

SC.wanderer={place:"The long road",see:"Someone was here before you and left a cairn. Its flags snap in the wind against a low sun, and sand streams off every dune.",glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#5a2a4a,#d8604a,#ffb060,sat(T/.5));vec2 sc=vec2(.05,A-.24);float d=length(p-sc);
 c=mix(c,#ffd890,gl(d-.26,4.5)*.8);if(d<.27)c=mix(#fff2c0,#ff9a5a,sat((sc.y-p.y+.27)/.54));if(d<.27&&fract((T)*17.+t*.04)<sat((T-.2)*2.8))c=#e8704a;
 float cl=fb(vec2(p.x*1.4-t*.05,T*11.));c=mix(c,#7a3250,ss(.55,.68,cl)*.75*ss(.42,.12,T));
 float w=step(.86,ns(vec2(p.x*3.-t*1.7,floor(p.y/PX/2.)*1.7)));
 for(int i=0;i<5;i++){float f=float(i);float sp1=.018*(f*f+1.)*t;float x=p.x+sp1*.6;float y=A-(i==0?.27:.30+.135*f)+(.07+.03*f)*(sin(x*(2.6-.25*f)+f*2.1)*.5+.5*sin(x*(5.1-.5*f)+f)*.45);
  if(p.y<y){float dd=y-p.y;float slope=cos(x*(2.6-.25*f)+f*2.1);vec3 li=mix(#e8804a,#7a2c34,f/4.),dk=mix(#a8433f,#1f0e1c,f/4.);c=mix(li,dk,sat(.35-slope*.6+dd*2.2));c=mix(c,li*1.25,step(dd,PX*1.7));float rp=sin((p.y*70.+sin(x*11.+f)*2.6+x*9.));c*=.93+.1*step(.55,rp);}
  float sp2=y-p.y;c=mix(c,#ffc890,.55*ss(-.05,.0,sp2)*step(sp2,0.)*ss(.45,.75,ns(vec2(p.x*8.-t*2.2,p.y*20.+f*8.))));}
 c+=#ffcf9a*w*.16;
 // a cairn and its lines of flags, pulled by the wind
 vec2 cb=vec2(-.10,A-.262);for(int j=0;j<4;j++){float f=float(j);float sd=mod(f,2.)*2.-1.;vec2 a=cb+vec2(.0,.205);vec2 b=vec2(sd*(j<2?.62:1.05),A-(j<2?.250:.105));float u=(p.x-a.x)/(b.x-a.x);if(u<0.||u>1.)continue;float n=j<2?11.:19.;float sg1=(j<2?.030:.050)*4.*u*(1.-u);float bl=.006*sin(t*3.+u*9.+f)*sin(u*3.1416);float y=mix(a.y,b.y,u)-sg1+bl;ov(c,#3a1424,abs(p.y-y)-PX*.6);
  float k=u*n;float id=floor(k);float fx=fract(k);float wv=sin(t*6.-fx*4.5+id*1.7+f);float hgt=.036+.004*wv;float yy=y-p.y+.0045*wv*(fx);float m=mod(id+f*2.,5.);vec3 kf=m<.5?#2f6ab0:m<1.5?#fff0d8:m<2.5?#d8323a:m<3.5?#2f9a72:#ffc840;float fd=max(max(-yy,yy-hgt-.010*step(.5,fract(fx*3.))),abs(fx-.48)-.40);if(fd<0.&&yy>0.){c=kf*(.72+.30*wv+.06);c=mix(c,kf*.55,step(abs(yy-hgt*.5),.0035)*step(abs(fx-.48),.24));}}
 float rk=9.;for(int j=0;j<7;j++){float f=float(j);rk=min(rk,el(p-cb-vec2(.006*sin(f*5.),.004+.0215*f),vec2(.062-.0078*f,.0135)));}ov(c,#ffb878,rk-PX*1.1);for(int j=0;j<7;j++){float f=float(j);vec2 z=p-cb-vec2(.006*sin(f*5.),.004+.0215*f);float d=el(z,vec2(.062-.0078*f,.0135));if(d<0.){c=mix(#3a1626,#8a4040,h1(f+2.)*.6);c=mix(c,#ffb070,step(.0045,z.y)*step(0.,z.x+.01)*.75);}}
 ov(c,#3a1424,max(abs(p.x-cb.x)-.004,abs(p.y-cb.y-.17)-.045));
 c=mix(c,#ffe0b0,.8*mo(p,.14,vec2(.55,-.03),PX*.8,3.,.5));c+=#ffd8a0*.4*step(.985,ns(vec2(p.x*9.-t*5.,p.y*110.)));
 return c;}`};

SC.toll_keeper={place:"The machine",see:"The whole wall is a toll machine and the Loom is its window. A coin drops in the slot, the price drum rolls up, and coins ride the glass tubes down both sides.",glsl:`
float gy(float n,vec2 c){if(c.x<0.||c.x>2.||c.y<0.||c.y>4.)return 0.;return mod(floor(n/exp2(c.y*3.+c.x)),2.);}
vec3 coin(vec3 c,vec2 q,float r,float w){vec2 z=vec2(q.x/w,q.y);float d=length(z);ov(c,#3a1a10,d-r-.0045);if(d<r){float l=sat(.52+dot(z/r,vec2(-.4,.5)));c=g3(#a85a22,#f0b440,#fff0a8,l);c=mix(c,#a85a22,step(abs(d-r*.74),.0028));c=mix(c,#3a1a10,step(max(abs(z.x),abs(z.y)),r*.24));}return c;}
float brass(float d,float w){return sat(.5-d/w);}
vec3 at(vec2 p){
 float ax=abs(p.x);vec2 q=p-vec2(0,A-.545);
 // enamel plate with a brass vine stamped in
 vec3 c=mix(#0e2f38,#1f6a68,sat(.35+.5*fb(p*2.)+.25*p.y));vec2 u=vec2(ax,p.y)*9.;float vn=sin(u.x+1.6*sin(u.y*.9))*sin(u.y+1.6*sin(u.x*.9));float vd=abs(vn-.35);c=mix(c,#d8a048,step(vd,.05)*.75);c=mix(c,#0a2028,step(abs(vn-.23),.035)*.5);
 float sh=ss(.93,1.,sin(p.x*1.6+p.y*2.2-t*.35));c+=#c8fff0*.10*sh;
 // frame round the window
 float fr=bx(q,vec2(.392,.318));float fd=abs(fr-.012)-.016;ov(c,#160c10,fd-.006);if(fd<0.)c=g3(#7a3c1c,#d8943c,#fff0a8,sat(.5-(fr-.012)*26.+.12*sin(p.x*30.+p.y*30.)));
 // glass tubes, coins sliding down
 float gx=ax-.448;float tb=abs(gx)-.034;if(T>.02){if(tb<.007){c=#160c10;}if(tb<0.){float s=sign(p.x);c=mix(#2a1420,#5a2c34,sat(.5+gx*12.));float v=(p.y+t*(.16+.02*s)+s*.05)/.105;float id=floor(v);float y=(fract(v)-.5)*.105;if(h1(id+s*30.)>.22)c=coin(c,vec2(gx,y),.0275,.42+.58*abs(cos(t*1.9+id*1.7)));c+=#fff0d8*.34*step(abs(gx+.021),.0045);c+=#ffb060*.10;}
  float bd=max(abs(fract((p.y+.02)/.25)-.5)*.25-.012,abs(gx)-.045);ov(c,#160c10,bd-.004);if(bd<0.)c=g3(#7a3c1c,#e0a040,#fff0a8,sat(.5-gx*11.));}
 // brass fascia above the window
 float fa=bx(p-vec2(0,A-.135),vec2(.372,.082));ov(c,#160c10,fa-.007);if(fa<0.){c=g3(#8a4a20,#d08a38,#f8d080,sat(.42+(p.y-A+.135)*4.+.16*fb(vec2(p.x*3.,p.y*120.))));c=mix(c,#fff0b0,step(-.006,fa)*step(0.,p.y-A+.135));
  vec2 rv=vec2(abs(p.x)-.352,abs(p.y-A+.135)-.062);float rr=length(rv);ov(c,#5a2c14,rr-.010);ov(c,#ffe098,rr-.0075);}
 // the slot, and a coin going in
 vec2 s0=p-vec2(-.225,A-.135);float cy=fract(t/3.);float sl=bx(s0,vec2(.066,.060));ov(c,#5a2c14,sl-.004);ov(c,#a86428,sl);ov(c,#0a0408,bx(s0-vec2(0,-.008),vec2(.011,.046))-.003);c+=#ffb040*.6*gl(bx(s0-vec2(0,-.008),vec2(.011,.046)),50.)*ss(.42,.5,cy)*ss(.9,.55,cy);
 if(cy<.46){float k=cy/.46;float y=.115-.115*k*k;vec2 z=s0-vec2(0,y);if(s0.y>-.010||k<.9)c=coin(c,z,.034,mix(1.,.26,ss(.3,.8,k)));}
 // price drums
 float pr=floor(t/3.),pf=ss(.50,.72,cy);vec2 w0=p-vec2(.075,A-.135);float dr=bx(w0,vec2(.158,.058));ov(c,#5a2c14,dr-.009);ov(c,#160c10,dr-.003);
 for(int i=0;i<3;i++){float f=float(i);vec2 z=w0-vec2((f-1.)*.102,0);float dd=bx(z,vec2(.047,.052));if(dd<0.){float roll=f<1.5?0.:pf;float yy=z.y/.052;float cv=asin(clamp(yy,-1.,1.))/1.5708;float bend=sqrt(max(0.,1.-yy*yy*.86));c=mix(#e8d0a0,#fff6dc,bend)*(.25+.80*bend);
   for(int j=0;j<2;j++){float n;float a=mod(pr+float(j),3.);if(i==0)n=9999.;else if(i==1)n=31183.;else n=a<.5?29671.:a<1.5?31207.:18925.;if(i<2&&j==1)continue;vec2 gp=floor(vec2(z.x/.0165+1.5,(.0-z.y-(i<2?0.:(-roll+float(j))*.125))/.0165+2.5));float on=i==0?0.:gy(n,gp);if(i==1)on=max(on,step(abs(gp.x-1.),.1)*step(abs(gp.y-2.),3.1));if(on>.5)c=mix(#8a1c28,#d8303a,bend)*(.4+.6*bend);}
   if(i==0){c=coin(c*.35+#1a0c10,z,.034,.55+.45*cos(t*1.2));}}}
 // lamps that count the toll
 for(int i=0;i<3;i++){float f=float(i);vec2 z=p-vec2(.305,A-.092-.043*f);float on=step(2.-f,mod(pr,3.)+.1);float d=length(z);ov(c,#5a2c14,d-.0185);c+=#ff5a30*.6*on*gl(d-.014,26.);ov(c,mix(#5a1c20,#ff7a48,on),d-.014);ov(c,mix(#8a3a3a,#fff0c8,on),length(z-vec2(-.004,.005))-.0045);}
 // tray below: coins shuffle toward the middle
 float ty=A-.925;float tr=bx(p-vec2(0,ty),vec2(.41,.043));ov(c,#160c10,tr-.006);if(tr<0.){c=mix(#2a1018,#5a2a24,sat(.5-(p.y-ty)*9.));for(int j=0;j<2;j++){float o=float(j);float x=ax+t*.045+o*.031;float id=floor(x/.062);vec2 z=vec2(x-(id+.5)*.062,p.y-ty+.012-.018*o+.003*sin(t*5.+id*3.));if(j==0||1==1)c=coin(c,z,.0265,1.);}}
 return c;}`};

SC.parrot={place:"The echoing canopy",see:"One bird on the branch and three echoes behind it, each half as bright as the last. Shafts of green light swing through the leaves and feathers fall.",glsl:`
float leaf(vec2 q,float L,float w){float x=sat(q.x/L);return max(abs(q.y)-w*sin(x*3.1416)*(1.1-.5*x),max(-q.x,q.x-L));}
vec3 at(vec2 p){
 vec3 c=g3(#d8e88a,#3a8a58,#0c2c26,sat(length(p-vec2(-.15,A+.05))*.95));
 for(int i=0;i<3;i++){float f=float(i);float y=fb(vec2(p.x*(3.+f*1.5)+f*7.+.1*sin(t*.3+f),f))*.5;float e=abs(p.x+.1*f)*.35+y-.18*f;if(p.y>A-.08-.0+.0-e*.0-.42+y*.9+.10*f||p.y<-A+.1+y-.14*f+.2){c=mix(c,mix(#2f7a4a,#0d3028,f/2.),.72);}}
 float an=atan(p.x+.45,A+.35-p.y);float ry=ss(.45,.8,ns(vec2(an*11.+t*.10,t*.08)))*ss(1.6,.1,T);c+=#d8f08a*ry*.27;
 for(int i=0;i<5;i++){float f=float(i);float x=(h1(f+3.)-.5)*1.9;x+=.03*sin(p.y*3.+f);float d=abs(p.x-x)-.012-.02*h1(f);ov(c,mix(#174a38,#0a221e,h1(f+8.)),d);ov(c,#4a9a5a,max(d,-(p.x-x+.006+.01*h1(f))*-1.-.0-(.0)));}
 // the branch
 float by=A-.225-.05*sin(p.x*2.2+.4);float bd=abs(p.y-by)-.017-.006*sin(p.x*19.);ov(c,#1c1410,bd-.005);ov(c,mix(#5a3a22,#b8804a,ss(-.012,.012,p.y-by)),bd);
 // the bird and its echoes
 for(int i=3;i>=0;i--){float f=float(i);float x=-.30+.215*f;float a=pow(.52,f);float hop=max(0.,sin(t*1.5-f*.75));hop=pow(hop,8.)*.02;float yy=A-.225-.05*sin(x*2.2+.4)+.085+hop;vec4 k=sp(p,vec2(x,yy),64.,1.);
  if(k.a>.5)c=mix(c,i==0?k.rgb*1.12+.03:mix(k.rgb*1.3,#d8ffb0,.35+.15*f),i==0?1.:a*1.25);
  float ph=fract(t*.24-f*.06);float rg1=abs(length(p-vec2(x-.02,yy+.045))-.30*ph)-.0035;if(i==0)c+=#f0ffb0*step(rg1,0.)*(1.-ph)*.35;}
 // near leaves
 for(int i=0;i<18;i++){float f=float(i);float s=mod(f,2.)*2.-1.;float top=step(mod(f,3.),1.5);vec2 o=vec2(s*(1.06-.62*h1(f+1.)*top),top>.5?A+.03:-A+.0+.5*h1(f+4.)-.1);float sw=.10*sin(t*.7+f*1.9);float ba=top>.5?-1.57+s*(-.55+.9*h1(f+9.)):(s>0.?2.5:.62)+.5*(h1(f+9.)-.5);
  vec2 q=rot(ba+sw)*(p-o);q=vec2(q.x,q.y+.5*q.x*q.x*s);float L=.17+.17*h1(f+2.);float d=leaf(q,L,.045);vec3 k=mix(#1a5a3a,#6ac060,h1(f+6.));ov(c,#06140f,d-.006);ov(c,mix(k*.55,k,step(0.,q.y*s)),d);ov(c,k*1.35,max(d,abs(q.y)-.0025));}
 // feathers
 for(int i=0;i<9;i++){float f=float(i);float k=fract(h1(f)+t*(.035+.02*h1(f+2.)));vec2 o=vec2((h1(f+5.)-.5)*1.9+.09*sin(t*.9+f*2.),A+.1-k*(2.*A+.2));vec2 q=rot(.9*sin(t*.9+f*2.)+f)*(p-o);float d=leaf(q+vec2(.03,0),.06,.013);vec3 kk=mod(f,3.)<.5?#e84a3a:mod(f,3.)<1.5?#f0c84a:#8ae07a;ov(c,kk,d);ov(c,#fff0d0,max(d,abs(q.y)-.0018));}
 return c;}`};

SC.miser={place:"The hoard",see:"An open chest pours without end. Two rivers of coin fall past the Loom onto a glittering heap.",glsl:`
vec3 coin(vec2 q,float w){float e=abs(q.x)/max(w,.12);float d=length(vec2(e,q.y));vec3 k=mix(#ffe08a,#c8802a,sat(.5+q.x*.4-q.y*.5));k=d>.78?mix(#ffd070,#8a4a1a,sat(.5+q.x*.4-q.y*.6)):k;if(abs(e)<.24&&abs(q.y)<.24)k=#6a2c14;return k;}
vec3 at(vec2 p){
 vec3 c=mix(#5a2028,#12070c,sat(length(p-vec2(0,A-.1))*1.05));float rk=fb(p*vec2(4.,6.));c*=.7+.6*rk;
 float arch=length(vec2(p.x*.8,p.y+.25))-.80;c=mix(c,#0c0508,ss(-.03,.03,arch+.06*fb(p*6.)));
 c+=#ffb050*.4*gl(length((p-vec2(0,A-.16))*vec2(.7,1.)),4.2);
 float ry=pow(.5+.5*sin(atan(p.x,p.y-A+.18)*13.+t*.3),4.);c+=#ffc060*.12*ry*gl(length(p-vec2(0,A-.18)),2.);
 // heap: rows of coins, back to front
 for(int i=0;i<9;i++){float f=float(i);float k=11.+-.35*f;float sl=t*.006*(mod(f,2.)*2.-1.);float x=(p.x+sl+f*.037)*k;float id=floor(x);float cx=(id+.5)/k-f*.037-sl;
  float hy=A-.56-.082*f+.03*h1(id+f*20.)-.30*pow(abs(abs(cx)-.43),1.2)*(1.-f*.1);
  float tw=.45+.55*abs(sin(h1(id*3.+f)*9.+t*.25*step(.8,h1(id+f*7.))));vec2 q=vec2(p.x-cx,p.y-hy)*k*1.62;float w=mix(.55,1.,tw);
  if(p.y<hy-.0)c=mix(#7a3c18,#2a1010,sat(f*.09));
  if(length(vec2(q.x/w,q.y))<1.12)c=#3a1610;if(length(vec2(q.x/w,q.y))<1.)c=coin(q,w)*mix(#ffffff,#c86a50,f/11.)*(.8+.3*h1(id+f*3.));
  float g=pow(max(0.,sin(t*(.7+h1(id+f))+h1(id*2.+f)*40.)),30.);vec2 z=abs(p-vec2(cx-.012,hy+.014));c+=#fff6c8*g*step(min(z.x,z.y),PX*.6)*step(max(z.x,z.y),PX*4.);}
 // the falls
 for(int j=0;j<2;j++){float s=float(j)*2.-1.;for(int i=0;i<15;i++){float f=float(i);float k=fract(t*.33+h1(f+s*3.)+f/15.);float y=A-.12-.0-k*k*.95+.05*k;float x=s*(.17+.27*sqrt(k))+(h1(f*3.+s)-.5)*.075*(.4+k);float w=abs(cos(t*4.+f*2.))*.9+.12;vec2 q=(p-vec2(x,y))/.026;if(length(vec2(q.x/w,q.y))<1.2)c=#3a1610;if(length(vec2(q.x/w,q.y))<1.)c=coin(q,w)*1.1;}
  float fx=abs(p.x-s*(.17+.27*sqrt(sat((A-.12-p.y)/.95))));c+=#ffb040*.10*ss(.09,.0,fx)*step(p.y,A-.12);}
 float sh=length(max(abs(p-vec2(0,A-.17))-vec2(.17,.09),0.));c*=1.-.45*gl(sh,20.);
 vec4 k=sp(p,vec2(0,A-.17+.004*sin(t*9.)*sin(t*1.3)),128.,1.);if(k.a>.5)c=k.rgb*1.2+#1c0a04;
 return c;}`};

SC.hawker={place:"The wall of wares",see:"Shelves run to the rafters, packed with things for sale. A light moves along them the way you read a page: left to right, then down a row.",glsl:`
vec3 at(vec2 p){
 float W=.124;vec2 u=vec2(p.x/W,(T+.014)/W);vec2 id=floor(u);vec2 q=vec2((fract(u.x)-.5)*W,(.5-fract(u.y))*W);
 float h=h2(id+3.),k=floor(h*8.);float h3=h2(id+31.);
 float n=(id.x+8.)+id.y*16.;float ph=mod(t*9.-n,64.);float hit=exp(-ph*.16)*step(0.,ph);float am=.42+.25*h3+.10*sin(t*1.1+h*40.);float lit=am+hit*.85;
 float ins=bx(q,vec2(.053,.052));
 vec3 c=mix(#5a2a1c,#8a4a28,fb(vec2(p.x*3.,p.y*60.)));                         // wood
 c=mix(c,#d88a48,step(-.0,ins)*step(ins,.0035)*.7);c*=.62+.38*hit;
 float gz=gl(length(q-vec2(0,.045)),16.);
 vec3 inn=mix(#24101a,#7a3a24,gz*lit*1.15);inn+=#ffb050*.34*hit*gz;ov(c,inn,ins);
 // wares
 vec3 a=h3<.2?#d83c3a:h3<.4?#2f9a8a:h3<.6?#f0b84a:h3<.8?#4a6ac0:#e8d8b8;vec3 b=mix(a,#ffffff,.35);float d=9.;vec3 col=a;float fl=-.052;vec2 g=q-vec2(0,fl);
 if(k<1.){d=el(g-vec2(0,.027),vec2(.028,.026));d=min(d,sg(g,vec2(.022,.025),vec2(.044,.045))-.005);d=min(d,abs(length(g-vec2(-.030,.030))-.012)-.0035);d=min(d,bx(g-vec2(0,.054),vec2(.012,.003)));d=min(d,ci(g-vec2(0,.060),.005));}
 else if(k<2.){d=bx(g-vec2(0,.029),vec2(.019,.026))-.004;d=min(d,bx(g-vec2(0,.066),vec2(.014,.006)));if(g.y>.058)col=#a86a3a;else if(g.y>.044)col=#f0e0c8*.7;}
 else if(k<3.){vec2 z=g-vec2(0,.006);float r=length(z),an=atan(z.x,z.y);d=max(r-.075,max(.018-r,abs(an)-.72));col=mix(a,b,step(.5,fract(an*5.)));if(r<.032)col=#5a2a1c;}
 else if(k<4.){vec2 z=g-vec2(.002*sin(t*1.3+h*9.),.047);vec2 l=lan(z,vec2(0),.033);d=-max(l.x,l.y)+.001;if(l.x>0.)col=mix(#e8502c,#fff0b0,l.x*(.75+.25*hit));if(l.y>0.)col=#3a1418;}
 else if(k<5.){for(int i=0;i<4;i++){float f=float(i);vec2 z=g-vec2(.002*sin(f*4.+h*9.),.012+.0155*f);float e=max(el(z,vec2(.034-.003*f,.013)),z.y-.004);if(e<d){d=e;col=mod(f,2.)<.5?a:#f0e2c8;}}}
 else if(k<6.){float w=.013+.016*sin(sat(g.y/.062)*3.1416*.95);d=max(abs(g.x)-w,abs(g.y-.036)-.036);d=min(d,bx(g-vec2(0,.073),vec2(.016,.003)));if(abs(g.y-.030)<.009)col=mix(#f8e8d0,a,step(.5,fract(g.x*70.)));}
 else if(k<7.){for(int i=0;i<5;i++){float f=float(i);vec2 z=q-vec2(.0025*sin(t*1.5+h*20.+f*.5),.036-.018*f);float e=length(z)-.0125;if(e<d){d=e;col=length(z)<.0045?#5a2a14:mix(#ffe08a,#d08a34,sat(.5+z.x*40.));}}if(abs(q.x)<.0022&&d>0.&&q.y>.03){d=-.001;col=#c8303a;}}
 else{for(int i=0;i<5;i++){float f=float(i);float hh=.052+.022*h1(f+h*50.);float e=bx(g-vec2(-.036+.0175*f,hh*.5),vec2(.0072,hh*.5));if(e<d){d=e;col=mod(f+floor(h3*5.),3.)<1.?a:mod(f+floor(h3*5.),3.)<2.?#e8d0a0:#8a4a6a;if(abs(g.y-hh+.012)<.003)col=#ffd878;}}}
 d=max(d,ins+.001);ov(c,#1c0a14,max(d-.0045,ins));if(d<0.){vec3 z=col*(.42+.72*lit);z*=.82+.36*sat(.5-g.x*16.);c=z+#ffc060*.12*hit;}
 if(ins<0.)c+=#ffb050*.20*hit*gl(abs(ins),60.);
 // swaying lamps and awning
 for(int i=0;i<7;i++){float f=float(i)-3.;if(abs(f)<.5)continue;float x=f*.29+.02*sin(f*5.);float sw=.018*sin(t*.8+f*2.);float L=.125+.022*sin(f*3.);vec2 o=vec2(x+sw,A-L);ov(c,#1c0a14,sg(p,vec2(x,A),o)-.0028);c+=#ff9a40*.42*gl(length(p-o)-.02,9.);vec2 l=lan(rot(sw*3.)*(p-o),vec2(0),.036);if(l.x>0.)c=mix(#e8542c,#fff2b8,l.x*(.93+.07*sin(t*2.+f)));if(l.y>0.)c=#3a1218;}
 float x=p.x*9.;float sc=sin(fract(x)*3.1416);float aw=T-.040-.020*sc-.004*sin(t*1.1+p.x*5.);if(aw<.014)c*=.55;if(aw<0.){c=mod(floor(x),2.)<.5?#c8303a:#f6e2bc;c*=.68+.38*sc;c=mix(c,#ffc850,step(-.006,aw));}
 c+=#ffd090*mo(p,.12,vec2(.008,.015),PX*.7,7.,.4)*.5;
 return c;}`};

SC.juggler={place:"The big top",see:"Six burning balls juggle themselves over the Loom and leave trails behind them, while spotlights cross on the canvas and the crowd watches from the dark.",glsl:`
vec3 at(vec2 p){
 float a=atan(p.x,A+.35-p.y);float s1=fract(a*7.);vec3 c=mix(#4a1f5a,#7a3468,step(.5,s1));c*=sat(1.25-T*.75);c*=.8+.3*sin(s1*TAU);
 for(int i=0;i<4;i++){float f=float(i);float sd=mod(f,2.)*2.-1.;vec2 L=vec2(sd*(1.02-.3*step(1.5,f)),A+.08);float an=sd*-.62+.34*sin(t*(.35+.08*f)+f*1.9);vec2 d=p-L;float aa=atan(d.x,-d.y)-an;float b=ss(.105,.085,abs(aa));vec3 k=f<.5?#ffe0a0:f<1.5?#8ae0d0:f<2.5?#ff9ab0:#ffd08a;c+=k*b*.20*(1.15-.35*T);}
 // bunting
 for(int i=0;i<2;i++){float f=float(i);float y=.02+.05*f+.085*(1.-pow(abs(fract(p.x*.75+.25*f)-.5)*2.,2.));ov(c,#1c0c26,abs(T-y)-PX*.6);float x=p.x*13.;float fx=abs(fract(x)-.5);float d=max(T-y-.05*(1.-fx*2.),y-T);float m=mod(floor(x)+f,3.);ov(c,m<.5?#fec57a:m<1.5?#5ac0b0:#e8566a,d);}
 // ring and floor
 float fy=-A*.42;if(p.y<fy){float dd=fy-p.y;c=mix(#e8a05a,#6a2a4a,sat(dd*2.4));float rr=length(vec2(p.x*.62,(p.y+A*.95)*1.9));c=mix(c,#ffd79a,.35*ss(.62,.3,rr));ov(c,#c83a4a,abs(rr-.66)-.03);if(abs(rr-.66)<.03)c=mix(c,#ffe8c0,step(.5,fract(atan(p.x,p.y+A*.95)*6.+t*.05)));}
 // curtains
 for(int j=0;j<2;j++){float sd=float(j)*2.-1.;float x=p.x*sd;float e=.70+.18*sat((A-p.y-.5)*1.4)*sat((A-p.y-.5)*1.4)-.16*sat(.45-T)*sat(.45-T)*4.+.012*sin(t*.6+p.y*4.);float d=e-x;if(d<0.){float fo=sin((x-e)*56.+sin(p.y*3.)*1.2);c=mix(#5a1230,#d83a4a,.5+.5*fo);c*=.55+.6*sat(1.-(-d)*1.2);}ov(c,#ffc85a,abs(d)-.009);}
 vec4 k=sp(p,vec2(0,A-.145+.006*sin(t*1.2)),128.,1.);if(k.a>.5)c=k.rgb*1.12;
 // the balls run up one side of the Loom, over the top and down the other, then pass back low
 for(int i=0;i<6;i++){float f=float(i);float ph=t*.17+f/6.;for(int m=7;m>=0;m--){float u=fract(ph-float(m)*.009);vec2 o;if(u<.86){float th=3.1416*(1.-u/.86);float cx=cos(th),sy=sin(th);o=vec2(.437*sign(cx)*pow(abs(cx),.42),-.14+(A-.13+.14)*pow(max(sy,0.),.5));}else{float v=(u-.86)/.14;o=vec2(.437*(1.-2.*v),-.14-.07*sin(v*3.1416));}
  float r=.036*(1.-float(m)*.09);float d=length(p-o)-r;vec3 kc=f<.5?#ff7a4a:f<1.5?#ffd05a:f<2.5?#4ad8c0:f<3.5?#ff5a8a:f<4.5?#fff0d0:#9a7aff;if(m>0){if(d<0.&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<1.)c=mix(c,kc,.85-.1*float(m));}else{c+=kc*.38*gl(d,17.);ov(c,kc*.62,d);ov(c,kc,length(p-o-vec2(-.006,.007))-.027);ov(c,#fffbe8,length(p-o-vec2(-.012,.014))-.008);}}}
 // crowd
 float x=p.x*13.;float id=floor(x);float hy=-A+.055+.03*h1(id)+.006*sin(t*2.+id*2.);float hd=min(length(vec2((fract(x)-.5)/13.,p.y-hy))-.027,p.y-hy+.02);ov(c,#ffb070,hd-PX*1.1);ov(c,#160a1e,hd);
 return c;}`};

SC.funhouse={place:"The hall that turns over",see:"A chequered hall rolls slowly over with the Loom still in the middle of it. Bulbs chase round every arch, and far down the hall something waves.",glsl:`
vec3 at(vec2 p){
 float roll=.55*sin(t*.16)+t*.05;vec2 q=rot(roll)*p;
 float pw=5.;vec2 aq=abs(q*vec2(1.,1.18));float r=pow(pow(aq.x,pw)+pow(aq.y,pw),1./pw);
 float z=.42/max(r,.02);float tw=z*.23+.25*sin(z*.7-t*.5);q=rot(tw)*p;aq=abs(q*vec2(1.,1.18));r=pow(pow(aq.x,pw)+pow(aq.y,pw),1./pw);z=.42/max(r,.02);
 float side=aq.x>aq.y?1.:0.;float al=side>.5?q.y*1.18/aq.x:q.x/aq.y;float zz=z*2.+t*.55;
 float ck=mod(floor(al*3.+3.)+floor(zz*1.5),2.);vec3 c;
 if(side>.5){c=mix(#7a2a6a,#f0a05a,ck);float st1=step(.5,fract(al*3.+zz*.75));c=mix(c,mix(#3a1a58,#e8567a,st1),.65);}
 else c=mix(#1c0e2a,#ffe6c0,ck);
 c=mix(c,#1a0a28,step(.93,abs(al)));
 float seg=fract(zz*.25);float arch=step(seg,.10);if(arch>.5){c=mix(#a8603a,#5a2a2a,step(.08,seg));float bu=fract(al*5.+.5);float bi=floor(al*5.+.5)+floor(zz*.25)*11.;float on=step(mod(bi+floor(t*2.5),3.),.5);float d=length(vec2((bu-.5)*2.4,(seg-.045)*22.));c=mix(c,mix(#7a3430,#ffe8b0,on),step(d,.6));c*=mix(1.,.5,ss(.35,.9,r));}
 float ag=gl(abs(seg-.05)-.03,9.);c+=#ffb050*.16*ag;
 float dep=sat(z*.115);c=mix(c,#2a0f3a,ss(.1,1.,dep));c*=mix(.62,1.2,sat(1.-z*.12));c*=.65+.45*ss(.25,.5,r);
 // at the far end
 vec2 e=rot(roll*1.)*p;float gd=length(e);c+=#ff9ad0*.35*gl(gd,9.);
 // his tall warped glass, over the Loom
 vec2 o=vec2(.022*sin(t*.7),A-.19);vec2 m=p-o;m.x+=.02*sin(m.y*13.+t*1.3);float mr=max(abs(m.x)-.135-.02*sin(m.y*19.+t),abs(m.y)-.185);
 float mo2=0.;if(mr<.032){float bi=floor((atan(m.y,m.x)/TAU+.5)*22.);float on=step(mod(bi+floor(t*2.5),3.),.5);c=mix(#ffd070,#8a3a5a,ss(.0,.032,mr));vec2 bp=vec2(fract((atan(m.y,m.x)/TAU+.5)*22.)-.5,(mr-.016)*34.);if(length(bp*vec2(1.6,1.))<.42)c=mix(#c8603a,#fffbe0,on);}
 if(mr<0.){c=mix(#ffe6c0,#8a4a9a,sat(.5-m.y*2.+.2*sin(m.x*30.+m.y*14.)));vec4 k=sp(vec2(m.x*.62,m.y*.72+.01*sin(m.x*20.+t*2.)),vec2(0,0),128.,1.);if(k.a>.5)c=mix(k.rgb*1.15,c,.12);c+=#ffffff*.22*step(abs(fract(m.x*2.+m.y*1.4-t*.06)-.5),.05);}
 for(int i=0;i<1;i++){float f=mo(p,.13,vec2(.02,-.06),PX*1.3,3.,.4);c=mix(c,h2(floor((p-vec2(.02,-.06)*t)/.13))>.2?#6fe0d0:#ff7aa0,step(.1,f)*.9);}
 return c;}`};

SC.masked_guest={place:"The cloakroom of faces",see:"Hundreds of masks hang on silk ribbons and turn in the draught. Now and then one swings round, and there is nothing behind it.",glsl:`
float h3x(float h){return h1(h*57.+1.);}
// one mask: q in its own units (about 1 tall), h picks the paint; w = the turn (cosine)
vec4 mask(vec2 q,float h,float w){float bk=step(w,0.);q.x/=max(abs(w),.09);float ax=abs(q.x);float wd=.39*(1.-.42*sat(-q.y*1.5)*sat(-q.y*1.5));float d=length(vec2(q.x/wd,q.y/.5))-1.;if(d>.0)return vec4(#1a0a20,d<.12?1.:0.);
 vec3 a=h<.2?#c8283c:h<.4?#2a8a86:h<.6?#e8a83c:h<.8?#6a4ac0:#1c1830;vec3 c;
 if(bk>.5){c=mix(#6a3c34,#1c0c18,sat(1.1+d*1.3));c=mix(c,#3a1c24,step(.6,fract(q.y*9.+q.x)));if(abs(ax-.16)<.09&&abs(q.y-.06)<.045)c=#c890d0*.55;return vec4(c,1.);}
 c=#f6ead8;float k=floor(h3x(h)*4.);
 if(k<1.){if(q.x>.0)c=a;c=mix(c,#e8b048,step(abs(q.x),.018));}
 else if(k<2.){vec2 z=vec2(q.x*6.+q.y*4.,q.x*6.-q.y*4.);if(q.y>-.08)c=mod(floor(z.x)+floor(z.y),2.)<.5?a:#f6ead8;}
 else if(k<3.){c=mix(c,a,step(abs(q.y-.07),.13));c=mix(c,#e8b048,step(abs(abs(q.y-.07)-.13),.016));}
 else{c=mix(#f0b84a,#a85a24,sat(.4+q.x));float r=length(q-vec2(0,.32));c=mix(c,#fff0c0,step(r*(1.+.4*cos(atan(q.x,q.y-.32)*8.)),.09));}
 vec2 e=vec2(ax-.165,q.y-.06);e=rot(-.22)*e;float ey=el(e,vec2(.105,.052));ov(c,#e8b048,ey-.022);ov(c,#140818,ey);
 ov(c,c*.72,max(abs(q.x)-.03,abs(q.y+.08)-.05));ov(c,h<.5?#b8203a:#5a1c3a,el(vec2(q.x,q.y+.24-.25*q.x*q.x),vec2(.095,.026)));ov(c,#e89a90,ci(vec2(ax-.22,q.y+.11),.035)+step(k,2.5)*0.);
 c*=.62+.5*sat(.62-q.x*.9+q.y*.35);c*=.72+.28*abs(w);return vec4(c,1.);}
vec3 at(vec2 p){
 // watered silk
 float fo=sin(p.x*17.+1.5*fb(vec2(p.x*2.,p.y*1.2+t*.03))*5.);float mo1=sin(p.y*42.+7.*fb(vec2(p.x*5.,p.y*2.-t*.02)));vec3 c=mix(#1c0c38,#5a2470,.5+.5*fo);c=mix(c,#8a3a88,step(.72,mo1)*.35*(.5+.5*fo));c*=.62+.5*gl(length(p-vec2(0,.1)),1.2);
 // three depths of ribbons
 for(int L=0;L<3;L++){float f=float(L);float gx=L==0?.150:L==1?.217:.290;float s=L==0?.088:L==1?.128:.165;float x=p.x/gx+(L==2?.5:L==1?.5:.0);float id=floor(x);float cx=(id+.5-(L==0?0.:.5))*gx;if(L==2&&abs(cx)>.35&&abs(cx)<.5)continue;
  float H=L==0?.21:L==1?.262:.8;float off=L==0?h1(id*3.+1.)*.21:L==1?(mod(id,2.)<.5?.165:.165+.0):.150;float yy=(T-off)/H;float iy=floor(yy+.5);if(L==2&&iy>0.5)iy=1.;float cy=A-off-iy*H;
  float sd=id*7.3+iy*3.1+f*19.;float sw=.007*sin(t*.7+sd);vec2 q=p-vec2(cx+sw,cy);float dim=L==0?.34:L==1?.72:1.;
  ov(c,mix(#e8503c,#d8a048,h1(id+f*5.))*dim*.8,abs(p.x-cx-sw)-PX*(.55+.2*f));
  float cy1=t*.16+h1(sd)*6.;float tn=fract(cy1/2.);float w=cos(.5*sin(t*.5+sd)+3.1416*(ss(.0,.10,tn)-ss(.32,.42,tn)));vec4 m=mask(q/s,h1(sd+2.),w);
  if(m.a>0.){c=mix(m.rgb*dim,#3a1858,.55*(1.-f*.5));}
  // plume or bow above
  ov(c,mix(#e8503c,#ffd070,h1(sd+4.))*dim,max(abs(abs(q.x)-.020*s*8.)-.014*s*8.*sat(abs(q.x)/(.02*s*8.)),abs(q.y-s*.56)-.010*s*8.*sat(abs(q.x)*30.)));}
 c+=#ffc878*mo(p,.10,vec2(.012,-.02),PX*.9,4.,.4)*.6;
 return c;}`};

SC.star_eater={place:"The mouth in the sky",see:"A ring of teeth around nothing. Whole constellations stretch into threads and go in, and a disc of burning starlight turns where they vanish.",glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(.0,A-.21);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);
 float bend=.055/(r+.03);vec2 w=m+q*(1.-bend*.6);
 vec3 c=mix(#160a34,#050214,sat(r));float nb=fb(rot(.45/(r+.25)-t*.012)*q*3.2+2.);c+=#7a2a8a*.55*ss(.42,.85,nb)*ss(1.4,.2,r);c+=#2a4aa0*.35*ss(.5,.9,fb(rot(.45/(r+.25)-t*.012)*q*5.+9.));
 c+=#fff0e0*st(w,.055,.3)*ss(.17,.4,r);
 // stars being drawn in
 for(int i=0;i<3;i++){float f=float(i);float k=34.+18.*f;float tw=a+.55/(r+.12)+f;float id=floor(tw/TAU*k);float h=h1(mod(id,k)+f*70.);float u=fract(log(r+.03)*.55+t*(.10+.09*h)+h*7.);float ln=ss(.80-.14*gl(r-.15,5.),1.,u)*step(.45,h);float wd=abs(fract(tw/TAU*k)-.5);c+=mix(#ffd0a0,#a0c8ff,h1(id+4.))*ln*step(wd,.10+.02/(r+.1))*ss(.13,.24,r)*.95;}
 // disc, tilted
 vec2 dq=rot(.16)*q;float ph=0.;for(int s=0;s<2;s++){bool front=s==1;vec2 e=vec2(dq.x,dq.y*3.4);float er=length(e),ea=atan(e.y,e.x);float ds=ss(.21,.25,er)*ss(.62,.32,er);float st1=fb(vec2(cos(ea+3.2/(er+.12)-t*.8),sin(ea+3.2/(er+.12)-t*.8))*2.6+er*9.);float dop=.65+.5*cos(ea-2.8);vec3 dk=g3(#7a1f5a,#f08040,#fff4d0,sat(ds*(.35+.9*st1)*dop+.12));bool hf=dq.y<0.;if(front==hf){c=mix(c,dk,sat(ds*(.35+1.2*st1)));}
  if(!front){// the maw
   float tt=a*14./TAU+t*.05;float ti=floor(tt);float tf=abs(fract(tt)-.5)*2.;float gum=.205+.008*sin(a*9.+t);float ch=.016*sin(t*.7);float tl=.058+.02*h1(ti)+ch;
   float inn=r-gum;ov(c,#ffd8a0*1.,abs(r-gum-.022)-.0045);ov(c,mix(#a83a6a,#4a1444,sat((r-.17)*14.)),r-gum-.018);ov(c,#04010c,r-gum+.012);
   float th=gum-.006-tl*(1.-pow(tf,1.6));if(r<gum-.004&&r>th)c=mix(#b86a5a,#fff0d0,sat(1.-tf*.8-(gum-r)*2.));
   float core=length(q);c+=#ffb060*.55*gl(core,24.)*(.7+.3*sin(t*1.7));float sr=max(abs(q.x),abs(q.y))+min(abs(q.x),abs(q.y))*3.;ov(c,#fff4c8,sr-.045-.008*sin(t*2.));}}
 c+=#ff9a50*.25*gl(abs(r-.23),13.);
 return c;}`};

SC.corners={place:"Down the tower",see:"You look straight down the middle of a prison tower. Tier after tier of barred cells drops away under the Loom, and a searchlight sweeps the walls.",glsl:`
vec3 at(vec2 p){
 vec2 q=p-vec2(0,A-.545);vec2 s=vec2(q.x,q.y*1.24);float m=max(abs(s.x),abs(s.y));float side=abs(s.x)>abs(s.y)?1.:0.;float al=(side>.5?s.y:s.x)/m;
 float z=1./max(m,.05);float zz=z*1.55+t*.045;float tier=floor(zz),f=fract(zz);float lt=sat(1.35-z*.30);
 float wall=side*2.+step(0.,side>.5?s.x:s.y);
 // masonry
 float row=floor(f*7.);float bk=al*16.+.5*mod(row,2.);float id=h2(vec2(floor(bk),row+tier*9.+wall*50.));vec3 c=mix(#3a3450,#756a80,id*.5+.35*fb(vec2(al*20.,zz*9.)));c=mix(c,#16122a,step(min(fract(bk)*.8,fract(f*7.)),.10));
 c*=side>.5?.72:1.;c*=s.y>0.&&side<.5?1.18:1.;
 // cells
 float k=al*3.5+.5*0.;float ci0=floor(k+.5);float x=k-ci0;float cid=h2(vec2(ci0+wall*11.,tier+3.));float cor=ss(.80,.84,abs(al));
 float ar=max(abs(x)-.30,max(f-.80,.24-f));float rd=length(vec2(x/.30,(f-.46)/.22))-1.;if(f<.46)ar=max(abs(x)-.30,rd*.3);
 float fl=.86+.14*sin(t*(1.5+cid*2.)+cid*40.);float on=step(.42,cid);
 if(cor<.5){ov(c,#a8988e*(side>.5?.75:1.),ar-.055);ov(c,#1a1428,ar-.018);
  if(ar<0.){c=mix(#0c0a1c,mix(#ffb85a,#d8602c,ss(.3,.8,f))*fl,on*(.55+.45*gl(abs(x),2.)));float br=abs(fract(x*8.+.5)-.5)/8.;ov(c,#14101e,min(br-.022,abs(f-.5)-.018));}
  c+=#ff9a40*.24*on*fl*gl(max(ar,0.),7.);}
 // walkway and rail
 if(f<.11){c=mix(#8a7a86,#4a4058,f*8.)*(side>.5?.8:1.);c=mix(c,#e0c0a0,step(f,.022));}
 if(f>.11&&f<.21){float ps=abs(fract(al*21.)-.5);ov(c,#15101f,max(ps-.12,0.)-.001);ov(c,#c89868*.7,abs(f-.20)-.010);}
 // iron corners
 if(cor>.5){float e=(abs(al)-.82)/.18;c=mix(#2a2438,#8a7078,sat(1.-abs(e-.45)*2.));c=mix(c,#14101e,step(e,.10));vec2 rv=vec2(e-.5,(fract(zz*4.)-.5)*.8);ov(c,#f0b878,length(rv)-.13);}
 // depth
 c=mix(c,#0c0a20,1.-sat(lt));c*=.62+.42*ss(.3,.7,m);
 // searchlight
 float an=atan(q.y,q.x);float b=t*.42;float da=abs(atan(sin(an-b),cos(an-b)));float bm=ss(.40,.30,da);c=c*(1.+1.05*bm)+#ffe8b0*.10*bm;c+=#fff0c0*.05*step(da,.16);
 // one corner is shut: chains and a red lamp, moving round
 float wh=mod(floor(t/8.),4.);vec2 cs=vec2(wh<.5||wh>2.5?-1.:1.,wh<1.5?1.:-1.);float rl=gl(length(q-cs*vec2(.47,.40)),5.)*ss(0.,.12,fract(t/8.))*ss(1.,.88,fract(t/8.));c+=#ff3a2a*.75*rl;
 c+=#e8d8c8*mo(p,.12,vec2(.006,-.03),PX*.7,8.,.4)*.5;
 return c;}`};

SC.moon_herself={place:"The Moon, in person",see:"She has come down herself. Her whole face hangs clear above the Loom, ringed with light, and watches the market below.",glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(.010*sin(t*.23),A-.124+.005*sin(t*.35));vec2 q=p-m;float r=length(q);
 vec3 c=g3(#1c1c44,#3a3568,#8a6a86,sat(T/1.0));c+=#f0ecff*st(p,.06,.34)*ss(.16,.4,r);
 for(int i=0;i<4;i++){float f=float(i);c+=#e8d0d8*.055*step(r,.21+.085*f+.010*sin(t*.5+f));}
 c+=#ffe8d0*.45*gl(r-.13,5.);
 float a=atan(q.y,q.x);float ry=pow(.5+.5*sin(a*12.+t*.07+1.5*sin(a*3.-t*.05)),3.);c+=#ffe0c8*.13*ry*gl(r-.14,1.9);
 vec4 k=sp(p,m,86.,1.);if(k.a>.5){c=k.rgb*1.08+.02;
  // her eyes: lids close now and then, and a slow light crosses her face
  c=mix(c,c*1.25,ss(.13,.0,abs(q.x+q.y*.5-(fract(t*.045)*2.4-1.2))));}
 for(int i=0;i<2;i++){float f=float(i);float y=A-(i==0?.075:.30)+.02*sin(p.x*3.+f*2.);float n=fb(vec2(p.x*2.+t*(.02+.015*f)+f*5.,(p.y-y)*13.));float e=ss(.09,.02,abs(p.y-y))*ss(.20,.50,abs(p.x+(.04-.08*f)));c=mix(c,mix(#d8c8dc,#6a5f92,sat(.5-(p.y-y)*8.)),ss(.40,.52,n)*e*.92);}
 // market below
 for(int i=0;i<4;i++){float f=float(i);float b=-A*.12-.145*f-.0;float kk=2.3-.25*f;vec2 w=rf(vec2(p.x+f*.41,p.y-b),kk,f*23.+3.);float h=b+w.x*1.35;if(p.y<h){float dd=h-p.y;c=mix(mix(#6a5a86,#120f26,f/3.),mix(#3e3664,#0a0818,f/3.),sat(dd*6.));c=mix(c,#f0e0e0,step(dd,PX*1.6)*(.85-.18*f));if(w.y>.5&&dd>.03)c=mix(#ffc878,c,step(.9,h1(floor(t*.2+p.x*0.)+f))*.0);
   }}
 for(int i=0;i<9;i++){float f=float(i);float k2=fract(h1(f)+t*.02);vec2 o=vec2((h1(f+2.)-.5)*1.9+.03*sin(t*.4+f),-A+k2*1.25);vec2 l=lan(p,o,.018);float fa=sin(k2*3.14);c+=#ffa850*.4*gl(length(p-o)-.016,20.)*fa;if(l.x>0.)c=mix(c,mix(#e8703a,#fff0b8,l.x),fa);}
 c+=#fff0e0*.5*mo(p,.15,vec2(.006,-.012),PX*.7,8.,.4);
 return c;}`};

SC.eclipse={place:"Totality",see:"A black sun with its corona streaming. Every so often the edge lets a bead of light through, and long shadows ripple over the hills.",glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(0,A-.235);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);float R=.215;
 vec3 c=mix(#2a1420,#08050a,sat(T*1.3));c=mix(c,#8a3a24,.75*ss(.5,1.05,T));
 c+=#ffe8d0*st(p,.06,.3)*ss(.45,.8,r);
 vec2 ca=vec2(cos(a),sin(a));
 float n=fb(ca*2.1+vec2(t*.05,-t*.04));float n2=fb(ca*5.5+vec2(-t*.07,r*1.6-t*.12));float fine=fb(ca*17.+vec2(r*2.-t*.18,3.));
 float len=.06+.42*pow(n,1.6);float d=r-R;
 float cor=exp(-d/(len*.55))*(.45+.8*n2)*(.55+.75*fine);
 if(d>0.){c=mix(c,g3(#5a1c1c,#e8803a,#fff0c8,sat(cor*1.05)),sat(cor*1.35));c+=#ffb060*.9*gl(d,42.);
  // arcs of fire at the rim
  float pr=pow(max(0.,sin(a*3.+1.+.25*sin(t*.2))),8.);c=mix(c,#ff6a3a,step(abs(d-.02*pr-.006),.006+.008*fb(ca*20.+t*.2))*step(.15,pr));}
 ov(c,#030203,r-R);if(r<R)c+=#3a2020*.35*ss(.72,1.,r/R)*fb(q*13.);
 // the bead
 float bt=fract(t*.07);float be=ss(.0,.25,bt)*ss(.6,.32,bt);float ba=2.25;vec2 bp=m+R*vec2(cos(ba),sin(ba));vec2 z=p-bp;float bl=length(z);c+=#fff4d8*be*(1.1*gl(bl-.012,26.)+.45*gl(min(abs(z.x),abs(z.y)),120.)*gl(bl,7.));
 c+=#ffe0b0*be*.5*gl(abs(d),90.)*ss(.8,.0,bl);
 for(int i=0;i<4;i++){float f=float(i);float y=-A*.02-.15*f+.10*(rg(p.x,2.1+f*.3,f*3.+2.)-.5);if(p.y<y){float dd=y-p.y;vec3 k=mix(#4a2420,#0e080a,f/3.);c=mix(k,k*.45,sat(dd*5.));c=mix(c,#ffa860,step(dd,PX*1.8)*(.8-.18*f)*ss(1.1,.0,abs(p.x)));float sh=sin((p.y*46./(1.+f*.5)+sin(p.x*5.+f)*1.6-t*1.5));c*=1.-.28*step(.2,sh)*(1.-.2*f);}}
 for(int i=0;i<7;i++){float f=float(i);vec2 o=vec2(mod(h1(f)*2.4+t*.05,2.6)-1.3,A-.16-.22*h1(f+3.)+.02*sin(t*.6+f));vec2 z2=p-o;float w=.012*sin(t*5.+f*2.);float b=max(abs(z2.y-abs(z2.x)*.5*(w*70.))-.0035,abs(z2.x)-.021);if(abs(o.x)<.95)ov(c,#0a0506,b);}
 c+=#ffb070*mo(p,.13,vec2(.012,.05),PX*.7,5.,.4)*.9;
 return c;}`};

SC.blood_moon={place:"Red tide",see:"An enormous red moon sits on the water. Its light runs toward you in broken bars, crows cross its face, and two very different dead trees stand at the edges.",glsl:`
float tree(vec2 q,float s){float b=sg(q,vec2(0,-.6),vec2(.03,.05))-.028+.02*q.y;b=min(b,sg(q,vec2(.03,.05),vec2(-.04,.32))-.014+.018*q.y);b=min(b,sg(q,vec2(.03,.05),vec2(.15,.24))-.012);b=min(b,sg(q,vec2(.15,.24),vec2(.17,.40))-.006);b=min(b,sg(q,vec2(.15,.24),vec2(.29,.29))-.0055);b=min(b,sg(q,vec2(-.0,.18),vec2(.09,.40))-.006);b=min(b,sg(q,vec2(-.04,.32),vec2(-.0,.5))-.0045);b=min(b,sg(q,vec2(.03,-.05),vec2(.20,.06))-.008);b=min(b,sg(q,vec2(.20,.06),vec2(.26,.16))-.005);b=min(b,sg(q,vec2(.29,.29),vec2(.33,.38))-.0035);b=min(b,sg(q,vec2(.22,.265),vec2(.27,.2))-.0035);return b;}
float tre2(vec2 q){float b=sg(q,vec2(.09,-.6),vec2(.02,-.12))-.036+.02*q.y;b=min(b,sg(q,vec2(.02,-.12),vec2(-.05,.10))-.022);b=min(b,sg(q,vec2(-.05,.10),vec2(-.03,.30))-.013);b=min(b,sg(q,vec2(-.03,.30),vec2(-.10,.52))-.007);b=min(b,sg(q,vec2(-.03,.30),vec2(.05,.44))-.006);b=min(b,sg(q,vec2(-.05,.10),vec2(-.13,.19))-.009);b=min(b,sg(q,vec2(-.13,.19),vec2(-.12,.33))-.005);b=min(b,sg(q,vec2(.02,-.12),vec2(.15,.0))-.014);b=min(b,sg(q,vec2(.15,.0),vec2(.26,.03))-.008);b=min(b,sg(q,vec2(.15,.0),vec2(.17,.20))-.007);b=min(b,sg(q,vec2(.17,.20),vec2(.25,.30))-.004);b=min(b,sg(q,vec2(.26,.03),vec2(.33,.14))-.005);b=min(b,sg(q,vec2(.17,.12),vec2(.10,.22))-.004);return b;}
vec3 at(vec2 p){
 float hz=-.17;vec2 m=vec2(0,A-.40);float R=.425;bool wt=p.y<hz;vec2 u=p;float d=hz-p.y;
 if(wt){float wv=(ns(vec2(p.x*6.+t*.2,p.y*46./(1.+d*4.)+t*.9))-.5);u=vec2(p.x+wv*(.03+.22*d),hz+d*1.25+wv*.05);}
 vec2 q=u-m;float r=length(q);
 vec3 c=g3(#1c0614,#5a1026,#c83a34,sat((A-u.y)/.95));c+=#ffd0c0*st(u,.07,.28)*ss(.5,.8,r)*(wt?0.:1.);
 c+=#ff4a3a*.42*gl(r-R,4.);
 if(r<R){vec2 z=q/R;float n=fb(z*2.4+vec2(t*.008,3.));float l=.62+.32*dot(z,vec2(-.55,.6))-.35*pow(r/R,6.);vec3 k=g3(#5a0a1c,#d82a34,#ffb090,sat(l+.26*(n-.5)));k=mix(k,#8a1226,.65*ss(.52,.62,n));if(!wt)for(int i=0;i<6;i++){float f=float(i);vec2 cc=vec2(h1(f+1.)-.5,h1(f+5.)-.42)*1.35;float cr=.05+.10*h1(f+9.);float e=length(z-cc);k=mix(k,#a01c2c,step(e,cr)*.6);k=mix(k,#ffb898,step(abs(e-cr),.012)*step(0.,dot(z-cc,vec2(.6,-.7)))*.7);}c=k;}
 float cl=fb(vec2(u.x*1.6+t*.018,u.y*10.));c=mix(c,#3a0a1e,ss(.55,.66,cl)*.82*ss(.55,.1,abs(u.y-.18)));
 float y1=hz+.02+.10*rg(u.x,3.,2.)*ss(.15,.7,abs(u.x));if(u.y<y1&&!wt)c=#1a0610;
 if(wt){c*=mix(.85,.45,sat(d*2.));float br=ns(vec2(p.x*6.,20.*log(d+.07)-t*.9));c+=#ff7a5a*step(.62+.3*sat(abs(p.x)/(.32+.5*d)),br)*.55;c=mix(c,#0c0308,step(br,.2)*.5);}
 c=mix(c,#e85a4a,.35*gl(abs(p.y-hz),34.));
 for(int i=0;i<9;i++){float f=float(i);float sp1=.045+.03*h1(f);vec2 o=vec2(mod(h1(f)*2.8+t*sp1,2.8)-1.4,A-.10-.18*h1(f+3.)+.025*sin(t*.5+f*2.));float s=.7+.7*h1(f+6.);vec2 z=(p-o)/s;float fl=sin(t*(4.5+h1(f)*2.)+f*2.);float ax=abs(z.x);float w=max(abs(z.y-ax*.75*fl+ax*ax*9.*fl)-.0075*(1.-ax*20.*.6),ax-.045);w=min(w,el(z,vec2(.018,.008)));ov(c,#0c0208,w);}
 float tr=min(tree(p-vec2(-.565,-.06),1.),tre2(p-vec2(.50,-.16)));ov(c,#0c0308,tr);ov(c,#a82a34,max(tr,-tr-.006)+step(0.,-(abs(p.x)-.5))*0.);
 c+=#ff9a80*mo(p,.12,vec2(.01,.06),PX*.7,2.,.45);
 return c;}`};

SC.reck_principal={place:"The first round: Principal",see:"The sum you borrowed, struck as one gold coin the size of the Moon. The Loom sits in its square hole while the lettering turns slowly around you.",glsl:`
float G(vec2 q){float r=length(q),a=atan(q.y,q.x);float h=0.;h+=ss(.012,.0,abs(r-.505)-.014);h+=.8*ss(.007,.0,abs(r-.342)-.004);
 float bd=abs(fract(a*60./TAU)-.5)/60.*TAU*.474;h+=.8*ss(.011,.004,length(vec2(bd,r-.474)));
 float n=20.;float b=a+t*.028;float k=b*n/TAU;float id=floor(k);vec2 u=vec2((fract(k)-.5)*TAU/n*.405,r-.405);vec2 c=floor(u/.0125+vec2(3.5,3.5));if(c.x>=0.&&c.x<7.&&c.y>=0.&&c.y<7.){float x=min(c.x,6.-c.x);float hh=h2(vec2(x+id*7.,c.y+3.));float on=step(.45,hh);if(mod(c.y,2.)<.5&&x>.5)on=max(on,step(.35,h2(vec2(id,c.y))));if(abs(c.x-3.)<.5)on=max(on,step(.4,h1(id)));h+=.9*on;}
 vec2 z=abs(q)-vec2(.27,.21);h+=.8*ss(.012,.0,abs(max(z.x,z.y))-.008);return h;}
vec3 at(vec2 p){
 vec2 q=p-vec2(0,A-.545);float r=length(q),a=atan(q.y,q.x);float R=.53;
 vec3 c=g3(#0c1034,#2a2866,#8a5a80,sat(T/1.1));c+=#f0ecff*st(p,.05,.34);
 float ry=pow(.5+.5*sin(a*14.+t*.09+sin(a*5.-t*.06)),3.);c+=#ffc060*.34*ry*gl(r-R,3.2);c+=#ffb040*.55*gl(r-R,7.);
 float cl=fb(vec2(p.x*1.6+t*.02,p.y*6.));c=mix(c,mix(#4a3a7a,#e8a070,gl(r-R,4.)),ss(.52,.66,cl)*.65);
 // the coin's edge, then its face
 vec2 e=q+vec2(0,.022);float re=length(e);if(re<R&&r>=R){c=mix(#a85a20,#5a2418,sat(-q.y*.8+.4));c*=.7+.5*step(.5,fract(atan(e.y,e.x)*40.));}
 if(r<R){float s=.0055;float d=G(q-vec2(-s,s))-G(q+vec2(-s,s));float h=G(q);
  vec3 k=g3(#a85c20,#e8a438,#ffd870,sat(.58+.55*dot(q/R,vec2(-.5,.62))+.12*(fb(q*7.)-.5)));k=mix(k,#ffe898,.22*sat(h));k=mix(k,#fff6c8,sat(-d)*.85);k=mix(k,#6a2c14,sat(d)*.80);
  float sw=sin(a*2.+t*.5);k+=#fff0b0*.42*ss(.80,1.,sw)*(.45+.55*sat(h));
  if(max(abs(q.x)-.27,abs(q.y)-.21)<0.)k=mix(#1a1440,#3a2c60,fb(q*4.+t*.05));c=k;}
 ov(c,#ffe8a0,abs(r-R)-.003);
 // glints
 for(int i=0;i<6;i++){float f=float(i);float th=f*1.047+.3+.02*t;float w=pow(.5+.5*sin(t*.8+f*2.4),12.);vec2 z=q-R*.95*vec2(cos(th),sin(th));c+=#fff8d8*w*(gl(min(abs(z.x),abs(z.y)),260.)*gl(length(z),26.)+gl(length(z),70.));}
 // clouds pass under it
 float cy=fb(vec2(p.x*2.1-t*.03,p.y*5.+3.));float lo=ss(-.32,-.52,p.y+.16*(cy-.5));c=mix(c,mix(#e8a878,#4a3470,sat(-(p.y+.30)*3.2+.5*cy)),lo*.92);
 c+=#ffe8b0*mo(p,.13,vec2(.0,-.03),PX*.8,3.,.4)*.8;
 return c;}`};

SC.reck_interest={place:"The second round: The Vig",see:"The debt feeds itself. Coin stacks climb out of the dark one coin at a time, ledger pages blow through, and rings of new coins spread from the first one.",glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(.0,A-.185);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);
 vec3 c=g3(#1c0e34,#4a1f58,#c06a6a,sat(T/1.0));c+=#ffe6d0*st(p,.065,.3)*ss(.5,.1,T);
 float sw=sin(2.*a-6.5*log(r+.1)+t*.55);c=mix(c,#8a3a78,.38*ss(.2,.9,sw)*gl(r,1.1));c+=#ffb070*.34*gl(r-.2,5.);
 for(int i=0;i<5;i++){float k=fract(t*.075+float(i)/5.);float R=.19+k*k*.95+.12*k;float d=abs(r-R)-.0035-.004*k;c=mix(c,#ffd090,step(d,0.)*sin(k*3.14)*.75);float n=floor(6.+k*k*30.);float s=abs(fract(a/TAU*n+t*.03)-.5)/n*TAU*R;float b=length(vec2(s,r-R))-.011;c=mix(c,#ffe8a8,step(b,0.)*sin(k*3.14));}
 // the coin that breeds: it turns, and throws off another
 {vec2 z=q-vec2(0,.045+.005*sin(t*.7));float w=.76+.24*cos(t*.8);float rr=length(vec2(z.x/w,z.y));float R=.088;c+=#ffc060*.5*gl(rr-R,11.);vec2 e=vec2((z.x-.012*(1.-w))/w,z.y);if(length(e)<R)c=mix(#b86a28,#7a3420,step(.5,fract(z.y*70.)));ov(c,#4a1a24,rr-R-.004);if(rr<R){float l=sat(.55+dot(vec2(z.x/w,z.y),vec2(-4.,5.)));vec3 kk=g3(#b8642a,#f0b040,#ffe890,l);kk=mix(kk,#fff0b0,step(R-.014,rr)*step(rr,R-.005));kk=mix(kk,#8a4420,step(abs(rr-R+.020),.0035));float sa=max(abs(z.x/w),abs(z.y));kk=mix(kk,#fff0b0,step(sa,.032));kk=mix(kk,#2a0f34,step(sa,.024));vec2 g=vec2(max(abs(z.x/w),abs(z.y)),min(abs(z.x/w),abs(z.y)))-vec2(.050,0);kk=mix(kk,#8a4420,step(max(abs(g.x)-.008,abs(abs(g.y)-.006)-.003),0.));kk+=#fff0c0*.5*ss(.88,1.,sin(z.x/w*12.+z.y*9.-t*1.4));c=kk;}}
 // stacks that grow
 for(int l=0;l<3;l++){float f=float(l);float kx=6.2-1.25*f;float x=p.x*kx+f*.37;float id=floor(x);float cx=(id+.5-f*.37)/kx;float w=.43/kx;float ch=.029+.007*f;float g=h1(id+f*31.);float grow=fract(t*.035*(.6+g)+h1(id*3.+f));float H=(.10+.62*pow(grow,1.4))*(.55+.6*g)*(1.-.17*f)*mix(.8,1.25,ss(.2,.7,abs(cx)));float n=floor(H/ch);float fall=ss(.93,1.,grow);float base=-A-.02-.0;float y=p.y-base-.12*(2.-f)*.55+fall*1.1;
  float wob=.10*w*sin(floor(y/ch)*2.3+id)*1.;float dx=(p.x-cx-wob)/w;float cur=.34*ch*sqrt(max(0.,1.-dx*dx));float yy=y+cur;float row=floor(yy/ch);float fy=fract(yy/ch);
  vec3 hi=mix(#ffc070,#ffe09a,f/2.)*mix(.55,1.,f/2.);vec3 lo=mix(#6a2a5a,#a84a2a,f/2.)*mix(.7,1.,f/2.);
  if(abs(dx)<1.&&row<n&&row>=-1.){c=mix(hi,lo,sat(.35+dx*.65));c=mix(c,lo*.45,step(fy,.22));c=mix(c,hi*1.1,step(.80,fy)*step(dx,.5));if(fract(dx*5.)<.3&&fy>.35&&fy<.75)c*=.82;}
  float ty=y-n*ch;float el1=length(vec2(dx,(ty)/(.42*ch)));if(el1<1.&&n>0.){c=mix(hi*1.12,lo*1.3,sat(el1*el1*.6+dx*.2));if(el1<.35)c=lo*.6;}
  float dr=1.-fract(H/ch);vec2 dz=vec2(dx,(ty-dr*.14)/(.36*ch));float d2=length(dz+vec2(0,.9));if(fall<.01&&dr>.12){if(d2<1.)c=lo*.7;if(length(dz)<1.)c=mix(hi*1.15,lo,sat(length(dz)*.7+dx*.3));if(length(dz)<.3)c=lo*.6;}}
 for(int i=0;i<11;i++){float f=float(i);float k2=fract(h1(f)-t*(.035+.03*h1(f+3.)));vec2 o=vec2(fract(h1(f+7.)+(1.-k2)*.5)*2.4-1.2,A+.1-k2*(2.*A+.2)+.05*sin(t*.9+f));vec2 z=rot(.7*sin(t*.8+f*2.)+f)*(p-o);z.x/=.35+.65*abs(cos(t*1.1+f));float s=.034+.012*h1(f+9.);float d=bx(z,vec2(s*.75,s));ov(c,#3a1a3a,d-.005);ov(c,mix(#fff0d0,#d8a88a,sat(.5-z.y*12.)),d);if(d<-.006){float ln=step(.55,fract(z.y*95.))*step(abs(z.x),s*.55);c=mix(c,#a0486a,ln*.75);ov(c,#d8303a,bx(z-vec2(s*.3,-s*.62),vec2(.006,.005)));}}
 return c;}`};

SC.reck_penalty={place:"The last round: The Penalty",see:"The same coin, breaking. Fire opens the cracks around the Loom, pieces lift away into a red storm, and the embers climb.",glsl:`
vec3 at(vec2 p){
 vec2 q=p-vec2(0,A-.545);float br=.5+.5*sin(t*.5);float r=length(q);
 vec3 c=g3(#1c040e,#5a0e1c,#c83c28,sat(T/1.15));float cl=fb(vec2(p.x*1.8+t*.05,p.y*3.4)+.9*fb(p*2.6+vec2(t*.04,-t*.02)));c=mix(c,#14040c,ss(.40,.62,cl)*.85);c=mix(c,#ff7a3a,ss(.66,.80,cl)*.45);
 c+=#ff5a28*(.50+.10*br)*gl(r-.52,5.);
 // slabs: straight-edged pieces, each pushed out from the middle
 float S1=6.2;float best=9.,sec=9.;vec2 bc=vec2(0),sc=vec2(0);vec2 u=q*S1;vec2 g=floor(u);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=g+vec2(float(i),float(j));vec2 z=o+.5+.72*(vec2(h2(o+7.),h2(o+23.))-.5);float d=dot(u-z,u-z);if(d<best){sec=best;sc=bc;best=d;bc=z;}else if(d<sec){sec=d;sc=z;}}
 float ed=(sec-best)/(2.*length(sc-bc)+.001)/S1;float hh=h2(floor(bc)+3.);vec2 cc=bc/S1;float cr=length(cc);
 float gap=.0035+.010*ss(.22,.52,cr)*(.75+.35*br)+.006*step(.7,hh);float gone=step(.52,cr+.10*(hh-.5));
 float heat=.72+.28*sin(t*1.3-cr*14.+hh*6.);
 if(gone<.5){if(ed>gap){vec2 z=q-cc;float til=(hh-.5)*.9;float l=sat(.46+.55*dot(q/.53,vec2(-.5,.6))+til*.35);vec3 k=g3(#4a1414,#b85a28,#ffc060,l);
   float rr=length(q);float a=atan(q.y,q.x);k=mix(k,#ffdc90,.7*step(abs(rr-.478),.007));k=mix(k,#5a1c14,.7*step(abs(rr-.463),.006));float kk=a*20./TAU;vec2 w=vec2((fract(kk)-.5)*TAU/20.*.405,rr-.405);vec2 c2=floor(w/.0125+3.5);if(c2.x>=0.&&c2.x<7.&&c2.y>=0.&&c2.y<7.){float x=min(c2.x,6.-c2.x);if(h2(vec2(x+floor(kk)*7.,c2.y+3.))>.5)k=mix(k,#5a1c14,.65);}
   k*=.72+.4*fb(q*16.);k=mix(k,#1c0810,.55*ss(.50,.68,fb(q*5.+4.)));k=mix(k,#ffe0a0,.75*step(ed,gap+PX*1.3)*step(0.,dot(z,vec2(-.5,.7))));k+=#ff5a20*.55*gl(ed-gap,55.)*heat;c=k;}
  else{c=mix(#ff6a24,#fff0b0,ss(gap,0.,ed)*heat);}}
 // pieces adrift
 for(int i=0;i<13;i++){float f=float(i);float an=f*TAU/13.+.3*h1(f);float R=.56+.20*h1(f+4.)+.03*sin(t*.35+f*2.);vec2 o=R*vec2(cos(an),sin(an)*.86);vec2 z=rot(.5*sin(t*.2+f)+f)*(q-o);float s=.026+.040*h1(f+8.);float d=max(abs(z.x)+abs(z.y)*.5-s,max(abs(z.y+.3*z.x)-s*.8,z.x*.8-z.y*.6-s*.7));c+=#ff6a2a*.22*gl(d,30.);ov(c,#14040c,d-.005);if(d<0.){vec3 k=mix(#7a2c1c,#ffc868,sat(.5+dot(rot(-f)*z,vec2(-7.,9.))));k*=.75+.4*ns(z*60.+f*9.);k=mix(k,#ff7a30,step(-.007,d)*.8);c=k;}}
 for(int i=0;i<2;i++){float f=float(i);c+=mix(#ff7a30,#ffd890,f)*mo(p,.09+.05*f,vec2(.03+.02*f,.12+.05*f),PX*(.8+.4*f),4.+f*5.,.55);}
 float sm=fb(vec2(p.x*2.4+t*.06,p.y*4.-t*.05));c=mix(c,#1c0610,ss(-.30,-.55,p.y+.2*(sm-.5))*.80);
 return c;}`};

// The Toll Keeper: two more versions to choose from.
const ALT={};
ALT.toll_keeper_b={place:"The pin board",see:"Your coins rattle down a board of brass pins, round the Loom and out of sight. Every pin they touch rings with light.",glsl:`
vec3 at(vec2 p){
 vec2 q=p-vec2(0,A-.545);float r=length(q),a=atan(q.y,q.x);
 // painted board: sun rays round the Loom
 float ra=fract(a*20./TAU);vec3 c=mix(#241048,#4a1c68,step(.5,ra));c=mix(c,#1a0c34,ss(.5,1.15,r)*.7);c+=#ff9a50*.28*gl(r-.3,3.);
 for(int i=0;i<3;i++){float f=float(i);float R=.50+.17*f;c=mix(c,#e8a040,step(abs(r-R),.0035)*.8);float n=24.+12.*f;float al=(fract(a*n/TAU+t*.02*(mod(f,2.)*2.-1.))-.5)*TAU/n*R;c=mix(c,i==1?#4ac8b8:#ffc860,step(length(vec2(al,r-R-.030)),.0085));}
 float fr=bx(q,vec2(.392,.318));float S0=.105,H=.092;
 // pins on a staggered lattice
 float row=floor((T+.5*H)/H);float ox=.5*mod(row,2.);float col=floor(p.x/S0+ox+.5);vec2 pin=vec2((col-ox)*S0,A-row*H);
 float lit=0.;vec3 k=c;float best=9.;vec2 bz=vec2(0);float bw=1.;float tail=0.;
 for(int i=0;i<17;i++){float f=float(i);float sp1=2.0+.7*h1(f+2.);float life=(2.*A+.3)/H;float pr=t*sp1+h1(f)*life;float cyc=floor(pr/life);float s=mod(pr,life);float rw=floor(s),fs=fract(s);float x0=floor((h1(f*3.+cyc*7.)-.5)*11.99+.5)*S0;
  float d0=h1(f+cyc*5.)>.5?1.:-1.;float m0=mod(rw,4.),m1=mod(rw+1.,4.);float o0=m0<2.5?m0:1.,o1=m1<2.5?m1:1.;float x=x0+d0*.5*S0*mix(o0,o1,fs);float y=A+.10-(rw+fs*fs)*H+.030*sin(fs*3.1416);vec2 z=p-vec2(x,y);float d=length(z);if(d<best){best=d;bz=z;bw=.5+.5*abs(cos(t*3.+f*2.));}
  vec2 hp=vec2(x0+d0*.5*S0*o0,A+.10-rw*H-.022);lit=max(lit,gl(length(pin-hp),24.)*exp(-fs*2.6));}
 vec2 pz=p-pin;float pd=length(pz);c*=1.-.35*gl(length(pz-vec2(.006,-.010))-.012,90.);c+=mix(#ffb040,#fff0b0,lit)*lit*.75*gl(pd-.012,20.);c=mix(c,#ffe8a0,lit*step(abs(pd-.034*(1.4-lit)),.0028)*.8);
 ov(c,#1a0a1c,pd-.0155);ov(c,mix(mix(#8a4a20,#ffd878,sat(.5+dot(pz,vec2(-30.,38.)))),#fffbe0,lit*.7),pd-.0125);
 c+=#ffb040*.28*gl(best-.03,18.);{vec2 z=vec2(bz.x/bw,bz.y);float d=length(z);ov(c,#3a1410,d-.0345);if(d<.030){c=g3(#b8641f,#f8bc40,#fff4b0,sat(.52+dot(z,vec2(-13.,17.))));c=mix(c,#a85a22,step(abs(d-.022),.0028));c=mix(c,#3a1410,step(max(abs(z.x),abs(z.y)),.0072));}}
 // rail round the window
 float fd=abs(fr-.006)-.010;ov(c,#1a0a1c,fd-.005);if(fd<0.)c=mix(#8a4420,#ffd070,sat(.5-(fr-.006)*45.));
 return c;}`};

ALT.toll_keeper_c={place:"The night queue",see:"A long line of lanterns climbs the switchbacks toward one lit gate at the top of the pass. Everyone up there is waiting to pay.",glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#0a1030,#282a62,#6a4a7a,sat(T/.75));c+=#f0f0ff*st(p,.05,.38)*ss(.45,.1,T);
 float cl=fb(vec2(p.x*1.6+t*.015,T*8.));c=mix(c,#4a4480,ss(.52,.7,cl)*.6*ss(.5,.1,T));
 vec2 g0=vec2(0,A-.232);c+=#ffa850*.55*gl(length((p-g0-vec2(0,.05))*vec2(.8,1.)),4.2);
 for(int i=0;i<2;i++){float f=float(i);float y=A-.26-.08*f+(.34-.1*f)*(rg(p.x+f*2.,1.8+f,3.+f)-.42);if(p.y<y){c=mix(mix(#46427e,#2c2a5c,f),#1c1a44,sat((y-p.y)*2.));c=mix(c,#c8c8f0,step(y-p.y,.008+.02*ns(vec2(p.x*24.,f)))*.6);}}
 // the pass itself
 float hy=A-.205-.62*pow(abs(p.x)*.85,1.35)-.03*(rg(p.x,9.,2.)-.5);
 if(p.y<hy){float dep=hy-p.y;float rk=fb(vec2(p.x*7.,p.y*12.));c=mix(#3c3866,#14122e,sat(dep*1.2+.3*rk));c=mix(c,#5a5488,step(.60,rk)*.45);c=mix(c,#e0dcff,step(dep,.010+.03*ns(vec2(p.x*30.,2.)))*.75);
  // switchbacks: each leg runs the other way
  for(int i=0;i<11;i++){float f=float(i);float dir=mod(f,2.)*2.-1.;float y0=A-.285-.072*f-.0030*f*f;float hw=.13+.115*f;hw=min(hw,.47+.075*max(0.,f-3.));float sl=.036+.004*f;float x=p.x/hw;float y=y0+sl*x*dir+.006*sin(p.x*17.+f*3.);float w=.0085+.0011*f;float s=.60+.055*f;
   float rd=max(abs(p.y-y)-w,abs(p.x)-hw);if(rd<.03&&p.y<y)c*=.86;ov(c,mix(#6a5a80,#a88a88,sat((p.y-y)/w*.5+.5)),rd);c=mix(c,#1c1838,step(abs(p.y-y+w+.004),.004)*step(abs(p.x),hw));
   c+=#ff9a48*.30*gl(abs(p.y-y-.01),26./s)*step(abs(p.x),hw+.03);
   float gap=.040*s;float u=p.x*dir-t*.020*s;float id=floor(u/gap);float hh=h1(id+f*37.);if(hh>.16){float lx=(id+.5)*gap+t*.020*s;if(abs(lx)<hw){vec2 z=vec2((u-(id+.5)*gap),p.y-y-(.020+.003*abs(sin(t*3.+hh*20.)))*s);float d=length(z*vec2(1.,.85));c+=#ff9a40*.55*gl(d,46./s);ov(c,#120c24,max(abs(z.x)-.0065*s,abs(z.y+.017*s)-.012*s));ov(c,hh>.8?#ff6a4a:#ffc860,d-.0085*s);ov(c,#fff4c8,d-.0048*s);}}}}
 // the gate
 vec2 q=p-g0;float ax=abs(q.x);float wl=max(ax-.215,abs(q.y-.022)-.050);wl=min(wl,max(ax-.215,max(q.y-.088,-q.y+.06)+step(.5,fract(q.x*19.))*.03));wl=min(wl,max(abs(ax-.125)-.040,abs(q.y-.04)-.098));wl=min(wl,max(abs(abs(ax-.125)-.027)-.012,abs(q.y-.145)-.012));
 ov(c,#ffb060,wl-PX);if(wl<0.){vec2 b=vec2(fract(q.x*26.+.5*mod(floor(q.y*46.),2.)),fract(q.y*46.));c=mix(#5a4a70,#2a2248,sat(ax*4.));c=mix(c,c*.6,step(min(b.x,b.y),.13));c+=#ff9040*.35*gl(ax-.05,14.);vec2 wn=vec2(abs(ax-.125),q.y-.085);ov(c,#ffd070,max(wn.x-.009,abs(wn.y)-.018));}
 float ar=max(ax-.062,max(-q.y-.03,q.y<.03?-1.:length(q-vec2(0,.03))-.062));float fl=.92+.08*sin(t*3.1)*sin(t*1.7);c+=#ffb050*.7*gl(ar,17.)*fl;ov(c,#1a1028,ar-.008);if(ar<0.){c=mix(#fff4c0,#ff9a40,sat(length(q-vec2(0,.02))*11.))*fl;float up=.040*ss(.1,.25,fract(t*.16))*ss(.75,.6,fract(t*.16));float by=q.y-up;ov(c,#5a2030,max(abs(fract(q.x*46.)-.5)/46.-.0035,max(-by-.03,0.)));ov(c,#5a2030,abs(fract(by*28.)-.5)/28.-.0025+step(by,-.03));}
 // banners
 for(int i=0;i<2;i++){float s=float(i)*2.-1.;vec2 z=q-vec2(s*.125,.157);ov(c,#1a1028,max(abs(z.x)-.0022,abs(z.y-.018)-.024));float wv=.006*sin(z.x*70.-t*5.);ov(c,#e8443c,max(abs(z.y-.028-wv)-.010,abs(z.x-.026)-.024));}
 float ms=fb(vec2(p.x*1.8-t*.04,p.y*5.+t*.02));c=mix(c,#5a5490,ss(.52,.75,ms)*.42*ss(.0,-.4,p.y));
 c+=#e8e8ff*.55*mo(p,.10,vec2(-.03,-.05),PX*.8,5.,.45);
 return c;}`};
