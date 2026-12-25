/* Offline only. Compile as a C11 shared library with the Intel Embree 4 SDK.
   The caller owns the input buffers and divides the field into disjoint tiles.
   A committed scene is read-only and shared by all worker threads. */
#include <embree4/rtcore.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#if defined(_WIN32)
#define API __declspec(dllexport)
#else
#define API __attribute__((visibility("default")))
#endif

typedef struct {float x,y,z;} Vec;
typedef struct {Vec v[3], reflectance; float emitter;} Face;
typedef struct {RTCDevice device; RTCScene scene; const Face* mesh;} Stage;
typedef struct {Vec origin; float step; int32_t nx,ny,nz;} Lattice;
typedef struct {Vec direction, secondary, tertiary, last;} Sample;
typedef struct {float sky, sun, light, hue; Vec first;} Moment;

static inline Vec vec(float x,float y,float z){return (Vec){x,y,z};}
static inline Vec add(Vec a,Vec b){return vec(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline Vec mul(Vec a,Vec b){return vec(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline Vec scale(Vec a,float s){return vec(a.x*s,a.y*s,a.z*s);}
static inline float dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float luminance(Vec a){return a.x*.2126f+a.y*.7152f+a.z*.0722f;}
static inline Vec unit(Vec a){return scale(a,1.f/sqrtf(fmaxf(1.e-24f,dot(a,a))));}
static inline float sat(float v){return fmaxf(0,fminf(1,v));}
static inline Vec sample_at(const Lattice* l,int32_t index) {
  int x=index%l->nx;
  int p=index/l->nx;
  int y=p%l->ny;
  return add(l->origin,scale(vec(x+.5f,y+.5f,p/l->ny+.5f),l->step));
}
static inline struct RTCRay ray(Vec p,Vec w,float far) {
  return (struct RTCRay){.org_x=p.x,.org_y=p.y,.org_z=p.z,.dir_x=w.x,.dir_y=w.y,.dir_z=w.z,
      .tnear=.0004f,.tfar=far,.time=0,.mask=UINT32_MAX,.id=0,.flags=0};
}
static inline void nearest(Stage* s,Vec p,Vec d,float far,struct RTCRayHit* hit) {
  hit->ray=ray(p,d,far);
  hit->hit.geomID=RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(s->scene,hit,NULL);
}

API void release_stage(Stage* s){
  if(!s)return;
  if(s->scene)rtcReleaseScene(s->scene);
  if(s->device)rtcReleaseDevice(s->device);
  free(s);
}

API Stage* make_stage(const Face* triangles,int32_t count){
  if(sizeof(Face)!=52 || !triangles || count<1)return NULL;
  Stage* s=(Stage*)calloc(1,sizeof(Stage));
  if(!s)return NULL;
  s->device=rtcNewDevice("threads=4");
  if(!s->device){release_stage(s);return NULL;}
  s->scene=rtcNewScene(s->device);
  s->mesh=triangles;
  RTCGeometry g=rtcNewGeometry(s->device,RTC_GEOMETRY_TYPE_TRIANGLE);
  if(!s->scene||!g){if(g)rtcReleaseGeometry(g);release_stage(s);return NULL;}
  float* xyz=(float*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,16,(size_t)count*3);
  uint32_t* index=(uint32_t*)rtcSetNewGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,12,(size_t)count);
  if(!xyz||!index){rtcReleaseGeometry(g);release_stage(s);return NULL;}
  for(int i=0;i<count;i++)for(int j=0;j<3;j++){
    int k=i*3+j;
    memcpy(&xyz[4*k],&triangles[i].v[j],sizeof(Vec));
    xyz[4*k+3]=0;
    index[k]=(uint32_t)k;
  }
  rtcCommitGeometry(g);
  rtcAttachGeometry(s->scene,g);
  rtcReleaseGeometry(g);
  rtcCommitScene(s->scene);
  if(rtcGetDeviceError(s->device)!=RTC_ERROR_NONE){release_stage(s);return NULL;}
  return s;
}

API int32_t visibility(Stage* s,const Lattice* grid,const Sample* rays,int32_t n,
                       int32_t first,int32_t last,uint8_t* output) {
  if(!s||!grid||!rays||!output||n<1||first<0||last>grid->nx*grid->ny*grid->nz)return -1;
  for(int i=first;i<last;i++){
    const Vec p=sample_at(grid,i);
    float sum=0;
    struct RTCRayHit hit;
    for(int j=0;j<n;j++) {
      nearest(s,p,rays[j].direction,44.f,&hit);
      float d=hit.ray.tfar;
      sum+=.79f*(1.f-expf(-1.36f*d))+.21f*sqrtf(d/(d+4.6f));
    }
    *output++=(uint8_t)(.5f+255*sat(sum/n));
  }
  return (int32_t)rtcGetDeviceError(s->device);
}

/* Sampling a sphere gives the incident direction and a cosine distribution
   when the direction of a subsequent sphere is added to the surface normal.
   Integrate sky, sunlight reflected by geometry, and local emitters separately.
   The first angular moment records the direction of the combined soft light.
   Direct sun on the surface is still resolved at runtime by the shadow map. */
static inline Moment path(Stage* s,Vec p,const Sample* r,int depth,Vec sun) {
  Moment m={0};
  Vec d=r->direction,weight=vec(1,1,1);
  struct RTCRayHit hit;
  for(int k=0;k<=depth;k++) {
    nearest(s,p,d,132.f,&hit);
    if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID) {
      float sky=sat((d.y+.18f)*1.42f);
      m.sky+=luminance(weight)*sky;
      m.hue+=(weight.x-weight.z)*sky;
      break;
    }
    const Face* a=&s->mesh[hit.hit.primID];
    if(a->emitter>.001f) {
      Vec power=mul(weight,a->reflectance);
      m.light+=a->emitter*luminance(power);
      m.hue+=a->emitter*(power.x-power.z)*.49f;
      break;
    }
    if(k==depth)break;
    weight=scale(mul(weight,a->reflectance),.85f);
    float gain=luminance(weight);
    if(gain<.002f)break;
    Vec norm=unit(vec(hit.hit.Ng_x,hit.hit.Ng_y,hit.hit.Ng_z));
    if(dot(norm,d)>0)norm=scale(norm,-1.f);
    p=add(add(p,scale(d,hit.ray.tfar)),scale(norm,.0047f));
    float cosine=dot(sun,norm);
    if(cosine>.001f) {
      struct RTCRay shadow=ray(p,sun,132.f);
      rtcOccluded1(s->scene,&shadow,NULL);
      if(shadow.tfar>0) {
        m.sun+=cosine*gain;
        m.hue+=(weight.x-weight.z)*cosine;
      }
    }
    Vec sample=k==0 ? r->secondary : k==1 ? r->tertiary : r->last;
    d=unit(add(norm,sample));
    if(dot(d,norm)<.0001f)break;
  }
  m.first=scale(r->direction,m.sky+m.sun*.94f+m.light*.57f);
  return m;
}

API int32_t transport(Stage* s,const Lattice* grid,const Sample* rays,int32_t n,
                      int32_t first,int32_t last,Moment* output,int32_t depth){
  if(!s||!grid||!rays||!output||n<1||first<0||last>grid->nx*grid->ny*grid->nz||depth<0||depth>3)return -1;
  const Vec sun=unit(vec(-31.f,73.f,36.f));
  for(int i=first;i<last;i++) {
    const Vec p=sample_at(grid,i);
    Moment sum={0};
    for(int j=0;j<n;j++) {
      Moment m=path(s,p,&rays[j],depth,sun);
      sum.sky+=m.sky;sum.sun+=m.sun;
      sum.light+=m.light;sum.hue+=m.hue;
      sum.first=add(sum.first,m.first);
    }
    float inv=1.f/n;
    output->sky=sum.sky*inv;
    output->sun=sum.sun*inv;
    output->light=sum.light*inv;
    output->hue=sum.hue*inv;
    output->first=scale(sum.first,inv);
    output++;
  }
  return (int32_t)rtcGetDeviceError(s->device);
}
