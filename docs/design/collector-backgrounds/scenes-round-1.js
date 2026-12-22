// Round one of the scenes that changed in round two, for comparison on the board.
const SC1={};
SC1.tax_man={place:"The counting house",see:"His hat and two coin-bright eyes loom over the Loom. Columns of figures climb the ledger wall, and a lamp swings across them.",glsl:`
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

SC1.fog={place:"The drowned village",see:"Rooftops and pines drift in and out of rolling banks. The fog keeps winding into a face, with two small eyes that follow you.",glsl:`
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

SC1.ox={place:"The last furrow",see:"A colossal ox stands against the setting sun, breathing steam, while dust drifts off the field and the light moves along his horns.",glsl:`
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

SC1.spider={place:"The dew web",see:"The Loom sits at the heart of a web strung with dew. The four lines that still score hum with light, and she lets herself down on a thread.",glsl:`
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

SC1.carousel={place:"Beneath the canopy",see:"A striped canopy turns overhead with its bulbs chasing round the rim. Painted horses rise and fall on brass poles as they pass behind the Loom.",glsl:`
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

SC1.ferryman={place:"The black river",see:"A still river under a low moon. Paper lanterns drift by with their reflections, his boat slides across, and his lamp hangs at your side.",glsl:`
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

SC1.wanderer={place:"The long road",see:"He walks along the top of the Loom with his staff, and never arrives. The sun fills the sky behind him and the wind strips sand off every dune.",glsl:`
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

SC1.toll_keeper={place:"A thousand gates",see:"You keep walking and the gates keep coming, one vermilion torii after another out of the mist, each with its lanterns lit and its hand out.",glsl:`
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

SC1.hawker={place:"Market street, closing bell",see:"Strings of lanterns sway over a street of steaming stalls. His brass bell rings above the Loom, and each ring rolls out through the crowd.",glsl:`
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

SC1.juggler={place:"The big top",see:"Five burning balls arc clean over the Loom from hand to hand, leaving trails, while spotlights cross on the canvas and the crowd watches from the dark.",glsl:`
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

SC1.masked_guest={place:"The masquerade",see:"Couples turn under chandeliers in a violet ballroom. Masks hang in the dark above them, and now and then one of them blinks.",glsl:`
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

SC1.corners={place:"The keep",see:"A wall of great stones with a lock-wheel turning in each corner. Light pours through a keyhole the size of a door while the key swings before it.",glsl:`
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

SC1.moon_herself={place:"The Moon, in person",see:"She has come down herself. Her face fills the sky over the Loom, tilts to look at your tiles, and the whole market below is lit by it.",glsl:`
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

SC1.blood_moon={place:"Red tide",see:"An enormous red moon sits on the water. Its light runs toward you in broken bars, crows cross its face, and dead trees lean in from both sides.",glsl:`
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

SC1.reck_principal={place:"The first round: Principal",see:"The Moon in her diving helmet, and every coin you ever borrowed turning around her in three calm rings above the rooftops.",glsl:`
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

SC1.reck_interest={place:"The second round: The Vig",see:"The debt feeds itself. Coin stacks climb out of the dark one coin at a time, ledger pages blow through, and rings spread from the crescent.",glsl:`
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

SC1.reck_penalty={place:"The last round: The Penalty",see:"The sky is sealed and the seal is breaking. Cracks burn out from it, pieces of the Moon hang in the air, and hot wax runs down over everything.",glsl:`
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
