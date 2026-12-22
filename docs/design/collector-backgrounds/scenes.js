// Proposed Collector backgrounds: a review draft, not used by the game.
const SC={};
// Each scene: at(p) returns the colour at p (x -1..1, y up), T is the distance down from the top edge, t seconds.
SC.tax_man={place:'The counting house',see:'His hat and two coin-bright eyes loom over the Loom. Columns of figures climb the ledger wall, and a lamp swings across them.',glsl:`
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
 // shoulders and hat
 vec2 h=vec2(p.x-.01*sin(t*.4),p.y-A+.0+.006*sin(t*.9));
 float ab=abs(h.x);float body=max(h.y+.36+.16*sat(ab*3.-.2)*sat(ab*3.-.2)+.5*max(0.,ab-.3)*max(0.,ab-.3)*4.,ab-.62-.05*sin(h.y*2.));body=min(body,bx(h-vec2(0,-.42),vec2(.1,.12)));
 float face=el(h-vec2(0,-.25),vec2(.17,.17));
 ov(c,mix(#120b0e,#2a1c1c,ss(-.75,-.3,h.y)*(.5+.5*lit)),body);ov(c,#6e5040,max(body,-body-.007));float lap=abs(ab-.04-(-.36-h.y)*.35)-.006;ov(c,#3d2a27,max(lap,h.y+.4));ov(c,#e9d6b2,max(max(ab-(-.34-h.y)*.33,h.y+.36),-h.y-.8));ov(c,#7a2230,max(bx(h-vec2(0,-.55),vec2(.022+.02*sat((-h.y-.4)*2.),.17)),0.));
 ov(c,#0a0608,face);
 float br=h.y+.155+.42*h.x*h.x*(abs(h.x)<.4?1.:1.);
 float brim=max(abs(br)-.02*(1.3-abs(h.x)*2.),abs(h.x)-.43);
 float cr=max(bx(h-vec2(0,-.045),vec2(.185-.1*h.y*.3,.12)),-el(h-vec2(0,.085),vec2(.1,.035)));
 ov(c,#1b1416,cr);ov(c,mix(#2b2022,#4b3833,ss(.05,-.16,h.x)),max(cr,h.x+.1));
 ov(c,#c9ab87,max(cr,abs(h.y+.118)-.017));
 ov(c,#171012,brim);ov(c,#6b5145,max(brim,-(br-.008)));
 float bl=step(.04,abs(sin(t*.55)));
 for(int i=0;i<2;i++){vec2 e=h-vec2(float(i)*.15-.075,-.212);float o=el(e,vec2(.034,.034*bl+.002));ov(c,#ffcf6a,o);ov(c,#0a0608,bx(e-vec2(.012*sin(t*.35),0),vec2(.0075)));c+=#ffb84a*.22*gl(o,26.)*step(0.,o);}
 c+=#ffdca8*mo(p,.13,vec2(.004,.012),PX*.6,3.,.5)*lit*.6;
 return c;}`};

