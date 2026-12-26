// A 128 px light probe loses the white mullions behind the display.
// Trace just the rear elevation of the hall. The reflection must slide
// over the windscreen and steel when the photographer takes a step.
export const wallLight = `
 uniform vec3 hallDaylight;
 vec3 transom(vec3 p, vec3 ray, float rough) {
   float t = (21.833-p.z)/max(.07, ray.z);
   vec2 hit = p.xy + ray.xy * t;
   float zone = smoothstep(.11,.25,ray.z)
     *smoothstep(9.04,9.2,hit.x)*(1.-smoothstep(29.74,29.96,hit.x))
     *smoothstep(.28,.79,hit.y)*(1.-smoothstep(8.31,8.46,hit.y));
   float span = 20.938/16.;
   float x = abs(fract((hit.x-9.042)/span+.5)-.5)*span;
   float y = min(min(abs(hit.y-3.081),abs(hit.y-4.846)),abs(hit.y-6.993));
   float beam = abs(hit.y-4.236);
   float spread = max(.008,rough*rough*t*1.19)+min(.15,.44*length(fwidth(hit)));
   float pane = smoothstep(.048-spread,.048+spread,min(x,y));
   pane *= smoothstep(.386-spread,.386+spread,beam);
   float sky = mix(.64,1.,smoothstep(.8,5.1,hit.y));
   return hallDaylight*zone*sky*mix(.05,1.,pane);
 }
`
export const onGlass = `
 #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
 vec3 lightRay = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float paneLight = .067+.76*pow(1.-nv,3.35);
 outgoingLight += transom(localPosition,lightRay,roughnessFactor)*paneLight/max(.36,diffuseColor.a);
 #endif
`
export const onMetal = `
 #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
 vec3 lightRay = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 float panelWeight=1.-smoothstep(.3,.5,abs(modeOfPanel-1.));
 outgoingLight += transom(localPosition,lightRay,roughnessFactor)*.236*panelWeight;
 #endif
`
