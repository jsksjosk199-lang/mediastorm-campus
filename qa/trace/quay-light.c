/* Surface light compiler for the riverside. It is a second entry point
   using the same scalar Embree kernel, buffers and stage ABI as the probes.
   Compile this TU on its own. It is never loaded by the browser. */
#include "transfer.c"

typedef struct {Vec a,b,c,d,n; float x,y,w,h;} Panel;
typedef struct {Vec p,radiance,n,u,v; float reach;} PanelLight;
typedef struct {float x,y;} Texel;
typedef struct {Texel uv[3];} TriangleChart;
typedef struct {Vec lamps; float sky;} Lux;
typedef struct {
    int32_t width,height,faces,panels,lights,direct,bounce;
    const Panel *panel;
    const PanelLight *light;
    const TriangleChart *charts;
    const Vec *directions;
    const Texel *offsets;
} Table;

static inline Vec sub(Vec a,Vec b){return vec(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline Vec cross3(Vec a,Vec b){
    return vec(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
}
static inline Vec mix3(Vec a,Vec b,float f){return add(a,scale(sub(b,a),f));}
static inline float sq3(Vec a){return dot(a,a);}
static inline float len3(Vec a){return sqrtf(sq3(a));}
static inline Vec black(void){return vec(0,0,0);}
static inline Vec emitted(Stage* s,const PanelLight *f,Vec p,Vec n,
                          const Texel *offsets,int count) {
    Vec delta=sub(f->p,p);
    float sq=sq3(delta),radius=f->reach,reach=radius*radius;
    if(sq>=reach || dot(delta,n)<-.1f)return black();
    float factor=1.f-sq/reach;
    int directional=sq3(f->n)>.01f;
    if(directional&&dot(f->n,delta)>.1f)return black();
    float r=0;
    // Quadrature over the emitting rectangle. Keep the integrated flux
    // constant when the dimensions of a marquee or strip light change.
    if(sq>36.f && sq3(f->u)+sq3(f->v)<.153f && count>3)count=3;
    for(int j=0;j<count;j++){
       Vec q=add(delta,add(scale(f->u,offsets[j].x),scale(f->v,offsets[j].y)));
       float r2=sq3(q),d=sqrtf(fmaxf(.0001f,r2));
       Vec w=scale(q,1.f/d);
       float angle=dot(w,n);
       if(directional)angle*=fmaxf(0.f,-dot(w,f->n));
       if(angle<=0.f||d<.012f)continue;
       struct RTCRay test=ray(p,w,d-.008f);
       rtcOccluded1(s->scene,&test,NULL);
       if(test.tfar>=0.f)r+=angle/(.134f+r2);
    }
    return scale(f->radiance,r*factor*factor/(float)count);
}

static inline Lux retrieve(const Table* t,const Lux* src,const struct RTCHit *hit){
    Lux empty={black(),0.f};
    uint32_t k=hit->primID;
    if(k>=(uint32_t)t->faces)return empty;
    const Texel* v=t->charts[k].uv;
    if(v[0].x<0.f)return empty;
    float u=hit->u,w=hit->v;
    float x=v[0].x+(v[1].x-v[0].x)*u+(v[2].x-v[0].x)*w;
    float y=v[0].y+(v[1].y-v[0].y)*u+(v[2].y-v[0].y)*w;
    int i=(int)(x+.5f),j=(int)(y+.5f);
    if(i<0||i>=t->width||j<0||j>=t->height)return empty;
    return src[j*t->width+i];
}

static inline Lux scattered(Stage* s,const Table* t,const Lux* direct,
                            const Lux* src,Vec p,Vec n,Vec a,Vec b,int index){
    float visible=0.f;
    Vec gathered=black();
    // Cosine-weighted hemisphere, with a rotation decorrelating adjacent
    // samples. All workers get the same direction for a given chart texel.
    int nRays=t->bounce;
    unsigned int t1=((unsigned int)index*8863u)%421u;
    float angle=(float)t1*(6.283185307179586f/421.f);
    float s0=sinf(angle),c0=cosf(angle);
    Vec r=add(scale(a,c0),scale(b,s0)),h=cross3(n,r);
    for(int i=0;i<nRays;i++){
       Vec d=t->directions[i];
       Vec dir=add(add(scale(r,d.x),scale(h,d.y)),scale(n,d.z));
       struct RTCRayHit hit;
       nearest(s,p,dir,51.f,&hit);
       if(hit.hit.geomID==RTC_INVALID_GEOMETRY_ID){
           visible+=.765f+.235f*dir.y;
       }else{
           const Face* mat=s->mesh+hit.hit.primID;
           Lux reflected=retrieve(t,src,&hit.hit);
           Vec albedo=mat->reflectance;
           float lum=luminance(albedo);
           if(lum>.82f)albedo=scale(albedo,.82f/lum);
           gathered=add(gathered,mul(albedo,reflected.lamps));
           visible+=lum*reflected.sky*.736f;
       }
    }
    float k=1.f/(float)nRays;
    return (Lux){add(direct[index].lamps,scale(gathered,k)),.055f+.945f*sat(visible*k)};
}

// Each submitted span owns a disjoint rectangle in the atlas. Secondary
// bounces read a completed previous pass. No atomics or shared accumulators.
API int32_t expose_panels(Stage* s,const Table* t,const Lux* direct,
                    const Lux* src,Lux* out,int32_t begin,int32_t end){
    if(sizeof(Lux)!=16||sizeof(PanelLight)!=64||sizeof(Panel)!=76||sizeof(TriangleChart)!=24
      ||!s||!t||!out||begin<0||end>t->panels||t->direct<1||t->bounce<1
      ||t->width<1||t->height<1||t->lights<0||!t->panel||!t->directions||!t->charts
      ||!t->offsets||(src&&!direct))return -1;
    for(int j=begin;j<end;j++){
       const Panel *q=t->panel+j;
       int x=(int)q->x,y=(int)q->y,w=(int)q->w,h=(int)q->h;
       if(x<0||x+w>t->width||y<0||y+h>t->height||w<2||h<2)return -2;
       Vec n=unit(q->n);
       Vec tangent=unit(cross3(n,fabsf(n.y)>.89f?vec(1,0,0):vec(0,1,0)));
       Vec bi=cross3(n,tangent);
       // Centre the outer samples just inside their own polygon so a
       // perpendicular wall does not self-occlude an entire perimeter.
       float dx=fminf(.121f,.018f/fmaxf(.01f,len3(sub(q->b,q->a))));
       float dy=fminf(.121f,.018f/fmaxf(.01f,len3(sub(q->d,q->a))));
       Vec center=scale(add(add(q->a,q->b),add(q->c,q->d)),.25f);
       float span=fmaxf(fmaxf(len3(sub(q->a,center)),len3(sub(q->b,center))),
                        fmaxf(len3(sub(q->c,center)),len3(sub(q->d,center))));
       int ids[512],lit=0;
       if(!src){
         for(int l=0;l<t->lights;l++){
             const PanelLight *lamp=t->light+l;
             float limit=lamp->reach+span;
             if(sq3(sub(lamp->p,center))>limit*limit)continue;
             if(lit>=512)return -3;
             ids[lit++]=l;
         }
       }
       for(int v=0;v<h;v++){
          float fy=dy+(1.f-2.f*dy)*(float)v/(float)(h-1);
          Vec left=mix3(q->a,q->d,fy),right=mix3(q->b,q->c,fy);
          for(int u=0;u<w;u++){
             float fx=dx+(1.f-2.f*dx)*(float)u/(float)(w-1);
             Vec p=add(mix3(left,right,fx),scale(n,.0085f));
             int index=(y+v)*t->width+x+u;
             if(!src){
               Vec c=black();
               for(int l=0;l<lit;l++){
                 c=add(c,emitted(s,&t->light[ids[l]],p,n,t->offsets,t->direct));
               }
               out[index]=(Lux){c,.259f+.193f*n.y};
             }else{
               out[index]=scattered(s,t,direct,src,p,n,tangent,bi,index);
             }
          }
       }
    }
    return 0;
}
