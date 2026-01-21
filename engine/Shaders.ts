
export const VOXEL_VERTEX_SHADER = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUV;
layout(location = 2) in vec3 aNormal;
layout(location = 3) in float aTextureIdx;

uniform mat4 uView;
uniform mat4 uProj;

out vec2 vUV;
out vec3 vNormal;
out float vTexIdx;
out float vDist;

void main() {
    vec4 worldPos = vec4(aPos, 1.0);
    vec4 viewPos = uView * worldPos;
    gl_Position = uProj * viewPos;
    
    vUV = aUV;
    vNormal = aNormal;
    vTexIdx = aTextureIdx;
    vDist = length(viewPos.xyz);
}
`;

export const VOXEL_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUV;
in vec3 vNormal;
in float vTexIdx;
in float vDist;

uniform sampler2D uTextureAtlas;
uniform vec3 uSunDir;
uniform vec3 uSkyColor;
uniform vec3 uLightColor;
uniform vec2 uFogDist; 

out vec4 fragColor;

void main() {
    float atlasSize = 8.0;
    float tx = mod(vTexIdx, atlasSize);
    float ty = floor(vTexIdx / atlasSize);
    
    vec2 pixelUV = clamp(vUV, 0.005, 0.995);
    vec2 uv = (vec2(tx, ty) + pixelUV) / atlasSize;
    
    vec4 tex = texture(uTextureAtlas, uv);
    if(tex.a < 0.1) discard;

    vec3 lightDir = normalize(uSunDir);
    float diff = max(0.0, dot(vNormal, lightDir));
    
    float ambientIntensity = 0.3 + max(0.0, lightDir.y) * 0.3;
    vec3 ambient = uSkyColor * ambientIntensity;
    vec3 diffuse = uLightColor * diff * 0.6;
    
    float faceDarkness = 1.0;
    if(abs(vNormal.x) > 0.8) faceDarkness = 0.8;
    if(abs(vNormal.z) > 0.8) faceDarkness = 0.9;
    if(vNormal.y < -0.8) faceDarkness = 0.5;

    vec3 finalColor = tex.rgb * (ambient + diffuse) * faceDarkness;
    
    float fogFactor = clamp((vDist - uFogDist.x) / (uFogDist.y - uFogDist.x), 0.0, 1.0);
    
    fragColor = vec4(mix(finalColor, uSkyColor, fogFactor), 1.0);
}
`;

export const SKY_VERTEX_SHADER = `#version 300 es
void main() {
    vec2 vertices[3] = vec2[3](vec2(-1, -1), vec2(3, -1), vec2(-1, 3));
    gl_Position = vec4(vertices[gl_VertexID], 1.0, 1.0);
}
`;

export const SKY_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform mat4 uInvView;
uniform mat4 uInvProj;
uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uSunDir;

out vec4 fragColor;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i + vec2(0,0)), hash(i + vec2(1,0)), f.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}

float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p *= 2.0;
        a *= 0.5;
    }
    return v;
}

void main() {
    vec2 uv = (gl_FragCoord.xy / uResolution) * 2.0 - 1.0;
    
    // Reconstruct world space ray direction
    vec4 target = uInvProj * vec4(uv, 1.0, 1.0);
    vec3 rayDir = normalize((uInvView * vec4(normalize(target.xyz), 0.0)).xyz);

    vec3 sunDir = normalize(uSunDir);
    float sunVisible = sunDir.y;

    // Beautiful Sky Colors (Light blue to pale white at horizon)
    vec3 skyTop = vec3(0.05, 0.1, 0.2); // Default Night
    vec3 skyBottom = vec3(0.1, 0.15, 0.3);
    
    if (sunVisible > -0.2) {
        float t = clamp((sunVisible + 0.2) / 0.4, 0.0, 1.0);
        // Clean day colors like the requested image
        vec3 dayTop = vec3(0.3, 0.6, 1.0);
        vec3 dayBottom = vec3(0.8, 0.9, 1.0);
        // Warm sunset colors
        vec3 sunsetTop = vec3(0.1, 0.2, 0.5);
        vec3 sunsetBottom = vec3(1.0, 0.5, 0.2);
        
        skyTop = mix(sunsetTop, dayTop, t);
        skyBottom = mix(sunsetBottom, dayBottom, t);
    }
    
    vec3 skyColor = mix(skyBottom, skyTop, clamp(rayDir.y, 0.0, 1.0));

    // Stars at night
    if (sunVisible < 0.1) {
        float starStrength = hash(rayDir.xy + rayDir.z * 100.0);
        if (starStrength > 0.999) {
            float fade = smoothstep(0.1, -0.2, sunVisible) * smoothstep(0.0, 0.1, rayDir.y);
            skyColor += vec3(starStrength) * fade;
        }
    }

    // Sun & Moon
    float sunTheta = dot(rayDir, sunDir);
    float moonTheta = dot(rayDir, -sunDir);
    
    // Sun
    if (sunTheta > 0.99) {
        float sunGlow = smoothstep(0.99, 1.0, sunTheta);
        skyColor = mix(skyColor, vec3(1.0, 1.0, 0.9), sunGlow);
    }
    
    // Moon (Always white)
    if (moonTheta > 0.996) {
        float moonGlow = smoothstep(0.996, 0.999, moonTheta);
        skyColor = mix(skyColor, vec4(1.0, 1.0, 1.0, 1.0).rgb, moonGlow);
    }

    // Procedural Clouds
    if (rayDir.y > 0.0) {
        vec2 cloudUV = (rayDir.xz / (rayDir.y + 0.15)) * 0.4 + uTime * 0.015;
        float c = fbm(cloudUV);
        float cloudMask = smoothstep(0.4, 0.6, c) * smoothstep(0.0, 0.2, rayDir.y);
        
        vec3 cloudColor = vec3(1.0); // Pure white clouds
        // Sunset lighting on clouds
        if (sunVisible > -0.2 && sunVisible < 0.3) {
            float sunsetFactor = 1.0 - abs(sunVisible * 3.33);
            cloudColor = mix(cloudColor, vec3(1.0, 0.6, 0.4), clamp(sunsetFactor, 0.0, 1.0));
        }
        // Darken clouds at night
        cloudColor *= clamp(sunVisible * 2.0 + 0.6, 0.2, 1.0);
        
        skyColor = mix(skyColor, cloudColor, cloudMask * 0.85);
    }

    fragColor = vec4(skyColor, 1.0);
}
`;
