// Short-range screen-space occlusion complements the coarser baked room
// light. Geometry and people share one depth buffer. Work at half size and
// reject samples on the other side of a silhouette when compositing.
export const reconstruct = `
 uniform sampler2D sceneDepth;
 uniform vec4 cameraTerms;
 uniform vec2 centreShift;
 uniform vec2 invSize;
 float linearZ(vec2 p) {
   float d=textureLod(sceneDepth,p,0.).r;
   return 1./mix(cameraTerms.x,cameraTerms.y,d);
 }
 vec3 atDepth(vec2 p,float z) {
   return vec3((p*2.-1.+centreShift)*cameraTerms.zw,-1.)*z;
 }
`
export const contacts =
  reconstruct +
  `
 varying vec2 vTex;
 vec3 stepVector(vec2 p, vec3 center,vec2 d){
   float a=linearZ(p+d), b=linearZ(p-d);
   return abs(a+center.z)<abs(b+center.z)?atDepth(p+d,a)-center:center-atDepth(p-d,b);
 }
 void main(){
   vec2 p=(floor(vTex/invSize)+.5)*invSize;
   float z=linearZ(p);
   if(z>34.){
     gl_FragColor=vec4(0.,min(512.,z),0.,1.);
     return;
   }
   vec3 center=atDepth(p,z);
   vec3 ax=stepVector(p,center,vec2(invSize.x,0.));
   vec3 ay=stepVector(p,center,vec2(0.,invSize.y));
   vec3 n=cross(ax,ay);
   n*=inversesqrt(max(1e-22,dot(n,n)));
   float metresPerPixel=z*2.*cameraTerms.w*invSize.y;
   float radius=clamp(.122+z*.026,.105,.366);
   float pixels=min(68.,radius/metresPerPixel);
   float spiral=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
   float turn=6.2831853*spiral;
   vec2 dir=vec2(cos(turn),sin(turn));
   const mat2 disk=mat2(-.7373689,.6754903,-.6754903,-.7373689);
   float occ=0.;
   for(int i=0;i<12;i++){
     float t=(float(i)+.54)/12.;
     vec2 d=round(dir*(1.+pixels*t*(.51+.49*t)))*invSize;
     vec2 q=clamp(p+d,invSize*.5,1.-invSize*.5);
     vec3 delta=atDepth(q,linearZ(q))-center;
     float dist2=max(dot(delta,delta),1e-9);
     float taper=max(0.,1.-dist2/(radius*radius));
     float cosine=dot(delta,n)*inversesqrt(dist2);
     occ+=max(0.,cosine-.094)*taper*taper;
     dir=disk*dir;
   }
   float signal=clamp(occ*.186,0.,.522);
   gl_FragColor=vec4(signal*(1.-smoothstep(17.,34.,z)),z,0.,1.);
 }
`
export const upsample =
  reconstruct +
  `
 uniform sampler2D contacts;
 uniform vec2 contactPixel;
 uniform float strength;
 float detailShadow(vec2 uv){
   float z=linearZ(uv);
   if(z>34.||strength<.001)return 1.;
   float range=1./(.027+.018*z);
   vec2 grid=uv/contactPixel-.5;
   vec2 origin=(floor(grid+.5)+.5)*contactPixel;
   float sum=.203,shadow=0.;
   for(int j=-1;j<=1;j++){
    for(int i=-1;i<=1;i++){
     vec2 pos=origin+vec2(float(i),float(j))*contactPixel;
     vec2 c=textureLod(contacts,pos,0.).rg;
     vec2 d=(pos-uv)/contactPixel;
     float delta=(z-c.g)*range;
     float weight=max(0.,1.-.319*dot(d,d))/(1.+delta*delta);
     sum+=weight;
     shadow+=c.x*weight;
    }
   }
   return 1.-strength*(shadow/sum);
 }
`
