// 맵 만화풍 재질: 구운 빛(라이트맵)을 2단 셀 음영으로 나누고 외곽선을 붙임. 전장 캐릭터 셰이더와 같은 감마 공간 출력.
(function(){
const NOISE=`uniform highp sampler3D nz3;
float nn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(nz3,(i+f+.5)/64.,0.).r;}
float nf(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*nn(p);p*=2.07;a*=.5;}return s;}`;
const NZ3=()=>{const n=64,d=new Uint8Array(n*n*n);let a=20261229;for(let i=0;i<d.length;i++){a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;d[i]=(q^q>>>14)&255;}const x=new THREE.DataTexture3D(d,n,n,n);x.format=THREE.RedFormat;x.type=THREE.UnsignedByteType;x.minFilter=x.magFilter=THREE.LinearFilter;x.wrapS=x.wrapT=x.wrapR=THREE.RepeatWrapping;x.unpackAlignment=1;x.needsUpdate=true;return x;};
const U={toon:{value:1},lmOn:{value:1},noise:{value:1},fogC:{value:new THREE.Color(.42,.385,.35)},fogD:{value:.0135},dbg:{value:0},mz:{value:new THREE.Vector4(0,-99,0,0)},shS:{value:null},shD:{value:null},shSM:{value:new THREE.Matrix4()},shDM:{value:new THREE.Matrix4()},shN:{value:new THREE.Vector2(1,1)},shV:{value:new THREE.Vector3(0,1,0)},shK:{value:new THREE.Vector2(0,0)},fires:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,-99,0,0))},alm:{value:0},nest:{value:[0,1,2,3,4].map(()=>new THREE.Vector4(0,-99,0,0))},nrm:{value:1},nzT:{value:null},nz3:{value:NZ3()},tdS:{value:new THREE.Vector3(1,1,1)},tdA:{value:new THREE.Vector3(1,1,1)},tdI:{value:new THREE.Vector3(1,1,1)},tdC:{value:new THREE.Vector3(.3,.3,.3)},flP:{value:new THREE.Vector4(0,-99,0,0)},flD:{value:new THREE.Vector3(0,0,1)},wx:{value:new THREE.Vector4(0,0,0,1)},tpT:{value:null},time:{value:0},wind:{value:1},sun:{value:new THREE.Vector3(-.45,.62,.64).normalize()},lmK:{value:2}};
const VS=`attribute vec2 uv2;uniform mat3 uvT;varying vec2 vU,vU2;varying vec3 vN,vW;
void main(){vU=(uvT*vec3(uv,1.)).xy;vU2=uv2;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
const SHF=`float shU(vec4 v){return dot(v,vec4(1./16777216.,1./65536.,1./256.,1.)*(255./256.));}
float shTap(sampler2D t,mat4 M,vec3 w,float n){vec3 p=(M*vec4(w,1.)).xyz*.5+.5;if(min(min(p.x,p.y),min(1.-p.x,1.-p.y))<.002||p.z>1.)return 1.;vec2 q=p.xy*n-.5,f=fract(q),b=(floor(q)+.5)/n;float s=0.;
${matchMedia('(pointer:coarse)').matches?'for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 o=vec2(float(x),float(y)),k=mix(1.-f,f,o);s+=k.x*k.y*step(p.z,shU(textureLod(t,b+o/n,0.)));}return s;':'for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),k=mix(mix(1.-f,vec2(1.),step(-.5,o)),f,step(.5,o));s+=k.x*k.y*step(p.z,shU(textureLod(t,b+o/n,0.)));}return s*.25;'}}
`;
const TDG=`uniform vec3 tdS,tdA,tdI,tdC,flD;uniform vec4 flP,wx;uniform sampler2D tpT,nzT;
float topY(vec2 p){vec2 q=vec2(p.x+36.,12.-p.y)/72.;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.004)return -9.;return 24.-shU(textureLod(tpT,q,0.))*26.;}
float flash(vec3 w){vec3 L=w-flP.xyz;float r=length(L);if(flP.w<.01||r>15.)return 0.;return flP.w*(smoothstep(.78,.965,dot(L/r,flD))*(1.-smoothstep(5.,14.,r))/(1.+r*r*.035)+.30*(1.-smoothstep(.6,2.8,r)));}
bool inSt_(vec3 w){return abs(w.x)<21.46&&w.z>-56.95&&w.z<-3.9&&w.y<13.95;}
`;
const FS=`uniform sampler2D map,lm,tA,tN,tR;uniform vec3 col,fogC,sun;uniform float alm;uniform vec4 fires[4],nest[5];uniform sampler2D shS,shD;uniform mat4 shSM,shDM;uniform vec2 shN,shK;uniform vec3 shV;uniform float dbg;uniform vec4 mz;uniform float hasMap,hasLM,toon,lmOn,noise,fogD,lmK,ground,far,ins,rust,wal,ts,hasT,nrm,glo,time;varying vec2 vU,vU2;varying vec3 vN,vW;
${NOISE}
${SHF}
${TDG}
void main(){vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.);vec3 al=col;vec3 Np=N;float d=length(vW-cameraPosition);
 // 면 방향에 맞춰 사진 질감을 1m 단위로 깐다(돌아간 벽은 45도 단위로 따라감)
 vec3 an=abs(N);vec2 q;vec3 T,B;
 if(an.y>.7){q=vW.xz*vec2(1.,-1.);T=vec3(1.,0.,0.);B=vec3(0.,0.,-1.);}
 else{float a=floor(atan(N.x,N.z)/.785398+.5)*.785398;T=vec3(cos(a),0.,-sin(a));B=vec3(0.,1.,0.);q=vec2(dot(vW,T),vW.y);}
 q*=ts;vec3 px=dFdx(vW),py=dFdy(vW);vec2 gx=vec2(dot(px,T),dot(px,B))*ts,gy=vec2(dot(py,T),dot(py,B))*ts;
 float lum=.5,run=0.,big=nf(vW*vec3(.22,.35,.22)+3.);
 if(hasT>.5){vec3 t=texture2DGradEXT(tA,q,gx,gy).rgb;
  if(ground>.5){vec3 t2=texture2DGradEXT(tA,q.yx*.37+.31,gx.yx*.37,gy.yx*.37).rgb;t=mix(t,t2,.42);}
  lum=dot(t,vec3(.3,.59,.11));al*=t*2.;
  if(nrm>.5){vec2 n=texture2DGradEXT(tN,q,gx,gy).xy*2.-1.;Np=normalize(N+(T*n.x+B*n.y)*1.25);}}
 if(noise>.5){al*=mix(1.06,.80,smoothstep(.40,.64,big));
  float low=1.-smoothstep(0.,1.1,vW.y),st=nf(vec3(vW.x*2.6,vW.y*.32,vW.z*2.6));run=smoothstep(.46,.68,st)*step(an.y,.7);
  if(ground>.5){float k=nf(vW*.42+11.);al=mix(al,al*vec3(.58,.55,.52),smoothstep(.50,.62,k)*.75);al=mix(al,vec3(.25,.24,.17)*(.55+lum),smoothstep(.57,.70,nf(vW*.7+31.))*.6);}
  else if(rust>.5){vec4 r=texture2DGradEXT(tR,q*.8,gx*.8,gy*.8);float m=smoothstep(.62,.95,r.a*.62+nf(vW*1.7+9.)*.62+run*.16+low*.10-(1.-rust)*.22);al=mix(al,al*vec3(.62,.50,.42),smoothstep(.40,.62,r.a*.62+nf(vW*1.7+9.)*.62)*.6);al=mix(al,r.rgb*vec3(.92,.86,.82),m*.94);al*=1.-.42*run*(1.-m);}
  else al*=mix(vec3(1.),vec3(.50,.46,.42),run*.62);
  al=mix(al,al*vec3(.46,.42,.36),low*smoothstep(.25,.62,nf(vW*1.1+7.))*(1.-ground)*.9);
  al=mix(al,vec3(.34,.32,.28)*(.55+lum),clamp(N.y,0.,1.)*(1.-ground)*smoothstep(.36,.60,nf(vW*.9+2.))*.55);}
 bool ii=inSt_(vW);float ex=0.,sn=0.,wt=0.,pd=0.;
 if(wx.x+wx.y>.01&&far<1.5&&!ii){vec4 nT=textureLod(nzT,vW.xz*.0625+vW.y*vec2(.043,.051),0.);float nz=nT.r;vec2 w2=vW.xz+N.xz*.28+(nz-.5)*.34;ex=smoothstep(-.40,-.10,vW.y-topY(w2));
  wt=wx.x*ex;float up=smoothstep(.80,.95,N.y);pd=wt*up*smoothstep(.45,.53,nT.g);al*=mix(1.,.68,wt*mix(.75,1.,up))*mix(1.,.72,pd);
  if(pd>.01){vec2 rp=vW.xz*3.2,ip=floor(rp);float rh=fract(sin(dot(ip,vec2(12.9898,78.233)))*43758.5),ph=fract(time*1.3+rh*7.);vec2 rv=fract(rp)-.5;float rr=length(rv),rw=sin((rr-ph*.5)*52.)*smoothstep(.09,0.,abs(rr-ph*.5))*(1.-ph);Np=normalize(mix(Np,N,pd)+vec3(rv.x,0.,rv.y)*rw*2.2*pd);}
  if(wx.y>.01){sn=wx.y*ex*smoothstep(.42,.70,N.y+(nz-.5)*.55)*mix(ground>.5?.62:.9,1.,smoothstep(.34,.52,nT.b));al=mix(al,vec3(.72,.75,.80)*(.86+.28*nT.a),sn*.94);Np=normalize(mix(Np,N+(vec3(nT.a,0.,textureLod(nzT,vW.zx*.0625+.37,0.).a)-.5)*vec3(.5,0.,.5),sn));}}
 float L;if(hasLM>.5&&lmOn>.5){vec3 t=texture2D(lm,vU2).rgb;L=dot(pow(t,vec3(2.2)),vec3(.3,.59,.11))*lmK*1.08+.085;if(inSt_(vW))L=L*1.35+.12;}
 else L=max(dot(N,sun),0.)*1.1+.35;
 vec3 K=normalize(sun*.7+vec3(0.,.55,0.));L*=clamp(1.+1.15*(dot(Np,K)-dot(N,K)),.25,1.9);
 if(dbg>.5){gl_FragColor=vec4(vec3(L*.4),1.);return;}
 // 해는 구름 뒤: 밝은 곳도 눌러 두고 그늘은 깊게. 살짝만 계단을 남겨 캐릭터 그림체와 잇는다
 float s=L/(L+.62),sc=mix(s,.16*smoothstep(.10,.16,s)+.24*smoothstep(.29,.36,s)+.30*smoothstep(.50,.58,s),.30);
 vec3 c=al*(vec3(.19,.205,.235)+mix(vec3(.78,.86,1.),vec3(1.22,1.06,.86),smoothstep(.15,.62,s))*sc*1.24);
 vec3 V=normalize(cameraPosition-vW),H=normalize(V+sun);c+=vec3(.95,.82,.64)*pow(max(dot(Np,H),0.),28.)*glo*s*(.35+lum);
 float li=smoothstep(.10,.55,s);
 if(shK.x>.5&&far<.5){float lit=shTap(shS,shSM,vW+N*.045+sun*.035,shN.x)*smoothstep(0.,.22,dot(N,sun));lit=mix(.55,lit,wx.w);li*=mix(.30,1.,lit);
  c*=ii?mix(vec3(1.),vec3(1.42,1.30,1.12),lit):mix(vec3(.70,.73,.80),vec3(1.20,1.12,1.0),lit);
  c*=mix(vec3(.46,.47,.52),vec3(1.),mix(1.,shTap(shD,shDM,vW+N*.03+shV*.02,shN.y),smoothstep(0.,.25,dot(N,shV))));}
 c*=ii?mix(tdI,vec3(1.10,1.0,.84),.6):mix(tdA,tdS,li);
 if(wt>.01){vec3 rf=reflect(-V,Np);float fr=.10+.90*pow(1.-max(dot(Np,V),0.),3.);float bl=smoothstep(.35,.75,(pd>.01?textureLod(nzT,rf.xz*.30+vW.xz*.012,0.).g:.5));c=mix(c,tdC*(1.75+.6*max(rf.y,0.))*mix(1.,.35+1.05*bl,pd),wt*mix(min(1.,fr*1.35)*.24,min(.92,.34+fr*1.15),pd));}
 {float fz=flash(vW);if(fz>.004){vec3 fd=normalize(flP.xyz-vW);c+=(al*1.15+.015)*vec3(1.,.93,.78)*fz*max(.14,dot(Np,fd)*.85+.15);c+=vec3(1.,.93,.78)*fz*(wt*.5+glo)*pow(max(dot(Np,normalize(fd+V)),0.),40.);}}
 for(int i=0;i<5;i++){if(nest[i].w>0.){vec3 f=nest[i].xyz-vW;float r=length(f);if(r<8.&&abs(f.y)<3.2)c+=(al*.8+.03)*vec3(3.6,.42,.24)*nest[i].w*(.85+.15*sin(time*2.3+float(i)))*max(.25,dot(Np,f/r)*.7+.3)*(1.-smoothstep(2.,8.,r))/(1.+r*r*.20);}} if(alm>.01&&ii){vec2 q=vW.xz-vec2(0.,-30.);float a=atan(q.x,q.y)-time*3.2,s=pow(.5+.5*cos(a),7.)+pow(.5-.5*cos(a),7.);c+=al*vec3(1.9,.17,.09)*alm*(.05+.5*s)*(.28+.72*smoothstep(.1,2.2,vW.y));} float fl=.86+.09*sin(time*11.)+.06*sin(time*17.3);for(int i=0;i<4;i++){vec3 f=fires[i].xyz-vW;float r=length(f);c+=(al*.85+.03)*vec3(1.75,.74,.24)*fires[i].w*fl*max(.15,dot(Np,f/r)*.75+.25)*(1.-smoothstep(2.,8.5,r))/(1.+r*r*.32);}
 if(mz.w>0.){vec3 f=mz.xyz-vW;float r=length(f);c+=(al*.95+.02)*vec3(1.7,.95,.42)*mz.w*max(.12,dot(Np,f/r)*.8+.2)*(1.-smoothstep(1.5,6.5,r))/(1.+r*r*.5);}
 float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,.92);
 if(far>1.5){float h=clamp(vW.y/14.,0.,1.);c=mix(c*.8,fogC*mix(.92,.80,h),mix(.34,.26,h));}
 else if(far>.5)c=mix(fogC*.62,fogC,.45);
 float fg=1.-exp(-d*d*fogD*fogD*.035);fg=max(fg,(1.-smoothstep(0.,9.,vW.y))*smoothstep(60.,420.,d)*.62);c=mix(c,fogC,fg);
 gl_FragColor=vec4(clamp(c,0.,1.),1.);}
