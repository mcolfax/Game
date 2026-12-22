// The Star Eater before its last change, for comparison on the board.
const SC1={};
SC1.star_eater={place:"The mouth in the sky",see:"A ring of teeth around nothing. Whole constellations stretch into threads and go in, and a disc of burning starlight turns where they vanish.",glsl:`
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
