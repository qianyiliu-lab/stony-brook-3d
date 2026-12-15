#version 420
// First pass of the finishing transform. Work on light, prior to printing.
// Reduce to 1/4 using a stratified cell so that isolated mirror flashes
// from a moving water drop do not disappear on alternating frames.
layout (binding=0) uniform usampler2D scan;
in vec2 uv;
out vec4 outColor;
void main(){
    ivec2 res=textureSize(scan,0);
    ivec2 p=ivec2(uv*vec2(res)-vec2(1.5));
    vec3 accum=vec3(0.);
    for(int y=0;y<4;y++)for(int x=0;x<4;x++){
        vec3 c=vec3(texelFetch(scan,clamp(p+ivec2(x,y),ivec2(0),res-1),0).rgb)/65535.;
        float l=dot(c,vec3(.2126,.7152,.0722));
        accum+=c*c*smoothstep(.56,.983,l)*(.28+.72*smoothstep(.74,1.,max(c.r,max(c.g,c.b))));
    }
    outColor=vec4(accum*.0625,1.);
}