`;
const GFS=`uniform vec3 fogC,tdS;uniform float fogD;varying vec3 vN,vW;varying vec2 vU,vU2;void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(N,V)),2.);vec3 c=mix(vec3(.16,.19,.20),vec3(.50,.50,.48),f)*tdS;gl_FragColor=vec4(c,.42+f*.38);}`;
const TXN={asphalt:.22,conc:.30,plaster:.30,brick:.62,metal:.55,sheet:.55,wood:.62,cloth:2.6,tile:.7,soil:.30},TXC={};
const KIND=n=>/^(grass|ground_far|dr_bag|dr_leaf|dr_vine)/.test(n)?(/^dr_bag/.test(n)?'cloth':'soil'):/^(asphalt|road|paint$|parking_line|line$|stop_w|curb_w)/.test(n)?'asphalt':/^brick/.test(n)?'brick':/^(co_floor|in2_floor)/.test(n)?'tile':/^(dr_sandbag|dr_tarp$)/.test(n)?'cloth':/^(junk_|dr_card|boxes|dr_tarp|poster|paper|newsbox)/.test(n)?'conc':/^(shelf_board|in2_fix)/.test(n)?'metal':/(board|wood|crate|office|debris|in2_counter)/.test(n)?'wood':/^dr_sheet/.test(n)?'sheet':/^(dr_wall_|wall$|out_|co_wall|column|in2_wall|in2_ceil|cw_band|dr_kiosk|dr_white$)/.test(n)?'plaster':/(curb|walk|concrete|sill|barrier|island|stop$|low_wall|wallbase|rubble)/.test(n)?'conc':/^(dr_tire|dr_soot|dr_hole|dr_dark|dark|mat2|dr_win|dr_screen|dr_lamp|dr_tail|far_|col_)/.test(n)?null:'metal';
const TXG=(k,p)=>{const u=p+'_'+k+'.webp';if(!TXC[u]){const x=TXC[u]=new THREE.TextureLoader().load(BFC+'tex/'+u);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.anisotropy=8;}return TXC[u];};
const LOW=matchMedia('(pointer:coarse)').matches;
// 원색을 빼고 어둡게. 노랑·빨강은 바랜 페인트로
const DULL=(c,n)=>{const r=toS(c),g=r.r*.3+r.g*.59+r.b*.11,s=/^(sign|dr_redpaint|newsbox|vending|dr_stripe_c|red_curb|panel)/.test(n)?.78:/^(dr_loot|dr_tape|bollard|dr_cone)/.test(n)?.66:/^junk_/.test(n)?.85:.55,
 v=/^(asphalt|road)/.test(n)?.74:/^(paint|line|parking|stop_w|poster|paper|nb_panel)/.test(n)?.62:/^(dr_wall|wall$|out_wall|co_wall|column)/.test(n)?.70:/^(walk|curb|conc|island|stop$|sill)/.test(n)?.66:/^(dr_loot|dr_tape|bollard)/.test(n)?.70:/^(junk_|dr_card|boxes|shelf_board)/.test(n)?.92:.74;
 return new THREE.Color((g+(r.r-g)*s)*v*1.02,(g+(r.g-g)*s)*v,(g+(r.b-g)*s)*v*.93);};
const toS=c=>new THREE.Color(Math.pow(c.r,1/2.2),Math.pow(c.g,1/2.2),Math.pow(c.b,1/2.2));
window.MAPTOON={U,SHF,TDG,make(root,LMT,o={}){const cache={},lines=[],mats=[];const lineM=new THREE.LineBasicMaterial({color:0x0e0c0b,transparent:true,opacity:.30});
 root.updateMatrixWorld(true);const ms=[];root.traverse(m=>{if(m.isMesh)ms.push(m);});
 for(const m of ms){const om=m.material,nm=m.parent===root?m.name:m.parent.name,lg=m.userData.lm||(m.parent&&m.parent.userData.lm);
  const glass=/glass/i.test(om.name)||/_g$|glass/.test(nm);
  const key=om.uuid+(lg||'')+(glass?'g':'')+(/^far_/.test(nm)?'f':/^(bg3_|bld_)/.test(nm)?'b':'');let sm=cache[key];
  if(!sm){if(glass)sm=new THREE.ShaderMaterial({uniforms:{fogC:U.fogC,fogD:U.fogD,tdS:U.tdS,uvT:{value:new THREE.Matrix3()}},vertexShader:VS,fragmentShader:GFS,transparent:true,depthWrite:false,side:THREE.DoubleSide});
   else{const kd=KIND(om.name);const mp=null;if(mp){mp.updateMatrix();mp.encoding=THREE.LinearEncoding;}
    sm=new THREE.ShaderMaterial({uniforms:{...U,map:{value:mp||null},lm:{value:lg?LMT[lg]:null},hasMap:{value:mp?1:0},hasLM:{value:lg?1:0},col:{value:DULL(om.color,om.name)},tA:{value:kd?TXG(kd,'t'):null},tN:{value:kd&&!LOW?TXG(kd,'n'):null},tR:{value:TXG('rust','t')},ts:{value:kd?TXN[kd]:1},hasT:{value:kd?1:0},nrm:{value:kd&&!LOW?1:0},glo:{value:kd==='metal'?.16:kd==='asphalt'?.10:kd==='tile'?.14:/tire|dark|blackplas|win|screen/.test(om.name)?.12:0},uvT:{value:mp?mp.matrix:new THREE.Matrix3()},ground:{value:lg==='ground'?1:0},ins:{value:lg==='inside'?1:0},rust:{value:(kd==='metal'||kd==='sheet')?(/^(dr_car_|dr_sheet|dr_barrel|dr_rust|fascia|canopy|cw_band|dr_cont|carwash|frame|fence|pump|steel|dr_rebar)/.test(om.name)?1:.45):0},wal:{value:/^(dr_wall_|wall|out_wall|dr_kiosk|bld)/.test(om.name)?1:0},far:{value:/^far_/.test(nm)?1:/^(bg3_|bld_)/.test(nm)?2:0}},
     vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,extensions:{derivatives:true,shaderTextureLOD:true}});}
   sm.name=om.name;cache[key]=sm;mats.push(sm);}
  if(!m.geometry.attributes.uv2)m.geometry.setAttribute('uv2',m.geometry.attributes.uv||new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count*2),2));
  if(!m.geometry.attributes.uv)m.geometry.setAttribute('uv',m.geometry.attributes.uv2);
  m.material=sm;m.castShadow=false;m.receiveShadow=false;
  if(!glass&&o.lines!==false&&!/^(dr_(tree|bush|vine|grass|trash|sandbags|planter)|bg3_|bld_|far_|ground_far|col_|canopy_fallen_x|dr_debris|paint_)/.test(nm)&&!/^dr_(vine|leaf|wire)/.test(om.name)){const ln=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,lg==='ground'?50:32),lineM);ln.raycast=()=>{};m.add(ln);lines.push(ln);}}
 return {lines,mats,lineM};}};

// 그리기 호출 줄이기: 같은 재질 부품을 하나로 합치고 외곽선도 한 덩어리로(지붕·투명·보이지 않는 벽은 그대로)
window.MAPTOON.pre=function(root){const M={},L=[];root.traverse(m=>{if(m.isMesh&&m.visible&&m.material.uniforms&&m.material.uniforms.ins)L.push(m);});for(const m of L){const k=m.material.side;const d=M[k]=M[k]||new THREE.ShaderMaterial({uniforms:{uvT:{value:new THREE.Matrix3()}},vertexShader:VS,fragmentShader:"void main(){gl_FragColor=vec4(1.);}",side:k,colorWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});const q=new THREE.Mesh(m.geometry,d);q.renderOrder=-50;q.raycast=()=>{};q.userData.pre=1;m.add(q);}return L.length;};
window.MAPTOON.merge=function(root,TR,skip){root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
 const G=new Map(),kill=[],lp=[];
 root.traverse(m=>{if(!m.isMesh||!m.visible)return;const nm=m.parent===root?m.name:m.parent.name;if(skip&&skip.test(nm))return;if(m.material.transparent)return;
  if(!G.has(m.material))G.set(m.material,[]);G.get(m.material).push(m);kill.push(m);});
 const mk=new THREE.Matrix4(),nmx=new THREE.Matrix3();
 for(const[mat,list]of G){let nv=0,ni=0;for(const m of list){nv+=m.geometry.attributes.position.count;ni+=m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count;}
  const P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),U1=new Float32Array(nv*2),U2=new Float32Array(nv*2),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let ov=0,oi=0;
  const v=new THREE.Vector3();
  for(const m of list){const g=m.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,u2=g.attributes.uv2;mk.multiplyMatrices(inv,m.matrixWorld);nmx.getNormalMatrix(mk);
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(mk);P.set([v.x,v.y,v.z],(ov+i)*3);if(na){v.fromBufferAttribute(na,i).applyMatrix3(nmx).normalize();Nn.set([v.x,v.y,v.z],(ov+i)*3);}
    if(ua){U1[(ov+i)*2]=ua.getX(i);U1[(ov+i)*2+1]=ua.getY(i);}if(u2){U2[(ov+i)*2]=u2.getX(i);U2[(ov+i)*2+1]=u2.getY(i);}}
   if(g.index){for(let i=0;i<g.index.count;i++)I[oi+i]=g.index.getX(i)+ov;oi+=g.index.count;}else{for(let i=0;i<pa.count;i++)I[oi+i]=ov+i;oi+=pa.count;}
   for(const c of m.children)if(c.isLineSegments){const lpa=c.geometry.attributes.position;for(let i=0;i<lpa.count;i++){v.fromBufferAttribute(lpa,i).applyMatrix4(mk);lp.push(v.x,v.y,v.z);}}
   ov+=pa.count;}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.BufferAttribute(U1,2));g.setAttribute('uv2',new THREE.BufferAttribute(U2,2));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();
  const mm=new THREE.Mesh(g,mat);mm.name='merged_'+mat.name;mm.raycast=()=>{};root.add(mm);}
 const keep=TR.lines.filter(l=>!kill.includes(l.parent));
 for(const m of kill){m.visible=false;m.userData.merged=1;for(const c of [...m.children])if(c.isLineSegments)m.remove(c);}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));const L=new THREE.LineSegments(lg,TR.lineM);L.raycast=()=>{};root.add(L);
 TR.lines=[L,...keep];return {groups:G.size,parts:kill.length};};
})();

// ===== 풀·덩굴 잎(인스턴스): 바람에 흔들림. 풀 자리는 바닥·충돌 상자를 보고 정하고, 밝기는 구운 빛에서 읽음 =====
(function(){
const U=window.MAPTOON.U;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
const n2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const a=h2(i,j),b=h2(i+1,j),c=h2(i,j+1),d=h2(i+1,j+1);return a+(b-a)*f+(c-a)*g+(a-b-c+d)*f*g;};
const fb=(x,y)=>n2(x,y)*.55+n2(x*2.1+5,y*2.1)*.3+n2(x*4.3,y*4.3+9)*.15;
const VG=`attribute vec4 a;attribute vec3 b;uniform float time,wind;varying float vH,vL,vT,vD;varying vec3 vW;
void main(){float s=sin(a.w),c=cos(a.w);vec3 p=position;p.xz*=b.x*mix(1.,.8,step(.5,b.x));p.y*=b.x*b.y;p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);vec3 w=p+a.xyz;
float k=position.y*position.y;float g=sin(time*1.6+w.x*.55+w.z*.35)*.5+sin(time*2.9+w.x*1.3-w.z*.8)*.25;w.x+=(g*.16+.05)*k*b.x*b.y*wind;w.z+=g*.09*k*b.x*b.y*wind;
vH=position.y;vL=b.z;vT=fract(a.w*3.7);vW=(modelMatrix*vec4(w,1.)).xyz;vec4 v=viewMatrix*vec4(w,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`;
const FG=`${window.MAPTOON.SHF+window.MAPTOON.TDG}uniform vec3 fogC;uniform float fogD;varying float vH,vL,vT,vD;varying vec3 vW;
void main(){vec3 lo=vec3(.10,.10,.075),mi=mix(vec3(.24,.24,.14),vec3(.30,.27,.16),vT),hi=mix(vec3(.42,.38,.23),vec3(.52,.44,.28),step(.62,vT));
vec3 c=mix(lo,mi,smoothstep(.0,.45,vH));c=mix(c,hi,smoothstep(.40,.95,vH)*.8);float b=smoothstep(.15,.75,vL);c*=1.-.32*wx.x;c=mix(c,vec3(.66,.69,.74),wx.y*smoothstep(.30,.95,vH)*.78);vec3 c0=c;c*=mix(vec3(.50,.52,.58),vec3(1.05,.97,.84),b);c=c*mix(tdA,tdS,b)+c0*vec3(1.,.93,.78)*flash(vW)*.8;
float f=1.-exp(-vD*vD*fogD*fogD);gl_FragColor=vec4(mix(c,fogC,f),1.);}`;
const VL=`attribute vec4 a;attribute vec3 n;attribute vec3 b;uniform float time,wind;varying float vH,vL,vT,vD;varying vec3 vW;
void main(){vec3 N=normalize(n),X=normalize(cross(N,vec3(.13,1.,.07))+1e-4),Y=cross(X,N);if(Y.y>0.)Y=-Y;float s=sin(a.w),c=cos(a.w);vec2 q=mat2(c,s,-s,c)*position.xy;
float fl=sin(time*2.2+a.x*2.+a.y*3.+a.z)*.18*wind;vec3 w=a.xyz+(X*q.x+Y*(-q.y)+N*(.25+position.z+fl*abs(position.y)))*b.x;
vH=position.y+.5;vL=b.y;vT=b.z;vW=(modelMatrix*vec4(w,1.)).xyz;vec4 v=viewMatrix*vec4(w,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`;
const FL=`${window.MAPTOON.SHF+window.MAPTOON.TDG}uniform vec3 fogC;uniform float fogD;varying float vH,vL,vT,vD;varying vec3 vW;
void main(){vec3 c=mix(vec3(.12,.135,.085),vec3(.23,.24,.13),vT);c=mix(c,vec3(.27,.25,.14),step(.70,vT)*.7);c=mix(c,vec3(.25,.17,.10),step(.93,vT));c*=.78+.36*vH;c*=1.-.32*wx.x;c=mix(c,vec3(.66,.69,.74),wx.y*smoothstep(.55,.9,vH)*.45);vec3 c0=c;float b=smoothstep(.2,.75,vL);c*=mix(vec3(.55,.57,.62),vec3(1.06,.98,.85),b);c=c*mix(tdA,tdS,b)+c0*vec3(1.,.93,.78)*flash(vW)*.8;
float f=1.-exp(-vD*vD*fogD*fogD);gl_FragColor=vec4(mix(c,fogC,f),1.);}`;
function px(tex){const im=tex&&tex.image;if(!im||!im.width)return null;const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.drawImage(im,0,0,1024,1024);const d=g.getImageData(0,0,1024,1024).data;
 return(u,v)=>{const x=Math.max(0,Math.min(1023,u*1024|0)),y=Math.max(0,Math.min(1023,v*1024|0)),i=(y*1024+x)*4;const f=k=>Math.pow(d[i+k]/255,2.2);return(f(0)*.3+f(1)*.59+f(2)*.11)*2;};}
const ready=t=>new Promise(r=>{const k=()=>t.image&&t.image.width?r():setTimeout(k,60);k();});
// boxes: [{x,z,w,d,r,h,y0}], area:[x0,x1,z0,z1], inner(x,z)=싸움터면 1, ban(x,z)=실내 등
window.MAPTOON.flora=async function(root,LMT,boxes,o={}){await Promise.all(Object.values(LMT).map(ready));const S={};for(const k in LMT)S[k]=px(LMT[k]);
 const R=rng(7),G=new THREE.Group(),tr=root.matrixWorld;root.updateMatrixWorld(true);
 // --- 풀 ---
 const gs=[];root.traverse(m=>{if(m.isMesh&&(m.userData.lm||(m.parent&&m.parent.userData.lm))==='ground')gs.push(m);});
 const vis=gs.map(m=>m.visible);gs.forEach(m=>m.visible=true);const rc=new THREE.Raycaster(),up=new THREE.Vector3(),dn=new THREE.Vector3(0,-1,0);const inv=new THREE.Matrix4().copy(tr).invert();
 const bx=boxes.filter(b=>b.y0<.5).map(b=>({...b,c:Math.cos(b.r),s:Math.sin(b.r),R:Math.hypot(b.w,b.d)/2+.7}));
 const sd=(x,z)=>{let m=9;for(const b of bx){const dx=x-b.x,dz=z-b.z;if(Math.abs(dx)>b.R||Math.abs(dz)>b.R)continue;const u=Math.abs(dx*b.c+dz*b.s)-b.w/2,v=Math.abs(-dx*b.s+dz*b.c)-b.d/2;const d=u>0&&v>0?Math.hypot(u,v):Math.max(u,v);if(d<m)m=d;}return m;};
 const A=[],B=[],N=o.max||11000,ar=o.area||[-30,21,-13,28];let tries=0;
 while(A.length/4<N&&tries++<N*14){const x=ar[0]+R()*(ar[1]-ar[0]),z=ar[2]+R()*(ar[3]-ar[2]);if(o.ban&&o.ban(x,z))continue;const inn=o.inner?o.inner(x,z):0,d=sd(x,z);if(d<.02)continue;
  const pt=fb(x*.23+3,z*.23),fine=n2(x*1.9,z*1.9);let den=0,sc=.3;
  if(d<.42){den=.75*(1-d/.55)*(pt>.36?1:.35);sc=.34+.34*R();}
  if(inn){if(pt>.60){den=Math.max(den,(pt-.60)*7*(fine>.42?1:.15));sc=Math.max(sc,.2+Math.min(.3,(pt-.6)*2.6)*R()+.08);}}
  else{const e=Math.min(1,Math.max(0,(pt-.34)*4));den=Math.max(den,e*.8*(fine>.3?1:.3));sc=Math.max(sc,.34+.5*R()*e+.1);}
  if(R()>den)continue;up.set(x,3,z).applyMatrix4(tr);up.y=3;rc.set(up,dn);let hit=null;for(const m of gs){const q=rc.intersectObject(m,false)[0];if(q&&(!hit||q.distance<hit.distance))hit=q;}if(!hit||!hit.face)continue;
  const g=hit.object.geometry.attributes,l=S.ground&&g.uv2?(()=>{const f=hit.face,ba=new THREE.Vector3(),a=new THREE.Vector3().fromBufferAttribute(g.position,f.a),b=new THREE.Vector3().fromBufferAttribute(g.position,f.b),c=new THREE.Vector3().fromBufferAttribute(g.position,f.c);THREE.Triangle.getBarycoord(hit.object.worldToLocal(hit.point.clone()),a,b,c,ba);return S.ground(g.uv2.getX(f.a)*ba.x+g.uv2.getX(f.b)*ba.y+g.uv2.getX(f.c)*ba.z,g.uv2.getY(f.a)*ba.x+g.uv2.getY(f.b)*ba.y+g.uv2.getY(f.c)*ba.z);})():1;
  A.push(x,3-hit.distance-.01,z,R()*6.283);B.push(sc*1.15,.8+R()*.7,l);}
 gs.forEach((m,i)=>m.visible=vis[i]);
 {const P=[],I=[];const q=rng(3);for(let i=0;i<6;i++){const an=i/6*6.283+q()*.8,r=.05+q()*.22,x=Math.cos(an)*r,z=Math.sin(an)*r,w=.055+q()*.03,h=.65+q()*.35,ln=.18+q()*.42,tx=-Math.sin(an)*w,tz=Math.cos(an)*w,ox=Math.cos(an)*ln,oz=Math.sin(an)*ln,k=P.length/3;
   P.push(x-tx,0,z-tz,x+tx,0,z+tz,x-tx*.8+ox*.3,h*.55,z-tz*.8+oz*.3,x+tx*.8+ox*.3,h*.55,z+tz*.8+oz*.3,x+ox,h,z+oz);I.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(B),3));g.instanceCount=A.length/4;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:VG.replace('vec4 v=viewMatrix*vec4(w,1.)','vec4 v=viewMatrix*modelMatrix*vec4(w,1.)'),fragmentShader:FG,side:THREE.DoubleSide}));m.frustumCulled=false;m.raycast=()=>{};m.name='flora_grass';G.add(m);G.userData.grass=m;}
 // --- 덩굴·나뭇잎 ---
 const LA=[],LN=[],LB=[];const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),p=new THREE.Vector3(),mx=new THREE.Matrix4();const vs=[];
 root.traverse(m=>{if(m.isMesh&&m.visible&&m.material&&/^dr_(vine|leaf)/.test(m.material.name||''))vs.push(m);});
 for(const m of vs){mx.multiplyMatrices(inv,m.matrixWorld);const g=m.geometry,P=g.attributes.position,U2=g.attributes.uv2,ix=g.index,T=ix?ix.count/3:P.count/3,lu=m.material.uniforms&&m.material.uniforms.lm.value,sm=Object.keys(LMT).find(k=>LMT[k]===lu),SS=S[sm];
  for(let i=0;i<T;i++){const i0=ix?ix.getX(i*3):i*3,i1=ix?ix.getX(i*3+1):i*3+1,i2=ix?ix.getX(i*3+2):i*3+2;a.fromBufferAttribute(P,i0).applyMatrix4(mx);b.fromBufferAttribute(P,i1).applyMatrix4(mx);c.fromBufferAttribute(P,i2).applyMatrix4(mx);
   n.subVectors(b,a).cross(p.subVectors(c,a));const ar2=n.length()/2;if(ar2<1e-6)continue;n.normalize();const far=false,sz=.24;let k=ar2/(sz*sz)*.8;k=Math.floor(k)+(R()<k%1?1:0);if(a.y<.02)continue;
   for(;k-->0;){let u=R(),v=R();if(u+v>1){u=1-u;v=1-v;}p.set(0,0,0).addScaledVector(a,1-u-v).addScaledVector(b,u).addScaledVector(c,v);const l=SS&&U2?SS(U2.getX(i0)*(1-u-v)+U2.getX(i1)*u+U2.getX(i2)*v,U2.getY(i0)*(1-u-v)+U2.getY(i1)*u+U2.getY(i2)*v):.8;
    LA.push(p.x,p.y,p.z,(R()-.5)*1.8);LN.push(n.x+(R()-.5)*.9,n.y+(R()-.5)*.9,n.z+(R()-.5)*.9);LB.push(sz*(.75+R()*.7),l*(.8+.4*R()),R());}}}
 {const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,-.62,0, .42,-.08,.10, 0,.62,-.05, -.42,-.08,.10],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('a',new THREE.InstancedBufferAttribute(new Float32Array(LA),4));g.setAttribute('n',new THREE.InstancedBufferAttribute(new Float32Array(LN),3));g.setAttribute('b',new THREE.InstancedBufferAttribute(new Float32Array(LB),3));g.instanceCount=LA.length/4;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,vertexShader:VL.replace('vec4 v=viewMatrix*vec4(w,1.)','vec4 v=viewMatrix*modelMatrix*vec4(w,1.)'),fragmentShader:FL,side:THREE.DoubleSide}));m.frustumCulled=false;m.raycast=()=>{};m.name='flora_leaf';G.add(m);G.userData.leaf=m;}
 G.userData.n=[A.length/4,LA.length/4];root.add(G);return G;};

// ===== 불·연기·까마귀 =====
window.MAPTOON.fx=function(marks){const G=new THREE.Group(),q=new THREE.PlaneGeometry(1,1);q.translate(0,.5,0);
 const V=`uniform float w,h;varying vec2 u;varying vec3 vW;void main(){u=uv;vec3 c=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 p=c+r*position.x*w+vec3(0.,position.y*h,0.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const N=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.2+7.)*.15;}`;
 const mk=(fs,w,h,sd)=>new THREE.ShaderMaterial({uniforms:{time:U.time,fogC:U.fogC,tdS:U.tdS,w:{value:w},h:{value:h},sd:{value:sd}},vertexShader:V,fragmentShader:`uniform float time,sd;uniform vec3 fogC,tdS;varying vec2 u;varying vec3 vW;`+N+fs,transparent:true,depthWrite:false,side:THREE.DoubleSide});
 const fire=`void main(){vec2 p=vec2((u.x-.5)*2.,u.y);float f=fb(vec2(p.x*1.6+sd,p.y*2.2-time*1.9));float e=(1.-p.y)*1.05-abs(p.x)*(1.1+p.y)+ (f-.5)*1.1;if(e<.12)discard;vec3 c=e>.52?vec3(1.,.93,.62):e>.30?vec3(1.,.70,.26):vec3(.93,.38,.18);gl_FragColor=vec4(c,1.);}`;
 const smoke=`void main(){float y=u.y;vec2 p=vec2((u.x-.5)*2.-y*y*.55+sin(y*5.+sd)*.08*y,y);float wd=.16+.62*y;float f=fb(vec2(p.x*2.4+sd,y*4.2-time*.16));float e=1.-abs(p.x)/wd+(f-.5)*1.5;float al=smoothstep(.12,.30,e)*smoothstep(0.,.06,y)*(1.-smoothstep(.45,1.,y));vec3 c=mix(vec3(.10,.095,.095),vec3(.24,.22,.21),smoothstep(.42,.52,f+p.x*-.12))*tdS;c=mix(c,fogC,.18+y*.55);gl_FragColor=vec4(c,al*OP);}`;
 for(const m of marks){let me;if(m.k==='fire'){const s=/camp/.test(m.n)?.75:.62;me=new THREE.Mesh(q,mk(fire,s,s*1.75,Math.random()*9));me.renderOrder=3;const l=new THREE.Mesh(new THREE.CircleGeometry(1.9,24),new THREE.ShaderMaterial({uniforms:{time:U.time},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time;varying vec2 u;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(vec3(1.,.55,.22)*pow(max(0.,1.-d),1.6)*(.34+.05*sin(time*11.)+.04*sin(time*17.)),1.);}',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));l.rotation.x=-Math.PI/2;l.position.set(m.x,.05,m.z);G.add(l);
   const sm=new THREE.Mesh(q,mk(smoke.replace('OP','.38'),1.7,4.2,Math.random()*9));sm.position.set(m.x,m.y+.6,m.z);sm.renderOrder=2;G.add(sm);}
  else if(m.k==='smoke'){me=new THREE.Mesh(q,mk(smoke.replace('OP','.62'),3.4,8,Math.random()*9));me.renderOrder=2;}
  else{me=new THREE.Mesh(q,mk(smoke.replace('OP','.8'),34,72,Math.random()*9));me.renderOrder=1;}
  me.position.set(m.x,m.y,m.z);me.frustumCulled=false;G.add(me);}
 const cg=new THREE.InstancedBufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.3,0,0,-.3,-1,0,-.1, 0,0,.3,1,0,-.1,0,0,-.3],3));const cs=[];for(let i=0;i<14;i++)cs.push(Math.random()*6.28,14+Math.random()*16,12+Math.random()*9);cg.setAttribute('s',new THREE.InstancedBufferAttribute(new Float32Array(cs),3));cg.instanceCount=14;
 const cr=new THREE.Mesh(cg,new THREE.ShaderMaterial({uniforms:{time:U.time},side:THREE.DoubleSide,vertexShader:'attribute vec3 s;uniform float time;void main(){float a=s.x+time*(3.2/s.y);vec3 c=vec3(40.+cos(a)*s.y*1.8,s.z+16.+sin(time*.4+s.x)*.8,30.+sin(a)*s.y*1.6);float f=sin(time*(6.+s.x)+s.x*9.)*step(-.2,sin(time*.5+s.x*3.))*.7+.15;vec3 p=position*.5;p.y=abs(p.x)*f;float r=-a;p.xz=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xz;gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.22,.18,.26,1.);}'}));cr.frustumCulled=false;G.add(cr);G.userData.crows=cr;return G;};
})();

// 줄여 저장한 꼭짓점(정수)을 보통 실수로 되돌림
window.MAPTOON.dequant=root=>root.traverse(m=>{if(!m.isMesh||m.geometry.userData.dq)return;const g=m.geometry;g.userData.dq=1;for(const k in g.attributes){const a=g.attributes[k];if(!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array)continue;const A=a.isInterleavedBufferAttribute?a.data.array:a.array,n=a.itemSize,o=new Float32Array(a.count*n),s=a.normalized?(A instanceof Int8Array?127:A instanceof Uint8Array?255:A instanceof Int16Array?32767:65535):1,G=['getX','getY','getZ','getW'];for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)o[i*n+j]=a[G[j]](i)/s;g.setAttribute(k,new THREE.BufferAttribute(o,n));}g.computeBoundingSphere();});
