
import { Camera } from './Camera';
import { World } from '../world/World';
import { VOXEL_VERTEX_SHADER, VOXEL_FRAGMENT_SHADER, SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER } from './Shaders';
import { CHUNK_SIZE } from '../constants';

// Helper for matrix inversion
function invertMatrix(m: Float32Array): Float32Array {
  const out = new Float32Array(16);
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return out;
  det = 1.0 / det;

  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;

  return out;
}

export class Renderer {
  private program: WebGLProgram;
  private skyProgram: WebGLProgram;
  
  private uView: WebGLUniformLocation;
  private uProj: WebGLUniformLocation;
  private uTime: WebGLUniformLocation;
  private uSunDir: WebGLUniformLocation;
  private uFogDist: WebGLUniformLocation;
  private uSkyColor: WebGLUniformLocation;
  private uLightColor: WebGLUniformLocation;
  private uTextureAtlas: WebGLUniformLocation;

  private uSkyInvView: WebGLUniformLocation;
  private uSkyInvProj: WebGLUniformLocation;
  private uSkyTime: WebGLUniformLocation;
  private uSkySunDir: WebGLUniformLocation;
  private uSkyResolution: WebGLUniformLocation;

  private textureAtlas: WebGLTexture;
  private time: number = 0;
  private skyVAO: WebGLVertexArrayObject;
  private beautifulSky: boolean;
  private brightness: number;
  private dayDuration: number;
  private nightDuration: number;

  constructor(
    private gl: WebGL2RenderingContext, 
    private camera: Camera, 
    private renderDistance: number, 
    beautifulSky: boolean,
    brightness: number,
    dayDuration: number,
    nightDuration: number
  ) {
    this.beautifulSky = beautifulSky;
    this.brightness = brightness;
    this.dayDuration = dayDuration;
    this.nightDuration = nightDuration;
    
    this.program = this.createProgram(VOXEL_VERTEX_SHADER, VOXEL_FRAGMENT_SHADER);
    this.uView = this.gl.getUniformLocation(this.program, 'uView')!;
    this.uProj = this.gl.getUniformLocation(this.program, 'uProj')!;
    this.uTime = this.gl.getUniformLocation(this.program, 'uTime')!;
    this.uSunDir = this.gl.getUniformLocation(this.program, 'uSunDir')!;
    this.uFogDist = this.gl.getUniformLocation(this.program, 'uFogDist')!;
    this.uSkyColor = this.gl.getUniformLocation(this.program, 'uSkyColor')!;
    this.uLightColor = this.gl.getUniformLocation(this.program, 'uLightColor')!;
    this.uTextureAtlas = this.gl.getUniformLocation(this.program, 'uTextureAtlas')!;

    this.skyProgram = this.createProgram(SKY_VERTEX_SHADER, SKY_FRAGMENT_SHADER);
    this.uSkyInvView = this.gl.getUniformLocation(this.skyProgram, 'uInvView')!;
    this.uSkyInvProj = this.gl.getUniformLocation(this.skyProgram, 'uInvProj')!;
    this.uSkyTime = this.gl.getUniformLocation(this.skyProgram, 'uTime')!;
    this.uSkySunDir = this.gl.getUniformLocation(this.skyProgram, 'uSunDir')!;
    this.uSkyResolution = this.gl.getUniformLocation(this.skyProgram, 'uResolution')!;

    this.textureAtlas = this.createTextureAtlas();
    this.skyVAO = this.gl.createVertexArray()!;
    this.gl.bindVertexArray(this.skyVAO);
    this.gl.bindVertexArray(null);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
  }

