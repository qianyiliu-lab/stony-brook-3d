#version 420
layout(binding=1) uniform sampler2D feed;
uniform vec2 delta;
in vec2 uv;
out vec4 result;
void main(){
    vec3 c=texture(feed,uv).rgb*.12760;
    // Fold adjacent samples together with linear filtering. Unit area.
    c+=(texture(feed,uv+delta*1.46328).rgb+texture(feed,uv-delta*1.46328).rgb)*.22601;
    c+=(texture(feed,uv+delta*3.41451).rgb+texture(feed,uv-delta*3.41451).rgb)*.13977;
    c+=(texture(feed,uv+delta*5.36716).rgb+texture(feed,uv-delta*5.36716).rgb)*.05889;
    c+=(texture(feed,uv+delta*7.32281).rgb+texture(feed,uv-delta*7.32281).rgb)*.01543;
    result=vec4(c/1.0078,1.);
}
