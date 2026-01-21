
import { CHUNK_SIZE, CHUNK_HEIGHT } from '../constants';
import { BlockType } from '../types';

export class Chunk {
  public voxels: Uint8Array;
  public mesh: { vao: WebGLVertexArrayObject; count: number } | null = null;
  public meshRequested: boolean = false;
  private buffers: WebGLBuffer[] = [];

  constructor(public x: number, public z: number, seed: number) {
    this.voxels = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);
    this.generateTerrain(seed);
  }

  private generateTerrain(seed: number) {
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const wx = this.x * CHUNK_SIZE + x;
        const wz = this.z * CHUNK_SIZE + z;
        
        const h = Math.floor(
          64 + 
          Math.sin(wx * 0.05 + seed) * 10 + 
          Math.cos(wz * 0.05 + seed) * 10 +
          Math.sin(wx * 0.1 + wz * 0.1) * 5
        );

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          let block = BlockType.AIR;
          if (y === 0) block = BlockType.BEDROCK;
          else if (y < h - 3) block = BlockType.STONE;
          else if (y < h) block = BlockType.DIRT;
          else if (y === h) block = BlockType.GRASS;
          
          this.voxels[y * CHUNK_SIZE * CHUNK_SIZE + z * CHUNK_SIZE + x] = block;
        }
      }
    }
  }

  public setMesh(gl: WebGL2RenderingContext, data: { positions: Float32Array; uvs: Float32Array; normals: Float32Array; texIndices: Float32Array }) {
    if (this.mesh) this.dispose(gl);

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);

    const createBuffer = (loc: number, arr: Float32Array, size: number) => {
      const buf = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      this.buffers.push(buf);
    };

    createBuffer(0, data.positions, 3);
    createBuffer(1, data.uvs, 2);
    createBuffer(2, data.normals, 3);
    createBuffer(3, data.texIndices, 1);

    this.mesh = { vao, count: data.positions.length / 3 };
    gl.bindVertexArray(null);
  }

  public dispose(gl: WebGL2RenderingContext) {
    if (this.mesh) {
      gl.deleteVertexArray(this.mesh.vao);
      this.buffers.forEach(b => gl.deleteBuffer(b));
      this.buffers = [];
      this.mesh = null;
    }
    this.meshRequested = false;
  }
}
