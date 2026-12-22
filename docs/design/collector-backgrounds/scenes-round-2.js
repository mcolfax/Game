// Round two of the scenes that changed in round three, for comparison on the board.
const SC1={};
SC1.fog={place:"The drowned village",see:"Rooftops and pines drift in and out of rolling banks. High above them the fog winds slowly into itself, like water going down a drain.",glsl:`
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
 return c;}`};

SC1.thief={place:"Rooftop, lights going out",see:"The moon wears his mask. A figure runs the ridge above the Loom, a searchlight a step behind, and windows go dark where he has been.",glsl:`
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

SC1.ash={place:"Where the hill was",see:"A buried mountain still burning inside. Its veins pulse, a plume lifts off the peak behind the Loom, and ash falls without stopping.",glsl:`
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

SC1.ferryman={place:"The black river",see:"A still river under a low moon. Paper lanterns drift by with their reflections, and the lamp on his landing burns bright above the Loom.",glsl:`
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
 // his lamp stands on the bank, clear above the Loom
 vec2 L=vec2(.27,A-.255);float fl=.9+.1*sin(t*2.7)*sin(t*1.3);vec4 k=sp(p,L,128.,1.);vec2 gp=p-L-vec2(0,.15);c+=#ff9a48*.62*fl*gl(length(gp),5.);float hl=length(gp);c+=#ffc070*.07*step(hl,.17)+#ffc070*.06*step(hl,.115);if(k.a>.5)c=k.rgb*(1.05+.35*fl*gl(length(gp),9.))+#140810;ov(c,#2a1420,max(abs(p.x-L.x)-.009,p.y-L.y+.24));
 return c;}`};

SC1.sleeper={place:"Asleep above the weather",see:"A masked moon breathes in a slow sea of cloud. Paper stars hang on threads from the top of the sky and turn as she sighs.",glsl:`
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

SC1.toll_keeper={place:"The toll bridge",see:"A striped barrier lifts and drops across the pass. The price on the sign climbs from $2 to $4, and coins roll down the trough under the Loom.",glsl:`
float gy(float n,vec2 c){if(c.x<0.||c.x>2.||c.y<0.||c.y>4.)return 0.;return mod(floor(n/exp2(c.y*3.+c.x)),2.);}
vec3 brick(vec2 q,float l){float row=floor(q.y*26.);vec2 b=vec2(fract(q.x*15.+.5*mod(row,2.)),fract(q.y*26.));float id=h2(vec2(floor(q.x*15.+.5*mod(row,2.)),row));vec3 k=mix(#4a4466,#8a7c92,id*.55+.3*fb(q*22.));k=mix(k*1.25,k,step(b.y,.84));k=mix(k,#1a1630,step(min(b.x,b.y*.6),.07));return k*l;}
vec3 at(vec2 p){
 vec3 c=g3(#0e1236,#33306a,#c87a6a,sat(T/.62));c+=#f0ecff*st(p,.055,.32)*ss(.4,.1,T);
 float cl=fb(vec2(p.x*1.5+t*.015,T*9.));c=mix(c,#5a4a80,ss(.52,.68,cl)*.6*ss(.55,.2,T));
 for(int i=0;i<4;i++){float f=float(i);float y=A-.40-.10*f+(.42-.07*f)*(rg(p.x+f*1.7,1.7+.5*f,f*5.+1.)-.35);if(p.y<y){float d=y-p.y;c=mix(mix(#8a6a94,#241f48,f/3.),mix(#c88a88,#3a2f5c,f/3.),sat(d*3.));c=mix(c,#e8d8f0,step(d,.02+.03*ns(vec2(p.x*22.,f)))*(1.-f*.33)*.7);}}
 // the road in, wet stones
 float rd=A-.70;if(p.y<rd){float z=.2/(rd-p.y+.03);float w=p.x*z;vec2 u=vec2(w*3.+.5*mod(floor(z*4.),2.),z*4.);vec2 b=fract(u);float id=h2(floor(u));c=mix(#2a2448,#6a5a78,id*.6+.2);c=mix(c,#141030,step(min(b.x,b.y),.10));c+=#ffb060*.42*gl(abs(abs(p.x)-.42),6.)*(.5+.5*id);}
 // gate piers with lamps on top
 for(int j=0;j<2;j++){float s=float(j)*2.-1.;vec2 q=vec2(p.x*s-.435,p.y);float top=A-.215;float d=bx(q-vec2(0,top-.6),vec2(.062,.6));vec2 lo=vec2(0,A-.135);float fl=.93+.07*sin(t*2.3+s);float lm=gl(length(q-lo)-.03,3.2)*fl;c+=#ffa850*.55*lm;
  ov(c,#0e0a22,d-.005);ov(c,mix(brick(q,.42+1.1*gl(top-p.y,3.)),#ffb060,.12*gl(top-p.y,4.)),d);if(d<0.)c*=.8+.35*sat(.5-q.x*s*8.);
  ov(c,#0e0a22,bx(q-vec2(0,top),vec2(.078,.018))-.004);ov(c,mix(#7a6a88,#d8b0a0,step(top,p.y)),bx(q-vec2(0,top),vec2(.078,.018)));
  float bb=bx(q-lo,vec2(.030,.040));ov(c,#120c1e,bb-.006);ov(c,mix(#ffa040,#fff4c0,gl(length((q-lo)*vec2(1.,.7)),48.)*1.2),bb);ov(c,#120c1e,min(abs(q.x)-.0025,abs(abs(q.x)-.030)-.003)+step(0.,bb)*1.);ov(c,#2a1c30,max(abs(q.x)-(A-.055-p.y)*1.3,abs(q.y-(A-.075))-.02));ov(c,#120c1e,bx(q-lo+vec2(0,.047),vec2(.036,.008)));
  // coin slot and a small plate on each pier
  ov(c,#120c1e,bx(q-vec2(0,A-.52),vec2(.036,.050)));ov(c,#d89a48,abs(bx(q-vec2(0,A-.52),vec2(.030,.044)))-.003);ov(c,#ffd070,bx(q-vec2(0,A-.505),vec2(.004,.018)));float drop=fract(t*.23+float(j)*.5);if(drop<.4)ov(c,#ffd878,el(q-vec2(0,A-.40-.32*drop*drop),vec2(.006+.010*abs(cos(t*7.)),.016)));}
 // sign on chains: TOLL and a price that climbs
 float sw=.010*sin(t*.9);vec2 o=vec2(-.13+sw,A-.135);vec2 q=p-o;q=rot(sw*1.4)*q;ov(c,#1a1230,min(abs(q.x-.13),abs(q.x+.13))-.003+step(q.y,.03));float d=bx(q,vec2(.178,.048));ov(c,#0e0a18,d-.008);ov(c,#e8a848,d-.003);ov(c,mix(#3a1c24,#5a2c2c,step(.5,fract(q.y*40.+.12*sin(q.x*30.)))),d);
 vec2 g=floor(vec2(q.x+.158,.0333-q.y)/.0133);float on=0.;for(int i=0;i<4;i++){float f=float(i);on+=gy(f<.5?9367.:f<1.5?31599.:29257.,g-vec2(f*4.,0));}
 float pr=mod(floor(t/3.),3.);float n=pr<.5?29671.:pr<1.5?31207.:18925.;on+=gy(31183.,g-vec2(17.,0));float ds=step(abs(g.x-18.),.1)*step(abs(g.y-2.),3.1);float nw=gy(n,g-vec2(21.,0));if(d<0.){c=mix(c,#ffe8b8,sat(on));c=mix(c,#ffd060,max(sat(nw),ds));}
 // the barrier
 float cyc=fract(t/9.);float up=ss(.0,.16,cyc)*ss(.62,.5,cyc);float an=.30*up+.006*sin(t*20.)*gl(abs(cyc-.63),40.);vec2 b0=vec2(.435,A-.222);vec2 e=p-b0;e=rot(-an)*e;float bd=max(abs(e.y)-.0145,max(e.x-.10,-e.x-.86));ov(c,#0e0a18,bd-.005);if(bd<0.){c=step(.5,fract((e.x+e.y*.9)*9.))>.5?#f8e8d0:#d8343c;c*=.72+.45*step(-.002,e.y);}
 ov(c,#0e0a18,ci(e,.026));ov(c,#e8a848,ci(e,.020));ov(c,#7a3a1c,ci(e,.007));
 for(int i=0;i<3;i++){vec2 z=e-vec2(-.24-.25*float(i),-.012);z=rot(an)*z;vec2 l=lan(z,vec2(0,-.022),.017);c+=#ff5a3a*.35*gl(length(z+vec2(0,.022))-.012,26.);if(l.x>0.)c=mix(#d8302c,#ffd0a0,l.x);if(l.y>0.)c=#1a0c18;}
 // the trough
 float ty=A-.925;float tr=abs(p.y-ty)-.030;ov(c,#0e0a18,tr-.007);ov(c,mix(#6a3a2c,#2a1620,ss(-.02,.02,p.y-ty)),tr);ov(c,#c88848,abs(p.y-ty+.031)-.004);
 float x=p.x-t*.13;float ck=floor(x/.075);if(h1(ck)>.28){vec2 z=vec2(x-(ck+.5)*.075,p.y-ty+.002);z=rot(t*.13/.024+ck)*z;float r=length(z);ov(c,#3a1a14,r-.027);ov(c,mix(#ffe08a,#c87a30,sat(.5+z.x*14.)),r-.0235);ov(c,#a85a24,abs(r-.017)-.002);ov(c,#3a1a14,bx(z,vec2(.0055)));}
 c+=#e8d8ff*.5*mo(p,.13,vec2(-.02,-.03),PX*.7,5.,.4);
 return c;}`};