SC.fog={place:'The drowned village',see:'Rooftops and pines drift in and out of rolling banks. The fog keeps winding into a face, with two small eyes that follow you.',glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(0,A-.19);vec2 q=p-m;float r=length(q*vec2(.8,1.15)),a=atan(q.y,q.x);
 vec3 c=mix(#5f5f70,#1d1c2a,sat(T/(2.*A)*1.1));
 float w=sin(3.*a-7.*log(r+.05)-t*.45)*.5+.5;w*=ss(.75,.1,r);
 c=mix(c,#b9b8c0,w*.62);c+=#d8d6da*gl(r,7.)*.25;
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
 float bl=step(.05,abs(sin(t*.37)));
 for(int i=0;i<2;i++){vec2 e=q-vec2(float(i)*.11-.055+.012*sin(t*.3),.015+.012*float(i));float o=el(e,vec2(.027,.03*bl+.002));c=mix(c,#2b2434,.6*gl(o,60.));ov(c,#e8b0a2,o);ov(c,#3a1f2a,bx(e-vec2(.009*sin(t*.3),0),vec2(.008)));}
 return c;}`};

SC.ox={place:'The last furrow',see:'A colossal ox stands against the setting sun, breathing steam, while dust drifts off the field and the light moves along his horns.',glsl:`
vec3 at(vec2 p){
 float br=.008*sin(t*1.1);
 vec3 c=g3(#f0a05a,#a8432f,#2a1118,sat(T/.9));
 float s=ci(p-vec2(0,A-.2),.33);
 c=mix(c,#ffc878,gl(s,5.)*.75);ov(c,mix(#ffe2a0,#ff9a50,sat(T/.42)),s);
 float cl=fb(vec2(p.x*1.5+t*.02,T*9.));c=mix(c,#6b2630,ss(.55,.75,cl)*.6*ss(.6,.1,T));
 for(int i=0;i<3;i++){float f=float(i);float y=A-.36-.13*f+.1*(rg(p.x+t*.004*(f+1.),2.2,f+2.)-.5);vec3 k=mix(#7a2f2a,#2a1016,f/2.);if(p.y<y)c=mix(k,k*.55,ss(0.,.35,y-p.y));c=mix(c,#c8603a,.35*gl(abs(p.y-y),24.)*ss(.35,.75,fb(vec2(p.x*3.-t*.12,T*6.+f))));}
 vec2 h=p-vec2(0,A-.255+br);float ax=abs(h.x);vec2 q=vec2(ax,h.y);
 float d=max(h.y+.13+.55*ax*ax+.5*max(0.,ax-.42),ax-.6+.12*sin(h.y*3.+1.)); // shoulders
 d=min(d,el(h-vec2(0,-.09),vec2(.145,.215)));                     // head
 d=min(d,el(h-vec2(0,-.27),vec2(.105,.09)));
 d=min(d,el(rot(-.35)*(q-vec2(.205,.005)),vec2(.09,.036)));       // ears
 vec2 z=q-vec2(.1,.19);float ang=atan(z.x,-z.y);float hw=.034*ss(2.75,.2,ang)+.002;
 float horn=abs(length(z*vec2(.72,1.))-.125)-hw;horn=(z.x>0.&&ang<2.7)?horn:1.;
 float all=min(d,horn);
 float rim=sat(all*-26.);
 ov(c,mix(#7a3524,#24100f,ss(0.,.55,rim)),d);
 ov(c,mix(#ffd9a0,#5a3226,ss(-.4,.6,-z.y/.13+.35*sin(ang*4.-t*.7))),horn);
 float fur=fb(vec2(h.x*9.,h.y*22.));if(d<0.){c*=.8+.45*fur;c+=#ff9a50*.16*ss(.02,.16,h.y+.05)*fur;}
 float hd=min(el(h-vec2(0,-.09),vec2(.145,.215)),el(h-vec2(0,-.265),vec2(.108,.092)));ov(c,#160807,hd-.007);ov(c,mix(#4a231c,#2c1310,ss(-.02,.12,abs(h.x))),hd);if(hd<0.)c*=.8+.45*fur;ov(c,#8a4a38,el(h-vec2(0,-.275),vec2(.092,.07)));ov(c,#1a0909,el(rot(.5)*(q-vec2(.045,-.255)),vec2(.022,.014)));ov(c,#ffcf7a,abs(el(h-vec2(0,-.31+.004*sin(t*2.)),vec2(.05,.05)))-.007);
 ov(c,#5a2c22,max(el(h-vec2(0,.105),vec2(.06,.07)),fb(h*vec2(30.,8.))-.62));
 float bl=step(.05,abs(sin(t*.31)));
 vec2 e=q-vec2(.083,.045);float eo=el(rot(.35)*e,vec2(.026,.015*bl+.002));ov(c,#ffcf7a,eo);ov(c,#200a0a,bx(e,vec2(.006,.01)));c+=#ff8a3a*.3*gl(eo,30.)*step(0.,eo);
 for(int i=0;i<5;i++){float k=fract(t*.24+float(i)*.2);float sd=mod(float(i),2.)*2.-1.;vec2 o=h-vec2(sd*(.1+.42*k),-.24+.16*k*k);float n=fb(o*9.+vec2(0,-t*.4)+float(i)*5.);float m=ss(.0,-.05,length(o*vec2(1.,1.4))-.12*k-.05+.13*(1.-n))*(1.-k);c=mix(c,#ffe0c0,m*.5);}
 c=mix(c,#ffcf8a,mo(p,.11,vec2(.05,.012),PX*.6,1.,.6)*.7);
 return c;}`};

SC.weaver={place:'Under the great cloth',see:'Silk crosses on the diagonal as far as you can see. The Weaver hangs from its own thread, and light runs down each strand it plucks.',glsl:`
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

SC.glutton={place:'Inside the smile',see:'You are already in his mouth. Two rows of teeth close slowly on the Loom while sparks and heat are pulled down his throat.',glsl:`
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

SC.thief={place:'Rooftop, lights going out',see:'The moon wears his mask. A figure runs the ridge above the Loom, a searchlight a step behind, and windows go dark where he has been.',glsl:`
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
 float g=.075;vec2 q=p-vec2(x0,rd+g+.012*abs(sin(t*7.)));float ph=t*7.;
 float b=min(ci(q-vec2(.014,.036),.017),sg(q,vec2(.006,.018),vec2(-.006,-.026))-.014);
 b=min(b,sg(q,vec2(-.006,-.026),vec2(.035*sin(ph),-.07+.02*max(0.,cos(ph))))-.006);b=min(b,sg(q,vec2(-.006,-.026),vec2(-.035*sin(ph),-.07+.02*max(0.,-cos(ph))))-.006);
 b=min(b,ci(q-vec2(-.036,.02),.029));b=min(b,sg(q,vec2(.004,.012),vec2(-.02,.026))-.006);
 float cp=max(abs(q.y-.005-.02*sin(q.x*50.+t*9.)*sat(-q.x*12.))-.016*sat(1.+q.x*8.),max(q.x,-q.x-.13));
 ov(c,#8f2f38,cp);ov(c,#07050c,b);ov(c,#f3e6d8,bx(q-vec2(.021,.039),vec2(.007,.004)));
 return c;}`};

SC.crooked={place:'The broken gallery',see:'One candlelit hall in a few dozen slivers of glass, each holding it at the wrong angle. Something in the mirror grins, then moves to another piece.',glsl:`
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

SC.ash={place:'Where the hill was',see:'A buried mountain still burning inside. Its veins pulse, a plume lifts off the peak behind the Loom, and ash falls without stopping.',glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#1a1620,#4a3340,#8a4a3a,sat(T/.95));
 vec2 pk=vec2(.02,A-.17);
 float w=.12+.9*max(0.,p.y-pk.y);vec2 q=p-pk;float n=fb(vec2(q.x*3.4-sign(q.x)*.0,q.y*3.-t*.16)+vec2(0,3.));
 float pl=fb(vec2((q.x-.25*q.y+.05*sin(t*.2))*3.4+n*1.4,q.y*2.6-t*.13));float sm1=ss(.33,.6,pl)*ss(w*2.6+.12,w*.5,abs(q.x-q.y*.8))*step(-.02,q.y);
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

SC.hollow_monk={place:'The hood',see:'The Loom hangs inside an empty hood the size of a temple. Folds breathe, incense threads upward, and where a face should be there are only stars.',glsl:`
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

SC.ink_thief={place:'The inkwell',see:'Thick ink folds over itself and swallows a page of gold writing. The letters lift, bend and go under.',glsl:`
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

SC.gate={place:'The last gate',see:'Iron bars across a furnace sky. Chains run up both sides, and a padlock as big as a house swings over the Loom.',glsl:`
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

SC.sleeper={place:'Asleep above the weather',see:'A masked moon breathes in a slow sea of cloud. Paper stars hang on threads from the top of the sky and turn as she sighs.',glsl:`
float puff(vec2 p,float k,float sd){float x=p.x*k+sd;float i=floor(x);float d=9.;for(int j=-1;j<=1;j++){float c=i+float(j)+.5;float r=.42+.3*h1(c);d=min(d,length(vec2(x-c-.25*(h1(c+7.)-.5),p.y*k-.12*h1(c+3.)))-r);}return min(d/k,p.y);}
vec3 at(vec2 p){
 float br=sin(t*.7);
 vec3 c=g3(#141032,#3b2456,#a85a68,sat(T/1.05));
 c+=#ffe8d0*st(p,.075,.3)*ss(.6,.1,T);
 vec2 m=p-vec2(0,A-.20-.012*br);float R=.24+.006*br;
 for(int i=0;i<3;i++){float f=float(i);c=mix(c,#e88a6a,.13*step(length(m),R+.05+.055*f+.012*br));}
 if(length(m)<R)c=orb(m,R,#ffeccb,#e08a66);
 vec4 k=sp(p,vec2(0,A-.175-.012*br),128.,1.);if(k.a>.5)c=mix(#1e1850,#9a8ae0,sat(dot(k.rgb,vec3(.4,.5,.1))*1.35-.1));
 // stitched lashes on the mask
 for(int i=0;i<2;i++){vec2 e=p-vec2(float(i)*.15-.075,A-.185-.012*br);float d=max(abs(length(e-vec2(0,.02))-.034)-.004,e.y-.004);ov(c,#2a1636,d);}
 for(int i=0;i<9;i++){float f=float(i);float x=(f-4.)*.205+.05*h1(f);if(abs(x)<.2)continue;float L=.05+.2*h1(f+4.);float an=.07*sin(t*.6+f*1.7);vec2 q=rot(an)*(p-vec2(x,A));ov(c,#c08a8a,max(abs(q.x)-PX*.55,-q.y-L));vec2 z=q+vec2(0,L+.022);z.x/=max(.18,abs(cos(t*.5+f)));float a=atan(z.x,z.y);float r=length(z)*(1.+.42*cos(a*5.+3.14));float s=r-.021;c+=#ffcf8a*.3*gl(s,26.);ov(c,mix(#ffb870,#fff0c8,step(0.,cos(t*.5+f))),s);}
 for(int i=0;i<6;i++){float f=float(i);float y=A-.47-.15*f+.013*sin(t*.7-f*.7);float d=puff(vec2(p.x+(.012+.01*f)*t*(mod(f,2.)*2.-1.)*.8+f*3.,p.y-y),3.2-.32*f,f*9.);vec3 hi=mix(#ffc4a0,#4a3470,f/5.);vec3 lo=mix(#a85a78,#1d1640,f/5.);if(d<0.){c=mix(hi,lo,ss(0.,.13,-d));c=mix(c,hi*1.12,step(-d,PX*1.6));}}
 float zf=fract(t*.12);for(int i=0;i<3;i++){float k2=fract(t*.1+float(i)/3.);vec2 z=p-vec2(.24+.17*k2+.02*sin(t+float(i)*2.),A-.2+.16*k2);float s=.016+.014*k2;float d=min(min(bx(z-vec2(0,s),vec2(s,.0035)),bx(z+vec2(0,s),vec2(s,.0035))),sg(z,vec2(-s),vec2(s))-.0035);c=mix(c,#fff0d8,step(d,0.)*sin(k2*3.14));}
 return c;}`};

SC.spider={place:'The dew web',see:'The Loom sits at the heart of a web strung with dew. The four lines that still score hum with light, and she lets herself down on a thread.',glsl:`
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
 // her
 float y=A-.135+.05*sin(t*.45);vec2 w=vec2(.13+.012*sin(t*.7),y);ov(c,#fff4e0,max(abs(p.x-mix(.13,w.x,sat((A-p.y)/(A-w.y))))-PX*.6,w.y-p.y));
 vec2 z=p-w;float ax=abs(z.x);float d=min(el(z-vec2(0,.012),vec2(.05,.062)),ci(z-vec2(0,-.06),.03));
 for(int i=0;i<4;i++){float f=float(i);float g=.012*sin(t*1.6+f*1.4+step(0.,z.x)*2.);vec2 k=vec2(.085+.008*f,.055-.052*f+g+.02),e=vec2(.105-.006*f,-.03-.055*f+g*.4+step(f,.5)*.14);d=min(d,min(sg(vec2(ax,z.y),vec2(.015,-.045),k)-.0058,sg(vec2(ax,z.y),k,e)-.0042));}
 ov(c,#efe0d0,d-PX*1.2);ov(c,#120c12,d);ov(c,#c8402e,min(el(z-vec2(0,.035),vec2(.017,.012)),el(z-vec2(0,.0),vec2(.012,.016))));ov(c,#4a3a44,el(z-vec2(-.02,.042),vec2(.009,.014)));
 float bl=step(.05,abs(sin(t*.4)));ov(c,#ffd080,bx(vec2(ax-.011,z.y+.07),vec2(.0045,.0045*bl)));
 return c;}`};

SC.carousel={place:'Beneath the canopy',see:'A striped canopy turns overhead with its bulbs chasing round the rim. Painted horses rise and fall on brass poles as they pass behind the Loom.',glsl:`
float horse(vec2 q){float d=el(q,vec2(.062,.03));d=min(d,sg(q,vec2(.04,.012),vec2(.078,.062))-.017);d=min(d,sg(q,vec2(.078,.066),vec2(.108,.05))-.0125);d=min(d,sg(q,vec2(.072,.08),vec2(.07,.092))-.005);
 d=min(d,sg(q,vec2(.045,-.012),vec2(.085,-.03))-.0085);d=min(d,sg(q,vec2(.085,-.03),vec2(.07,-.06))-.007);d=min(d,sg(q,vec2(.03,-.015),vec2(.045,-.066))-.0075);
 d=min(d,sg(q,vec2(-.045,-.01),vec2(-.075,-.04))-.009);d=min(d,sg(q,vec2(-.075,-.04),vec2(-.1,-.062))-.007);d=min(d,sg(q,vec2(-.035,-.012),vec2(-.045,-.066))-.0075);
 d=min(d,sg(q,vec2(-.058,.01),vec2(-.09,-.002+.006*sin(t*3.)))-.01);d=min(d,sg(q,vec2(-.09,-.0),vec2(-.1,-.03))-.007);return d;}
vec3 at(vec2 p){
 vec3 c=mix(#1a0a1e,#4a1730,sat(T*1.1));c+=#ffd0a0*mo(p,.16,vec2(.02,.0),PX*1.1,4.,.4)*.5;
 // mirrors on the drum
 float dr=abs(p.x)-.34;float px1=asin(clamp(p.x/.34,-1.,1.));float pn=fract(px1*2.4+t*.12);if(dr<0.){vec3 k=mix(#6a1c2c,#a8324a,sat(1.-abs(p.x)*2.6));k=mix(k,#e8b04a,step(abs(pn-.5),.36)-step(abs(pn-.5),.32));k=mix(k,mix(#ffe0b0,#b86a6a,fract(pn*2.+p.y*2.)),step(abs(pn-.5),.32)*.55);c=k*.8;}
 // floor
 float fy=-A+.14;if(p.y<fy){float z=1./(fy-p.y+.12);float a=p.x*z*.9+t*.16;c=mix(#7a2030,#e0a050,step(.5,fract(a*1.4)))*sat(1.1-z*.055);c=mix(c,#ffd98a,step(fy-p.y,.012));}
 // horses, far then near
 for(int pass=0;pass<2;pass++)for(int i=0;i<8;i++){float a=t*.17+float(i)*TAU/8.;float z=cos(a);if((pass==0)==(z>0.))continue;float x=sin(a)*.74;float s=1.+.42*z;float bob=.035*sin(t*1.5+float(i)*2.4);vec2 q=(p-vec2(x,-.03-.06*z+bob))/s;float f=cos(a)>0.?1.:-1.;
  float pl=abs(p.x-x)-.0055*s;float yb=-A+.13-.05*z;if(p.y>yb&&T>.06){vec3 br=mix(#8a4a1a,#ffe08a,step(.5,fract((p.y-p.x)*16.)));ov(c,mix(#2a0c18,br,.55+.45*(z*.5+.5)),pl);}
  vec2 h=vec2(q.x*f,q.y);float d=horse(h);float md=mod(float(i),4.);vec3 bd=md<.5?#f6e8d0:md<1.5?#d8a070:md<2.5?#5a3a4a:#e8c8c0;bd=mix(bd*.5,bd,sat(.55+h.y*12.));
  float sh=.42+.58*(z*.5+.5);ov(c,#1a0814*1.,d-.005);ov(c,bd*sh,d);ov(c,mix(#c8303c,#2f8f86,step(1.5,md))*sh,el(h-vec2(-.002,.012),vec2(.027,.02)));ov(c,#ffcf5a*sh,max(abs(h.y+.006)-.0035,abs(h.x)-.028));ov(c,#7a2a3a*sh,sg(h,vec2(.03,.04),vec2(.062,.078))-.007);ov(c,#1a0814,bx(h-vec2(.084,.068),vec2(.0035)));}
 // canopy
 float ed=.135+.05*(1.-p.x*p.x)+.0;vec2 q=vec2(p.x,p.y-A-.16);float a=atan(q.x*.62,-q.y)*3.4+t*.17;float sc=fract(a);float si=mod(floor(a),2.);
 float lim=ed+.032*sin(sc*3.1416);if(T<lim+.012)c*=.6;
 if(T<lim){c=mix(#b82a38,#f6dfb4,si);c*=.62+.45*sin(sc*3.1416)+.12*ss(.2,.0,T);c=mix(c,#7a1a2a,step(lim-.008,T)*(1.-si));}
 if(abs(T-ed+.018)<.017){c=mix(#e8a83a,#8a4a1a,step(ed-.012,T));}
 float bk=a*3.;float bi=floor(bk);float bf=(fract(bk)-.5)/ (3.*3.4*.62)*(.33);float on=step(mod(bi-floor(t*3.),3.),.5);float bd2=length(vec2(bf*1.0,T-ed+.018));
 c+=#ffb040*(.12+.45*on)*gl(bd2-.01,34.);ov(c,mix(#e8a050,#fff6d0,on),bd2-.0105);
 return c;}`};

SC.ferryman={place:'The black river',see:'A still river under a low moon. Paper lanterns drift by with their reflections, his boat slides across, and his lamp hangs at your side.',glsl:`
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
 // the boat
 float bx1=mod(t*.03+.55,3.)-1.5;vec2 b=p-vec2(bx1,-A+.235+.006*sin(t*.9));float hull=max(abs(b.x)-.36,max(b.y-.03-.42*b.x*b.x*b.x*b.x*8.-.11*b.x*b.x*3.,-b.y-.045+.25*b.x*b.x));
 float man=min(min(ci(b-vec2(-.2,.185),.021),el(b-vec2(-.2,.10),vec2(.036,.075))),max(abs(b.y-.205+.3*abs(b.x+.2))-.007,abs(b.x+.2)-.05));man=min(man,sg(b,vec2(-.3,.25),vec2(-.13+.02*sin(t*.8),-.1))-.0045);
 ov(c,#0a0612,man);ov(c,#c8804a,max(man,-(b.x+.2-.0)*1.-man*1.-.012)+.004);ov(c,#150b18,hull);ov(c,#8a5038,max(hull,-(b.y-.018-.42*b.x*b.x*b.x*b.x*8.-.33*b.x*b.x)));
 vec2 lp=vec2(.27,.12);ov(c,#1a0c18,sg(b,vec2(.27,.03),vec2(.27,.18))-.004);vec2 l=lan(b,lp,.026);c+=#ffb050*.55*gl(length(b-lp),8.);if(l.x>0.)c=mix(#e8803a,#fff0b8,l.x);if(l.y>0.)c=#2a1018;
 // his lamp, near
 vec2 L=vec2(.437,-.085);float fl=.9+.1*sin(t*2.7)*sin(t*1.3);vec4 k=sp(p,L,128.,1.);c+=#ff9a48*.55*fl*gl(length(p-L-vec2(0,.16)),5.5);if(k.a>.5)c=k.rgb*(1.+.25*fl*step(p.y,1.)*gl(length(p-L-vec2(0,.16)),9.))+#140810;ov(c,#2a1420,max(abs(p.x-L.x)-.009,p.y+.33));
 return c;}`};

SC.wanderer={place:'The long road',see:'He walks along the top of the Loom with his staff, and never arrives. The sun fills the sky behind him and the wind strips sand off every dune.',glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#5a2a4a,#d8604a,#ffb060,sat(T/.5));vec2 sc=vec2(.05,A-.24);float d=length(p-sc);
 c=mix(c,#ffd890,gl(d-.26,4.5)*.8);if(d<.27)c=mix(#fff2c0,#ff9a5a,sat((sc.y-p.y+.27)/.54));if(d<.27&&fract((T)*17.+t*.04)<sat((T-.2)*2.8))c=#e8704a;
 float cl=fb(vec2(p.x*1.4-t*.05,T*11.));c=mix(c,#7a3250,ss(.55,.68,cl)*.75*ss(.42,.12,T));
 float w=step(.86,ns(vec2(p.x*3.-t*1.7,floor(p.y/PX/2.)*1.7)));
 for(int i=0;i<5;i++){float f=float(i);float sp1=.018*(f*f+1.)*t;float x=p.x+sp1*.6;float y=A-(i==0?.27:.30+.135*f)+(.07+.03*f)*(sin(x*(2.6-.25*f)+f*2.1)*.5+.5*sin(x*(5.1-.5*f)+f)*.45);
  if(p.y<y){float dd=y-p.y;float slope=cos(x*(2.6-.25*f)+f*2.1);vec3 li=mix(#e8804a,#7a2c34,f/4.),dk=mix(#a8433f,#1f0e1c,f/4.);c=mix(li,dk,sat(.35-slope*.6+dd*2.2));c=mix(c,li*1.25,step(dd,PX*1.7));float rp=sin((p.y*70.+sin(x*11.+f)*2.6+x*9.));c*=.93+.1*step(.55,rp);}
  float sp2=y-p.y;c=mix(c,#ffc890,.55*ss(-.05,.0,sp2)*step(sp2,0.)*ss(.45,.75,ns(vec2(p.x*8.-t*2.2,p.y*20.+f*8.))));}
 c+=#ffcf9a*w*.16;
 // the ridge he walks
 float ry=A-.232+.006*sin((p.x+t*.05)*9.);if(p.y<ry&&p.y>ry-.03-.02*sin(p.x*4.+1.))c=mix(#4a1c2a,#8a3a38,step(.6,ns(vec2((p.x+t*.05)*40.,p.y*90.))));
 float g=t*2.6;vec2 q=p-vec2(-.13+.015*sin(t*.2),A-.232+.092+.004*abs(sin(g)));
 float b=max(abs(q.x+.004*q.y)-.022-.10*max(0.,-q.y-.0)*.9,max(q.y-.032,-q.y-.05));                    // cloak
 b=min(b,ci(q-vec2(.006,.045),.016));float hat=max(q.y-.082+abs(q.x-.006)*.62,-(q.y-.046));hat=max(hat,-(q.y-.048)+0.);b=min(b,hat);
 b=min(b,sg(q,vec2(.0,-.04),vec2(.026*sin(g),-.092+.012*max(0.,cos(g))))-.0065);b=min(b,sg(q,vec2(.0,-.04),vec2(-.026*sin(g),-.092+.012*max(0.,-cos(g))))-.0065);
 float cp=max(abs(q.y+.006+.014*sin(q.x*42.+t*7.)*sat(-q.x*9.))-.024,max(q.x,-q.x-.115));
 float stf=sg(q,vec2(.045,.085),vec2(.052+.018*sin(g*.5),-.092))-.0042;
 ov(c,#c8402e,cp);ov(c,#240a1a,min(b,stf));ov(c,#ffb070,max(hat,-(q.x-.006)*1.-.0+abs(q.x-.006)*.0-(.082-q.y)*1.1+.0));
 c=mix(c,#ffe0b0,.8*mo(p,.14,vec2(.55,-.03),PX*.8,3.,.5));c+=#ffd8a0*.4*step(.985,ns(vec2(p.x*9.-t*5.,p.y*110.)));
 return c;}`};

SC.toll_keeper={place:'A thousand gates',see:'You keep walking and the gates keep coming, one vermilion torii after another out of the mist, each with its lanterns lit and its hand out.',glsl:`
vec3 at(vec2 p){
 vec2 q=p-vec2(0,-.05);float r=length(q);
 vec3 c=mix(#f0b88a,#1c1838,sat(pow(r*1.5,.6)));c=mix(c,#0e1230,ss(.2,1.,r));
 // stone steps
 float V=t*.16;
 if(q.y<0.){float z=.30/max(-q.y,.012);float lane=abs(q.x)*z;float sv=fract(z*1.2+V*2.6);vec3 k=mix(#5a4a62,#2a2440,step(.28,sv));k=mix(k,#e8a06a,.35*gl(r,3.));k=lane<.62?k:mix(#1a2236,#101426,step(.5,ns(vec2(q.x*z*9.,(z+V*2.2)*5.))));c=mix(k,c,sat(z*.035)*.8);}
 for(int i=0;i<9;i++){float f=(8.-float(i))+1.-fract(V);float s=2.15/(pow(1.62,f*.92));float id=floor(V)+(8.-float(i));vec2 g=q/s;
  float fog=sat(f*.105);float px1=.40+.012*g.y;
  float d=max(abs(abs(g.x)-px1)-.034,max(g.y-.44,-g.y-.66));float post=d;
  float cur=.05*g.x*g.x*1.6;float top=max(abs(g.y-.485-cur)-.034,abs(g.x)-.60-.3*(g.y-.485));float tie=max(abs(g.y-.36)-.02,abs(g.x)-.47);float mid=max(abs(g.x)-.025,abs(g.y-.42)-.045);
  float al=min(min(post,top),min(tie,mid));if(al*s>.0){float sh=min(post,min(top,tie));if(sh*s<.012)c*=.8;}
  vec3 k=mix(#e05a34,#7a1e2c,sat((abs(g.x)-px1)*13.*sign(1.)+.5));k=tie<0.?mix(#d04e30,#7a1e2c,sat((.37-g.y)*30.)):k;
  k=top<0.?mix(#2a1a2c,#e86a3e,step(g.y-cur,.487)):k;k=mid<0.?#2a1a2c:k;if(post<0.&&g.y<-.54)k=#1c1426;
  k=mix(k,#f0b88a,fog*.85);k*=mix(1.,.55,ss(1.1,2.2,s));if(al<0.)c=k;
  for(int j=0;j<2;j++){float sd=float(j)*2.-1.;vec2 o=vec2(sd*(.29+.012*sin(t*1.1+id)),.27);vec2 l=lan(g,o,.036);c+=#ffb050*.42*gl((length(g-o)-.03),13.)*(1.-fog*.7)*step(s,1.9);if(max(abs(g.x-sd*.29)-.0025,abs(g.y-.325)-.02)<0.)c=#2a1420;if(l.x>0.)c=mix(#e8622e,#fff0b0,l.x);if(l.y>0.)c=#2a1420;}
 }
 c=mix(c,#e8a88a,.28*fb(vec2(p.x*2.+t*.05,p.y*5.-t*.02))*ss(.55,.0,abs(p.y+.1)));
 c=mix(c,#ffb090,.8*mo(p,.17,vec2(-.05,-.06),PX*1.1,5.,.4));
 return c;}`};

SC.parrot={place:'The echoing canopy',see:'One bird on the branch and three echoes behind it, each half as bright as the last. Shafts of green light swing through the leaves and feathers fall.',glsl:`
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

SC.miser={place:'The hoard',see:'An open chest pours without end. Two rivers of coin fall past the Loom onto a glittering heap.',glsl:`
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

SC.hawker={place:'Market street, closing bell',see:'Strings of lanterns sway over a street of steaming stalls. His brass bell rings above the Loom, and each ring rolls out through the crowd.',glsl:`
vec3 at(vec2 p){
 vec3 c=g3(#181030,#4a2248,#d8705a,sat(T/.72));c+=#ffe8d0*st(p,.08,.2)*ss(.25,.0,T);
 float ph=fract(t*.19);float ringing=gl(ph,5.);
 for(int i=0;i<3;i++){float f=float(i);float b=A-.43+.02*f;vec2 w=rf(vec2(p.x+f*.41,p.y-b),2.6+.6*f,f*13.+8.);float h=b+w.x*(1.1-.2*f);if(p.y<h){c=mix(mix(#7a3452,#2a1230,f/2.),#c86a5a,.3*ss(.12,-.1,p.y-b));if(w.y>.5&&h-p.y>.02)c=#ffca7a;}}
 // the street, stalls both sides in perspective
 vec2 vp=vec2(0,-.02);vec2 q=p-vp;
 if(q.y<-.0){float z=.16/max(-q.y,.02);float st1=step(.12,fract(z*3.))*step(.1,fract(q.x*z*2.5+.5*step(.5,fract(z*1.5))));c=mix(#3a1a34,#8a4a44,st1*.5+.2*gl(abs(q.x)*z,.5));c=mix(c,#ffb060,.45*gl(-q.y,6.));}
 c+=#ffc070*.6*gl(length(q*vec2(.8,1.4)),6.);
 for(int i=0;i<5;i++){float f=4.-float(i);float s=1.35/pow(1.62,f);for(int j=0;j<2;j++){float sd=float(j)*2.-1.;vec2 g=vec2(q.x*sd,q.y)/s;vec3 li=mix(#ffb868,#ff8a4a,h1(f+float(j)*5.));float dim=mix(1.,.62,step(f,.5));
   float bx0=bx(g-vec2(.86,-.1),vec2(.33,.32));ov(c,mix(#7a3a34,li,ss(-.35,.2,g.y))*dim*.85,bx0);
   for(int m=0;m<3;m++){float mm=float(m);ov(c,mix(#3a1626,#8a4a3a,h1(mm+f*3.)),max(abs(g.y-.02+.11*mm)-.008,bx0));vec2 gg=vec2(fract(g.x*11.+mm*.3)-.5,(g.y-.065+.11*mm)*11.);ov(c,mix(#e8a04a,#5aa08a,h1(floor(g.x*11.+mm*.3)+mm*7.+f))*dim,max(length(gg)-.38,bx0*11.));}
   ov(c,mix(#4a1c2c,#8a3a34,ss(-.45,-.2,g.y))*dim,bx(g-vec2(.86,-.33),vec2(.35,.1)));
   float aw=max(abs(g.y-.27-.18*(g.x-.5))-.075,abs(g.x-.83)-.40);float sc=fract(g.x*9.);aw=max(aw,-(g.y-.215-.18*(g.x-.5)+.022*sin(sc*3.14)));vec3 ak=step(.5,fract(g.x*4.5))>.5?#f0dcb8:(mod(f+float(j),2.)<.5?#c83a3c:#3a8a80);ov(c,ak*dim*mix(.65,1.05,ss(.2,.35,g.y-.18*(g.x-.5))),aw);
   vec2 o=vec2(.47,.13+.0);vec2 l=lan(g,o,.05);c+=#ffa040*.35*gl(length(g-o)-.04,10.);if(l.x>0.)c=mix(#e0522e,#fff0b0,l.x);if(l.y>0.)c=#3a1420;
   float sm1=ss(.5,.75,fb(vec2(g.x*5.+sd,g.y*4.-t*.35)))*ss(.2,.0,abs(g.x-.62))*ss(-.2,.05,g.y)*ss(.6,.2,g.y);c=mix(c,#ffe0c8,sm1*.45);}}
 for(int i=0;i<12;i++){float f=float(i);float d=.09+.2*h1(f+2.);float s=d*.55;float x=(h1(f)-.5)*1.1*(.4+d*2.4)+.05*sin(t*.12*(1.+h1(f+4.))+f*3.);vec2 g=(p-vec2(x,vp.y-d+.6*s+.004*abs(sin(t*2.5+f))))/s;float lg=sin(t*2.5+f*2.);float b=min(el(g-vec2(0,.44),vec2(.13,.16)),bx(g-vec2(0,.02),vec2(.17,.17))-.08);b=min(b,min(sg(g,vec2(.08,-.15),vec2(.08+.07*lg,-.6)),sg(g,vec2(-.08,-.15),vec2(-.08-.07*lg,-.6)))-.07);if(h1(f+8.)>.55)b=min(b,max(abs(g.x)-.34*sat((.78-g.y)*3.2),abs(g.y-.6)-.12));vec3 kk=mix(#2a1226,#5a2438,h1(f+6.));ov(c,#ffb070,b-.022);ov(c,mix(kk*.6,kk*1.5,ss(-.5,.6,g.y)),b);}
 // lantern strings
 for(int i=0;i<3;i++){float f=float(i);float sg1=(.09+.02*f)*(1.-p.x*p.x*.9)*1.;float yy=.012+.052*f+sg1*(.5+.5*f*.4)+.008*sin(t*.6+f*2.+p.x*2.);ov(c,#2a1024,abs(T-yy)-PX*.55);float k=5.5-.7*f;float x=(p.x+.09*f)*k;float id=floor(x);float cx=(id+.5)/k-.09*f;float cy=.012+.052*f+(.09+.02*f)*(1.-cx*cx*.9)*(.5+.5*f*.4)+.008*sin(t*.6+f*2.+cx*2.);if(abs(cx)<.11+.02*f)continue;float s=.019+.006*f;vec2 o=vec2(cx+.006*sin(t*1.1+id*2.),A-cy-s*1.2);vec2 l=lan(p,o,s);float fl=.88+.12*sin(t*2.+id*3.);c+=#ff9a40*.42*gl(length(p-o)-s,20.)*fl;vec3 a=mod(id+f,3.)<.5?#e84a34:mod(id+f,3.)<1.5?#f0902e:#e8b84a;if(l.x>0.)c=mix(a,#fff4c0,l.x*l.x*fl);if(l.y>0.)c=#3a1420;}
 // the bell
 vec2 b0=vec2(.004*sin(t*38.)*ringing,A-.165);for(int i=0;i<3;i++){float k=ph*1.5-float(i)*.13;if(k>0.){float d=abs(length((p-b0)*vec2(.8,1.))-k*.9)-.006;c+=#ffe0a0*step(d,0.)*sat(.6-k*.5);}}
 c+=#ffc060*.3*gl(length(p-b0),9.);vec4 k=sp(p,b0,128.,1.);if(k.a>.5)c=k.rgb*(1.05+.35*ringing);
 return c;}`};

SC.juggler={place:'The big top',see:'Five burning balls arc clean over the Loom from hand to hand, leaving trails, while spotlights cross on the canvas and the crowd watches from the dark.',glsl:`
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
 // his gloves
 for(int j=0;j<2;j++){float sd=float(j)*2.-1.;float th=.022*pow(.5+.5*sin(t*.17*TAU*6.+float(j)*3.1),3.);vec2 q=p-vec2(sd*.435,-.185+th);q.x*=sd;float d=min(el(q,vec2(.05,.026)),min(sg(q,vec2(.03,.01),vec2(.052,.045))-.012,min(sg(q,vec2(-.03,.01),vec2(-.05,.045))-.012,sg(q,vec2(.0,-.02),vec2(.05,-.2))-.026)));ov(c,#2a0c24,d-.006);ov(c,q.y<-.045?(step(.5,fract((q.y+q.x)*16.))>.5?#e8563a:#fec57a):#fff0dc,d);}
 // crowd
 float x=p.x*13.;float id=floor(x);float hy=-A+.055+.03*h1(id)+.006*sin(t*2.+id*2.);float hd=min(length(vec2((fract(x)-.5)/13.,p.y-hy))-.027,p.y-hy+.02);ov(c,#ffb070,hd-PX*1.1);ov(c,#160a1e,hd);
 return c;}`};

SC.funhouse={place:'The hall that turns over',see:'A chequered hall rolls slowly over with the Loom still in the middle of it. Bulbs chase round every arch, and far down the hall something waves.',glsl:`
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

SC.masked_guest={place:'The masquerade',see:'Couples turn under chandeliers in a violet ballroom. Masks hang in the dark above them, and now and then one of them blinks.',glsl:`
vec3 at(vec2 p){
 vec3 c=mix(#5a2f6a,#170c24,sat(T*.95));
 // tall windows, moonlit
 float k=2.9;float id=floor(p.x*k+.5);vec2 w=vec2((fract(p.x*k+.5)-.5)/k,p.y-.04);float d=min(bx(w,vec2(.085,.22)),ci(w-vec2(0,.22),.085));ov(c,#c8904a,d-.012);vec3 g=mix(#3a3a7a,#b8b0e8,sat(.5+w.y*1.6));g=mix(g,#e8e0ff,.5*ss(.45,.7,fb(vec2(p.x*3.+t*.03,p.y*4.))));ov(c,g,d);ov(c,#5a3a5a,max(d,min(abs(w.x)-.004,abs(fract(w.y*9.)-.5)/9.-.004)));
 for(int j=0;j<2;j++){float s=float(j)*2.-1.;float x=(fract(p.x*k)-.5)/k*1.;float cu=abs(x)-.045-.012*sin(p.y*7.+id);if(p.y<.36)ov(c,mix(#7a2348,#3a1030,.5+.5*sin(x*170.)),cu);}
 float fy=-.20;if(p.y<fy){float z=.2/(fy-p.y+.03);float ck=mod(floor(p.x*z*2.2+30.)+floor(z*3.2),2.);c=mix(#2a1638,#8a5a80,ck)*sat(1.2-z*.13);c+=#ffcf8a*.35*gl(length(vec2(p.x*.7,p.y+A*.8)),4.);}
 // dancers
 for(int i=0;i<7;i++){float f=float(i);float a=t*.16+f*TAU/7.;float z=.5+.5*cos(a);float s=.20+.13*z;vec2 o=vec2(sin(a)*.80,-.17-.19*z+.006*abs(sin(t*1.6+f)));vec2 q=(p-o)/s;float tu=cos(t*.9+f*2.);float sw=.16*sin(t*1.1+f);
  float dr=max(abs(q.x-.12*tu-sw*sat(-q.y)*.4)-(.09+.42*sat(.25-q.y)*sat(.25-q.y)*1.35),max(q.y-.34,-q.y-.5));float hd=ci(q-vec2(.12*tu,.45),.082);float mn=min(bx(q-vec2(-.15*tu,.03),vec2(.085,.34))-.02,bx(q-vec2(-.15*tu,-.35),vec2(.06,.16)));float mh=ci(q-vec2(-.15*tu,.52),.08);float hat=min(bx(q-vec2(-.15*tu,.605),vec2(.11,.012)),bx(q-vec2(-.15*tu,.67),vec2(.065,.065)));float ar=min(sg(q,vec2(-.15*tu,.28),vec2(.12*tu+.02,.24))-.035,sg(q,vec2(0.,.27),vec2(.27*sign(tu),.40))-.026);
  vec3 dk=mod(f,3.)<.5?#c8486a:mod(f,3.)<1.5?#e0a85a:#7a6ad0;float sh=.5+.5*z;ov(c,mix(dk*.4,dk,sat(.6+q.y+.25*sin(q.x*32.)))*sh,dr);ov(c,#1a0c1e,min(min(mn,hat),ar));ov(c,#f0dcc8*sh,min(hd,mh));ov(c,#1a0c1e,min(bx(q-vec2(.12*tu,.46),vec2(.075,.018)),bx(q-vec2(-.15*tu,.53),vec2(.07,.018))));}
 // chandeliers
 for(int j=0;j<2;j++){float s=float(j)*2.-1.;vec2 o=vec2(s*.40+.006*sin(t*.5+s),A-.115);vec2 q=p-o;ov(c,#c8904a,max(abs(q.x)-.004,-q.y));for(int i=0;i<5;i++){float f=float(i)-2.;vec2 e=q-vec2(f*.043,.0+.006*f*f-.012);ov(c,#c8904a,sg(q,vec2(0,-.04),vec2(f*.043,-.022+.006*f*f))-.0045);float fl=el(e-vec2(.0,.022),vec2(.0065,.016+.003*sin(t*5.+f*2.+s)));c+=#ffb860*.2*gl(fl,19.);ov(c,#fff0c8,fl);ov(c,#f0dcb8,bx(e,vec2(.005,.01)));}float dr=max(abs(abs(fract(q.x*28.)-.5)/28.)-.0035,max(abs(q.y+.055+.0)-.016,abs(q.x)-.085));ov(c,#f0e8ff,dr);}
 // masks
 for(int i=0;i<8;i++){float f=float(i);float x=(f-3.5)*.26;vec2 o=vec2(x+.012*sin(t*.5+f*2.),A-.055-.06*h1(f+2.)-.02*sin(t*.6+f)-(abs(x)<.2?.10:0.));if(abs(abs(x)-.39)<.03)o.y-=.13;vec2 q=rot(.13*sin(t*.4+f*1.7))*(p-o);ov(c,#5a3a5a,max(abs(p.x-o.x)-PX*.5,o.y-p.y));float ax=abs(q.x);float m=max(el(q-vec2(0,.0),vec2(.062,.036)),-el(q-vec2(0,-.036),vec2(.018,.02)));m=min(m,sg(vec2(ax,q.y),vec2(.045,.02),vec2(.07,.045))-.008);vec3 kk=mod(f,4.)<.5?#e8c060:mod(f,4.)<1.5?#d8506a:mod(f,4.)<2.5?#f0e6dc:#6a5ad0;ov(c,#120818,m-.006);ov(c,mix(kk*.55,kk,sat(.6+q.y*13.-q.x*4.)),m);float e=el(vec2(ax-.027,q.y-.003),vec2(.015,.0095));ov(c,#120818,e);float bl=step(.45,sin(t*.33+f*2.7))*step(.12,fract(t*.21+f*.3));ov(c,#ffe08a,max(e,ci(vec2(ax-.027-.004*sin(t*.5+f),q.y-.003),.006))+(1.-bl));}
 vec4 kz=sp(p,vec2(0,A-.15+.006*sin(t*.8)),128.,1.);if(kz.a>.5)c=kz.rgb*1.15;
 return c;}`};

SC.star_eater={place:'The mouth in the sky',see:'A ring of teeth around nothing. Whole constellations stretch into threads and go in, and a disc of burning starlight turns where they vanish.',glsl:`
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

SC.corners={place:'The keep',see:'A wall of great stones with a lock-wheel turning in each corner. Light pours through a keyhole the size of a door while the key swings before it.',glsl:`
float gear(vec2 q,float r,float n,float a){float an=atan(q.y,q.x)+a;float rr=r+r*.10*ss(-.25,.25,cos(an*n));return length(q)-rr;}
vec3 at(vec2 p){
 float row=floor(p.y*7.5);float off=mod(row,2.)*.5;vec2 b=vec2(fract(p.x*3.6+off),fract(p.y*7.5));float id=h2(vec2(floor(p.x*3.6+off),row)+3.);
 vec2 kh=vec2(0,A-.15);vec2 d0=p-kh;
 float e=min(min(b.x,1.-b.x)/3.6,min(b.y,1.-b.y)/7.5);float li=.30+.7*gl(length(d0)-.12,1.7);
 vec3 c=mix(#3a2728,#7a5646,id*.6+.35*fb(p*13.));c=mix(c,#b08468,step(1.-b.y,.10)*.6+step(b.x,.03)*.3);c*=li;c=mix(c,#140a0c,ss(.010,.004,e));
 // torches in the gutters
 for(int i=0;i<2;i++){float s=float(i)*2.-1.;vec2 q=p-vec2(s*.437,.06);float n=fb(vec2(q.x*16.+s*3.,q.y*9.-t*1.7));float f=el(q-vec2(.012*sin(t*3.+s)*sat(q.y*9.),.05),vec2(.036,.10))+.05*(n-.35)*sat(.4+q.y*8.);c+=#ff8a3a*.62*gl(length(q-vec2(0,.04)),4.2)*(.88+.12*sin(t*5.+s)*sin(t*3.1));ov(c,#e8542a,f);ov(c,#ffb84a,f+.009);ov(c,#fff0b0,f+.02);ov(c,#1c1010,min(bx(q-vec2(0,-.035),vec2(.026,.016)),bx(q-vec2(0,-.10),vec2(.009,.06))));ov(c,#6a4a3a,bx(q-vec2(0,-.022),vec2(.026,.004)));}
 // corner locks
 for(int i=0;i<4;i++){vec2 s=vec2(mod(float(i),2.)*2.-1.,float(i)<1.5?1.:-1.);vec2 o=s*vec2(.80,A-.17);vec2 q=p-o;float st1=floor(t*.5)+ss(.0,.35,fract(t*.5));float a=st1*TAU/12.*s.x*s.y;float g=gear(q,.21,12.,a);float g2=gear(p-o+s*vec2(.255,.10),.085,6.,-a*2.+.3);
  ov(c,#0c0607,min(g,g2)-.012);ov(c,mix(#4a2e28,#c08058,sat(.5+dot(q,vec2(-2.,2.4)))),g2);ov(c,#1a0c0c,length(p-o+s*vec2(.255,.10))-.03);
  float sp1=abs(sin((atan(q.y,q.x)+a)*3.))*length(q);vec3 k=mix(#5a3a30,#d89a6a,sat(.5+dot(q,vec2(-1.6,2.))));if(length(q)<.165&&length(q)>.075&&sp1>.034)k=#140a0c;ov(c,k,g);ov(c,#ffd8a0,abs(length(q)-.175)-.0035);ov(c,mix(#8a5a44,#f0b880,sat(.5+dot(q,vec2(-6.,7.)))),length(q)-.055);ov(c,#140a0c,min(ci(q-vec2(0,.01),.016),bx(q-vec2(0,-.016),vec2(.006,.02))));}
 // keyhole and its light
 float kd=min(ci(d0-vec2(0,.045),.085),max(abs(d0.x)-.030-.16*sat(-d0.y+.02)*1.,abs(d0.y+.11)-.16));
 float an=atan(d0.x,-(d0.y-.16));float ry=ss(.52,.30,abs(an-.10*sin(t*.3)))*(.45+.55*ns(vec2(an*17.+t*.25,t*.1)))*step(p.y,kh.y+.05);c+=#ffcf8a*ry*.42*gl(-d0.y,1.15);
 ov(c,#1a0d0d,kd-.034);ov(c,mix(#7a4c38,#f0b47a,sat(.5+dot(d0,vec2(-4.,4.)))),kd-.027);ov(c,#2a1412,kd-.006);
 vec3 l=mix(#fff6d8,#ffb85a,sat(length(d0-vec2(0,.03))*4.));l=mix(l,#e87a3a,.35*fb(vec2(d0.x*9.,d0.y*7.-t*.5)));ov(c,l,kd);c+=#ffc070*.4*gl(kd,13.)*step(0.,kd);
 vec2 o=vec2(.25+.045*sin(t*.55),A-.17+.016*cos(t*1.1));vec4 k=sp(p,o,128.,1.);if(k.a>.5)c=k.rgb*mix(1.,1.35,gl(length(p-kh),5.));
 c+=#ffe0a0*mo(p,.09,vec2(.008,-.015),PX*.6,3.,.5)*ry;
 return c;}`};

SC.moon_herself={place:'The Moon, in person',see:'She has come down herself. Her face fills the sky over the Loom, drifting slowly as she watches, and light passes across it onto the market below.',glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(.012*sin(t*.23),A-.235+.010*sin(t*.35));vec2 q=p-m;float r=length(q);
 vec3 c=g3(#1c1c44,#3a3568,#8a6a86,sat(T/1.0));c+=#f0ecff*st(p,.06,.34)*ss(.35,.7,r);
 for(int i=0;i<4;i++){float f=float(i);c+=#e8d0d8*.055*step(r,.50+.09*f+.012*sin(t*.5+f));}
 c+=#ffe8d0*.45*gl(r-.40,6.);
 float a=atan(q.y,q.x);float ry=pow(.5+.5*sin(a*12.+t*.07+1.5*sin(a*3.-t*.05)),3.);c+=#ffe0c8*.13*ry*gl(r-.42,1.6);
 vec4 k=sp(p,m,256.,1.);if(k.a>.5){c=k.rgb*1.08+.02;
  // her eyes: lids close now and then, and a slow light crosses her face
  c=mix(c,c*1.25,ss(.13,.0,abs(q.x+q.y*.5-(fract(t*.045)*2.4-1.2))));}
 for(int i=0;i<2;i++){float f=float(i);float y=A-(i==0?.10:.36)+.02*sin(p.x*3.+f*2.);float n=fb(vec2(p.x*2.+t*(.02+.015*f)+f*5.,(p.y-y)*13.));float e=ss(.09,.02,abs(p.y-y))*ss(.32,.62,abs(p.x+(.04-.08*f)));c=mix(c,mix(#d8c8dc,#6a5f92,sat(.5-(p.y-y)*8.)),ss(.40,.52,n)*e*.92);}
 // market below
 for(int i=0;i<4;i++){float f=float(i);float b=-A*.12-.145*f-.0;float kk=2.3-.25*f;vec2 w=rf(vec2(p.x+f*.41,p.y-b),kk,f*23.+3.);float h=b+w.x*1.35;if(p.y<h){float dd=h-p.y;c=mix(mix(#6a5a86,#120f26,f/3.),mix(#3e3664,#0a0818,f/3.),sat(dd*6.));c=mix(c,#f0e0e0,step(dd,PX*1.6)*(.85-.18*f));if(w.y>.5&&dd>.03)c=mix(#ffc878,c,step(.9,h1(floor(t*.2+p.x*0.)+f))*.0);
   }}
 for(int i=0;i<9;i++){float f=float(i);float k2=fract(h1(f)+t*.02);vec2 o=vec2((h1(f+2.)-.5)*1.9+.03*sin(t*.4+f),-A+k2*1.25);vec2 l=lan(p,o,.018);float fa=sin(k2*3.14);c+=#ffa850*.4*gl(length(p-o)-.016,20.)*fa;if(l.x>0.)c=mix(c,mix(#e8703a,#fff0b8,l.x),fa);}
 c+=#fff0e0*.5*mo(p,.15,vec2(.006,-.012),PX*.7,8.,.4);
 return c;}`};

SC.eclipse={place:'Totality',see:'A black sun with its corona streaming. Every so often the edge lets a bead of light through, and long shadows ripple over the hills.',glsl:`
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

SC.blood_moon={place:'Red tide',see:'An enormous red moon sits on the water. Its light runs toward you in broken bars, crows cross its face, and dead trees lean in from both sides.',glsl:`
float tree(vec2 q,float s){float b=sg(q,vec2(0,-.6),vec2(.03,.05))-.028+.02*q.y;b=min(b,sg(q,vec2(.03,.05),vec2(-.04,.32))-.014+.018*q.y);b=min(b,sg(q,vec2(.03,.05),vec2(.15,.24))-.012);b=min(b,sg(q,vec2(.15,.24),vec2(.17,.40))-.006);b=min(b,sg(q,vec2(.15,.24),vec2(.29,.29))-.0055);b=min(b,sg(q,vec2(-.0,.18),vec2(.09,.40))-.006);b=min(b,sg(q,vec2(-.04,.32),vec2(-.0,.5))-.0045);b=min(b,sg(q,vec2(.03,-.05),vec2(.20,.06))-.008);b=min(b,sg(q,vec2(.20,.06),vec2(.26,.16))-.005);b=min(b,sg(q,vec2(.29,.29),vec2(.33,.38))-.0035);b=min(b,sg(q,vec2(.22,.265),vec2(.27,.2))-.0035);return b;}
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
 float tr=min(tree(p-vec2(-.60,-.12),1.),tree(vec2(-p.x,p.y)-vec2(-.63,-.2),1.));ov(c,#0c0308,tr);ov(c,#a82a34,max(tr,-tr-.006)+step(0.,-(abs(p.x)-.5))*0.);
 c+=#ff9a80*mo(p,.12,vec2(.01,.06),PX*.7,2.,.45);
 return c;}`};

SC.reck_principal={place:'The first round: Principal',see:'The Moon in her diving helmet, and every coin you ever borrowed turning around her in three calm rings above the rooftops.',glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(0,A-.19);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);
 vec3 c=g3(#16163c,#2c2a62,#7a5a86,sat(T/1.0));c+=#e8ecff*st(p,.06,.34);
 float ry=pow(.5+.5*sin(a*9.+t*.12),4.);c+=#ffd890*.24*ry*gl(r,1.7);c+=#ffd070*.42*gl(r-.24,5.);
 for(int side=0;side<2;side++){
  if(side==1){vec4 k=sp(p,m+vec2(0,.006*sin(t*.6)),128.,1.);if(k.a>.5)c=k.rgb*1.1;}
  for(int i=0;i<3;i++){float f=float(i);float rx=.375+.155*f,ryy=.085+.055*f;float ti=.10*(f-1.)+.03*sin(t*.2+f);vec2 e=rot(ti)*q;bool fr=e.y<0.;float ed=(length(vec2(e.x/rx,e.y/ryy))-1.)*ryy;if((side==1)==fr){float ea=atan(e.y/ryy,e.x/rx);c=mix(c,#e8b860,step(abs(ed),PX*.55)*.55);}
   for(int j=0;j<10;j++){float g=float(j);float n=7.+f*1.5;if(g>n)break;float th=g*TAU/floor(n+1.)+t*(.24-.05*f)*(mod(f,2.)*2.-1.);float zz=-sin(th);if((zz>0.)!=(side==1))continue;vec2 o=vec2(cos(th)*rx,sin(th)*ryy);float s=.021+.008*zz;vec2 z=(e-o)/s;float w=.35+.65*abs(cos(t*1.3+g*1.7+f));float l=length(vec2(z.x/w,z.y));vec3 k=mix(#ffe89a,#c07a2a,sat(.5+z.x*.4-z.y*.5));if(l>.74)k=mix(#fff0b0,#8a4a1a,sat(.5+z.x*.5-z.y*.5));if(abs(z.x)/w<.26&&abs(z.y)<.26)k=#5a2a1a;ov(c,#3a1a2a,(l-1.22)*s);ov(c,k*(.72+.28*(zz*.5+.5)),(l-1.)*s);}}}
 for(int i=0;i<4;i++){float f=float(i);float b=-A*.10-.145*f;vec2 w=rf(vec2(p.x+f*.37,p.y-b),2.3-.25*f,f*19.+6.);float h=b+w.x*1.35;if(p.y<h){float dd=h-p.y;c=mix(mix(#54487e,#100e24,f/3.),mix(#332c5c,#080716,f/3.),sat(dd*6.));c=mix(c,#ffd890,step(dd,PX*1.6)*(.75-.17*f));if(w.y>.5&&dd>.03)c=#ffc870;}}
 c+=#ffe8b0*mo(p,.14,vec2(.0,-.02),PX*.7,3.,.4)*.7;
 return c;}`};

SC.reck_interest={place:'The second round: The Vig',see:'The debt feeds itself. Coin stacks climb out of the dark one coin at a time, ledger pages blow through, and rings spread from the crescent.',glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(.0,A-.185);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);
 vec3 c=g3(#1c0e34,#4a1f58,#c06a6a,sat(T/1.0));c+=#ffe6d0*st(p,.065,.3)*ss(.5,.1,T);
 float sw=sin(2.*a-6.5*log(r+.1)+t*.55);c=mix(c,#8a3a78,.38*ss(.2,.9,sw)*gl(r,1.1));c+=#ffb070*.34*gl(r-.2,5.);
 for(int i=0;i<5;i++){float k=fract(t*.075+float(i)/5.);float R=.19+k*k*.95+.12*k;float d=abs(r-R)-.0035-.004*k;c=mix(c,#ffd090,step(d,0.)*sin(k*3.14)*.75);float n=floor(6.+k*k*30.);float s=abs(fract(a/TAU*n+t*.03)-.5)/n*TAU*R;float b=length(vec2(s,r-R))-.011;c=mix(c,#ffe8a8,step(b,0.)*sin(k*3.14));}
 vec4 k=sp(p,m+vec2(0,.006*sin(t*.7)),128.,1.);if(k.a>.5)c=k.rgb*1.12;
 // stacks that grow
 for(int l=0;l<3;l++){float f=float(l);float kx=6.2-1.25*f;float x=p.x*kx+f*.37;float id=floor(x);float cx=(id+.5-f*.37)/kx;float w=.43/kx;float ch=.029+.007*f;float g=h1(id+f*31.);float grow=fract(t*.035*(.6+g)+h1(id*3.+f));float H=(.10+.62*pow(grow,1.4))*(.55+.6*g)*(1.-.17*f)*mix(.8,1.25,ss(.2,.7,abs(cx)));float n=floor(H/ch);float fall=ss(.93,1.,grow);float base=-A-.02-.0;float y=p.y-base-.12*(2.-f)*.55+fall*1.1;
  float wob=.10*w*sin(floor(y/ch)*2.3+id)*1.;float dx=(p.x-cx-wob)/w;float cur=.34*ch*sqrt(max(0.,1.-dx*dx));float yy=y+cur;float row=floor(yy/ch);float fy=fract(yy/ch);
  vec3 hi=mix(#ffc070,#ffe09a,f/2.)*mix(.55,1.,f/2.);vec3 lo=mix(#6a2a5a,#a84a2a,f/2.)*mix(.7,1.,f/2.);
  if(abs(dx)<1.&&row<n&&row>=-1.){c=mix(hi,lo,sat(.35+dx*.65));c=mix(c,lo*.45,step(fy,.22));c=mix(c,hi*1.1,step(.80,fy)*step(dx,.5));if(fract(dx*5.)<.3&&fy>.35&&fy<.75)c*=.82;}
  float ty=y-n*ch;float el1=length(vec2(dx,(ty)/(.42*ch)));if(el1<1.&&n>0.){c=mix(hi*1.12,lo*1.3,sat(el1*el1*.6+dx*.2));if(el1<.35)c=lo*.6;}
  float dr=1.-fract(H/ch);vec2 dz=vec2(dx,(ty-dr*.14)/(.36*ch));float d2=length(dz+vec2(0,.9));if(fall<.01&&dr>.12){if(d2<1.)c=lo*.7;if(length(dz)<1.)c=mix(hi*1.15,lo,sat(length(dz)*.7+dx*.3));if(length(dz)<.3)c=lo*.6;}}
 for(int i=0;i<11;i++){float f=float(i);float k2=fract(h1(f)-t*(.035+.03*h1(f+3.)));vec2 o=vec2(fract(h1(f+7.)+(1.-k2)*.5)*2.4-1.2,A+.1-k2*(2.*A+.2)+.05*sin(t*.9+f));vec2 z=rot(.7*sin(t*.8+f*2.)+f)*(p-o);z.x/=.35+.65*abs(cos(t*1.1+f));float s=.034+.012*h1(f+9.);float d=bx(z,vec2(s*.75,s));ov(c,#3a1a3a,d-.005);ov(c,mix(#fff0d0,#d8a88a,sat(.5-z.y*12.)),d);if(d<-.006){float ln=step(.55,fract(z.y*95.))*step(abs(z.x),s*.55);c=mix(c,#a0486a,ln*.75);ov(c,#d8303a,bx(z-vec2(s*.3,-s*.62),vec2(.006,.005)));}}
 return c;}`};

SC.reck_penalty={place:'The last round: The Penalty',see:'The sky is sealed and the seal is breaking. Cracks burn out from it, pieces of the Moon hang in the air, and hot wax runs down over everything.',glsl:`
vec3 at(vec2 p){
 vec2 m=vec2(0,A-.19);vec2 q=p-m;float r=length(q),a=atan(q.y,q.x);float pu=.5+.5*sin(t*1.25);
 vec3 c=g3(#2a0612,#7a1420,#e85a34,sat(T/1.05));float cl=fb(vec2(p.x*1.7+t*.04,p.y*5.-t*.02)+.7*fb(p*3.+t*.03));c=mix(c,#1c040e,ss(.42,.66,cl)*.8);c=mix(c,#ff9a5a,ss(.70,.8,cl)*.3);
 c+=#ff5a34*(.36+.12*pu)*gl(r-.2,3.4);
 // the broken moon behind: slabs drifting off
 for(int i=0;i<11;i++){float f=float(i);float an=f*TAU/11.+.25*h1(f)+.02*sin(t*.3+f);float R=.36+.17*h1(f+4.)+.018*sin(t*.5+f*2.);vec2 o=m+R*vec2(cos(an)*1.25,sin(an)*.8);vec2 z=rot(.3*sin(t*.22+f)+f)*(p-o);float s=.040+.05*h1(f+8.);float d=max(abs(z.x)+abs(z.y)*.55-s,max(abs(z.y+.3*z.x)-s*.85,z.x*.8-z.y*.6-s*.72));ov(c,#1c0610,d-.006);if(d<0.){float l=sat(.55+dot(z,vec2(-6.,8.)));c=mix(#7a3a3a,#ffe0b0,l);c=mix(c,#c88a6a,step(.55,ns(z*40.+f*7.))*.55);ov(c,#ff7a3a,max(d,-(z.y+s*.42)*-1.+-.0)+.002+step(-s*.35,z.y));}}
 // cracks
 for(int i=0;i<9;i++){float f=float(i);float ba=f*TAU/9.+.35*h1(f+2.);float wd=.16*sin(r*13.+f*2.)+.10*sin(r*31.+f*5.)+.05*sin(r*67.+f);float da=a-ba-wd;da-=floor(da/TAU+.5)*TAU;float dd=abs(da)*r;float L=.55+.75*h1(f+6.);float w=.011*sat((L-r)/L*1.6);float run=.55+.45*sin(r*7.-t*1.7+f);if(r<L){c+=#ff5a2a*.5*gl(dd,34.)*sat((L-r)*3.)*run;ov(c,mix(#ff7a3a,#fff2c0,run),dd-w);
   float db=a-ba-wd-.55*(r-.38);db-=floor(db/TAU+.5)*TAU;if(r>.38)ov(c,mix(#ff6a34,#ffd890,run),abs(db)*r-w*.55);}}
 vec4 k=sp(p,m+vec2(0,.004*sin(t*2.)),128.,1.);if(k.a>.5)c=k.rgb*(1.05+.16*pu);
 // wax
 for(int i=0;i<2;i++){float fl=float(i);float xx=p.x*(6.-1.7*fl)+fl*.5;float id=floor(xx);float fx=fract(xx)-.5;float ax=abs((id+.5-fl*.5)/(6.-1.7*fl));float L=(.05+.20*h1(id+fl*9.)+.05*sin(t*.3+id*2.))*mix(.05,1.25,ss(.2,.5,ax))+.02;float w=.30;float body=T-.028-.012*sin(p.x*9.+fl);float dr=min(max(abs(fx)-w+.08*sat(T/L),T-L),length(vec2(fx,(T-L)*(6.-1.7*fl)))-w-.03);float d=min(body*6.,dr);vec3 hi=mix(#a81c2a,#f0443c,fl);ov(c,#2a0410,d-.07);if(d<0.){c=mix(hi,hi*.45,sat(.45+fx*1.2));if(fx<-.08&&fx>-.18&&T<L)c=mix(c,#ffc0a8,.85);}}
 for(int i=0;i<4;i++){float f=float(i);float b=-A*.22-.12*f;vec2 w=rf(vec2(p.x+f*.33,p.y-b),2.3-.25*f,f*29.+2.);float lean=.02*sin(p.x*3.+f);float h=b+w.x*1.3+lean;if(p.y<h){float dd=h-p.y;c=mix(mix(#6a1a20,#12040a,f/3.),mix(#3a0c16,#080206,f/3.),sat(dd*6.));c=mix(c,#ff9a5a,step(dd,PX*1.6)*(.9-.2*f));if(w.y>.5&&dd>.03)c=mix(#ff7a3a,#5a1418,step(.5,h1(floor(p.x*17.)+f)));}}
 c+=#ffb070*mo(p,.10,vec2(.03,.11),PX*.8,4.,.55);c+=#ffd8a0*mo(p,.19,vec2(.05,.17),PX*1.2,9.,.4);
 return c;}`};