  private createShader(type: number, source: string): WebGLShader {
    const shader = this.gl.createShader(type)!;
    this.gl.shaderSource(shader, source);
    this.gl.compileShader(shader);
    if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
      console.error(this.gl.getShaderInfoLog(shader));
      throw new Error("Shader compilation failed");
    }
    return shader;
  }

  private createProgram(vsSource: string, fsSource: string): WebGLProgram {
    const vs = this.createShader(this.gl.VERTEX_SHADER, vsSource);
    const fs = this.createShader(this.gl.FRAGMENT_SHADER, fsSource);
    const program = this.gl.createProgram()!;
    this.gl.attachShader(program, vs);
    this.gl.attachShader(program, fs);
    this.gl.linkProgram(program);
    return program;
  }

  private createTextureAtlas(): WebGLTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 128;
    const ctx = canvas.getContext('2d', { alpha: false })!;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const colors = [
      '#79c05a', '#775533', '#8b5a2b', '#888888', '#6b4423', '#5d3a1e', '#2d4c1e', '#222222', 
      '#3366ff', '#e3d4a1', '#ccf2ff', '#4ee2ec', '#1a1a1a'
    ];
    colors.forEach((color, i) => {
      const x = (i % 8) * 16; const y = Math.floor(i / 8) * 16;
      ctx.fillStyle = color; ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = 'rgba(0,0,0,0.1)';
      for(let j=0; j<8; j++) ctx.fillRect(x + Math.random()*16, y + Math.random()*16, 2, 2);
      ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, 16, 16);
    });
    const tex = this.gl.createTexture()!;
    this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
    this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGB, this.gl.RGB, this.gl.UNSIGNED_BYTE, canvas);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.NEAREST);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.NEAREST);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
    this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
    return tex;
  }

  public updateTime(dt: number) {
    this.time += dt;
  }

  public updateBeautifulSky(val: boolean) {
    this.beautifulSky = val;
  }

  public updateBrightness(val: number) {
    this.brightness = val;
  }

  private getSkyState() {
    const cycleTotal = this.dayDuration + this.nightDuration;
    const currentTime = this.time % cycleTotal;
    
    // Smooth transition between day and night phases
    const transitionWidth = Math.min(this.dayDuration, this.nightDuration, 120) * 0.2;
    
    let t = 0; // 1 = fully day, 0 = fully night
    if (currentTime < transitionWidth) {
      // Sunrise
      t = currentTime / transitionWidth;
    } else if (currentTime < this.dayDuration - transitionWidth) {
      // Day
      t = 1.0;
    } else if (currentTime < this.dayDuration + transitionWidth) {
      // Sunset
      t = 1.0 - (currentTime - (this.dayDuration - transitionWidth)) / (transitionWidth * 2);
    } else if (currentTime < cycleTotal - transitionWidth) {
      // Night
      t = 0.0;
    } else {
      // Final Sunrise step
      t = (currentTime - (cycleTotal - transitionWidth)) / transitionWidth;
    }

    // Sigmoid-like smoothing for t
    const smoothT = (1 - Math.cos(t * Math.PI)) / 2;
    const sunAngle = (currentTime / cycleTotal) * Math.PI * 2;
    const sunDir = [Math.cos(sunAngle), Math.sin(sunAngle), 0.2];

    const daySky = [0.4, 0.7, 1.0];
    const nightSky = [0.02, 0.02, 0.06];
    const sky = [
      nightSky[0] + (daySky[0] - nightSky[0]) * smoothT,
      nightSky[1] + (daySky[1] - nightSky[1]) * smoothT,
      nightSky[2] + (daySky[2] - nightSky[2]) * smoothT
    ];

    const dayLight = [1.0, 1.0, 0.9];
    const nightLight = [0.05, 0.05, 0.15];
    let light = [
      nightLight[0] + (dayLight[0] - nightLight[0]) * smoothT,
      nightLight[1] + (dayLight[1] - nightLight[1]) * smoothT,
      nightLight[2] + (dayLight[2] - nightLight[2]) * smoothT
    ];

    // Apply brightness setting floor
    const minL = this.brightness * 0.4;
    light = [Math.max(light[0], minL), Math.max(light[1], minL), Math.max(light[2], minL)];

    return { sky, light, sunDir, sunVisible: Math.sin(sunAngle) };
  }

  public clear() {
    const state = this.getSkyState();
    this.gl.clearColor(state.sky[0], state.sky[1], state.sky[2], 1.0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT);
    if (this.beautifulSky) this.renderSky(state);
  }

  private renderSky(state: any) {
    this.gl.useProgram(this.skyProgram);
    this.gl.depthMask(false);
    this.gl.disable(this.gl.DEPTH_TEST);

    const proj = this.camera.getProjectionMatrix();
    const view = new Float32Array(this.camera.getViewMatrix());
    // Remove translation so sky is infinity
    view[12] = 0; view[13] = 0; view[14] = 0;

    const invProj = invertMatrix(proj);
    const invView = invertMatrix(view);

    this.gl.uniformMatrix4fv(this.uSkyInvProj, false, invProj);
    this.gl.uniformMatrix4fv(this.uSkyInvView, false, invView);
    this.gl.uniform1f(this.uSkyTime, this.time);
    this.gl.uniform3f(this.uSkySunDir, state.sunDir[0], state.sunDir[1], state.sunDir[2]);
    this.gl.uniform2f(this.uSkyResolution, this.gl.canvas.width, this.gl.canvas.height);

    this.gl.bindVertexArray(this.skyVAO);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    this.gl.bindVertexArray(null);

    this.gl.enable(this.gl.DEPTH_TEST);
    this.gl.depthMask(true);
  }

  public renderWorld(world: World) {
    this.gl.useProgram(this.program);
    const state = this.getSkyState();
    this.gl.uniformMatrix4fv(this.uProj, false, this.camera.getProjectionMatrix());
    this.gl.uniformMatrix4fv(this.uView, false, this.camera.getViewMatrix());
    this.gl.uniform1f(this.uTime, this.time);
    this.gl.uniform3f(this.uSunDir, state.sunDir[0], state.sunDir[1], state.sunDir[2]);
    this.gl.uniform3f(this.uSkyColor, state.sky[0], state.sky[1], state.sky[2]);
    this.gl.uniform3f(this.uLightColor, state.light[0], state.light[1], state.light[2]);
    const fogStart = (this.renderDistance - 1) * CHUNK_SIZE;
    const fogEnd = this.renderDistance * CHUNK_SIZE;
    this.gl.uniform2f(this.uFogDist, fogStart, fogEnd);
    this.gl.activeTexture(this.gl.TEXTURE0);
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.textureAtlas);
    this.gl.uniform1i(this.uTextureAtlas, 0);
    const chunks = world.getChunksToRender();
    for (const chunk of chunks) {
      if (!chunk.mesh) continue;
      this.gl.bindVertexArray(chunk.mesh.vao);
      this.gl.drawArrays(this.gl.TRIANGLES, 0, chunk.mesh.count);
    }
  }

  public dispose() {
    this.gl.deleteProgram(this.program);
    this.gl.deleteProgram(this.skyProgram);
    this.gl.deleteTexture(this.textureAtlas);
    this.gl.deleteVertexArray(this.skyVAO);
  }
}
