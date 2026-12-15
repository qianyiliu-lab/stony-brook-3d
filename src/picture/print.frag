#version 420
// The base plates are already view transformed (AgX or Blender desktop).
// Work in display light and apply only the final print, no second view transform.
layout(binding=0) uniform usampler2D scan;
layout(binding=1) uniform sampler2D diffusion;
layout(binding=2) uniform sampler2D spread;
layout(binding=3) uniform sampler2D typography;
uniform vec4 rect;        // normalised lettering extent on the page
uniform vec4 paint;       // opacity, reveal, letter soft edge, tone underneath
uniform vec4 style;       // exposure, contrast, chroma, grade amount
uniform vec4 optics;      // tight diffusion, spread, acutance, vignette
uniform vec3 balance;
uniform vec3 blueShade;
uniform vec3 sunbleach;
uniform float sensitivity;
uniform float shutter;
uniform float fade;
uniform int frame;
in vec2 uv;
layout(location=0) out uvec4 result;
const vec3 luma=vec3(.2126,.7152,.0722);
float L(vec3 c){return dot(c,luma);}
vec3 light(vec3 c){
    return mix(c/12.92,pow(max((c+.055)/1.055,vec3(.0000001)),vec3(2.4)),greaterThan(c,vec3(.04045)));
}
vec3 code(vec3 a){
    return mix(a*12.92,1.055*pow(max(a,vec3(1.e-8)),vec3(1./2.4))-.055,greaterThan(a,vec3(.0031308)));
}
vec3 get(ivec2 p){
    return vec3(texelFetch(scan,clamp(p,ivec2(0),textureSize(scan,0)-1),0).rgb)/65535.;
}
float random(ivec2 p,uint salt){
    uint v=uint(p.x)*1597334677u+uint(p.y)*3812015801u+uint(frame+1)*1664525u+salt;
    v^=v>>16u;v*=0x7feb352du;v^=v>>15u;v*=0x846ca68bu;v^=v>>16u;
    return float(v)*(1./4294967296.)-.5;
}
vec3 stock(vec3 c){
    // Mildly correlated, primarily luminance texture. Place the grain in
    // mid densities and reduce it in clipped highlights.
    ivec2 p=ivec2(gl_FragCoord.xy);
    const uint k=314013707u;
    float soft=random(p,k)*.64+(random(p+ivec2(1,0),k)+random(p+ivec2(0,1),k)+
          random(p-ivec2(1,0),k)+random(p-ivec2(0,1),k))*.09;
    float grain=(soft*.912+random(p,98009u)*.429)*3.982;
    float y=clamp(L(c),0.,1.);
    vec3 dye=vec3(random(p,622103u),random(p,291287u),random(p,975451u));
    return c+(grain+.432*dye)*sensitivity*(.193+.807*(4.*y*(1.-y)));
}
vec3 printFrame(ivec2 p,vec3 c){
    vec3 radiance=light(c)*exp2(style.x)*balance;
    vec3 cores=texture(diffusion,uv).rgb,air=texture(spread,uv).rgb;
    vec3 halo=cores*optics.x*vec3(1.11,.96,.907)+air*optics.y*vec3(1.,.803,.683);
    radiance+=halo*max(vec3(.012),1.-radiance);
    float r2=dot(uv-.5,uv-.5);
    radiance*=1.-optics.w*smoothstep(.045,.523,r2);
    vec3 q=code(radiance);
    float l=clamp(L(q),0.,1.);
    vec3 nbr=(get(p+ivec2(0,1))+get(p-ivec2(0,1))+get(p+ivec2(1,0))+get(p-ivec2(1,0)))*.25;
    q+=clamp(L(c)-L(nbr),-.064,.064)*optics.z;
    float toe=1.-smoothstep(.051,.519,l),shoulder=smoothstep(.49,.956,l);
    // Density curves retain a black floor and a paper shoulder. Lock neutral
    // surfaces in the central exposure zone.
    vec3 t=clamp(q,vec3(.0),vec3(1.));
    vec3 u=t*(1.-t);
    t+=u*(t-.471)*style.y;
    t+=blueShade*toe*(.279+.721*smoothstep(.003,.17,l));
    t+=sunbleach*shoulder;
    float mask=1.-.312*shoulder-.189*toe;
    t=mix(vec3(L(t)),t,1.+mask*(style.z-1.));
    t=mix(t,vec3(L(t)),.087*shoulder);
    vec3 base=t*.982+.011;
    return mix(c,base,style.w);
}
void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec3 c=get(p);
    if(style.w>0.) c=printFrame(p,c);
    if(sensitivity>0.)c=stock(c);
    c=clamp(c,0.,1.)*fade;
    if(paint.a>.000001){
        float y=uv.y;
        c*=1.-paint.a*smoothstep(.423,1.031,y);
    }
    if(paint.a<-.000001){
        float top=1.-smoothstep(.177,.432,uv.y);
        c=mix(c,vec3(.941,.894,.818),-paint.a*top);
    }
    if(paint.x>0.00001){
        vec2 pos=(uv-rect.xy)/rect.zw;
        if(pos.x>=0.&&pos.y>=0.&&pos.x<=1.&&pos.y<=1.){
            vec4 ink=texture(typography,pos);
            float reveal=1.-smoothstep(paint.y,paint.y+paint.z,pos.x+.026*pos.y);
            c=mix(c,ink.rgb,ink.a*paint.x*reveal);
        }
    }
    c=mix(c,vec3(.96,.83,.58),shutter);
    result=uvec4(clamp(c,0.,1.)*65535.+.5,65535u);
}
