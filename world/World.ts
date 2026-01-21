import { CHUNK_SIZE, CHUNK_HEIGHT } from '../constants';
import { Chunk } from './Chunk';

export class World {
  private chunks: Map<string, Chunk> = new Map();
  private worker: Worker;

  constructor(private gl: WebGL2RenderingContext, private renderDistance: number, private seed: number) {
    this.worker = this.createWorker();
    this.worker.onmessage = (e) => this.handleWorkerMessage(e);
  }

  private createWorker(): Worker {
    const workerCode = `
      self.onmessage = function(e) {
        const { type, data } = e.data;
        if (type === 'mesh') {
          const { voxels, neighbors, chunkX, chunkZ } = data;
          const { positions, uvs, normals, texIndices } = generateMesh(voxels, neighbors, chunkX, chunkZ);
          self.postMessage({
            type: 'meshResult',
            data: { chunkX, chunkZ, positions, uvs, normals, texIndices }
          }, [positions.buffer, uvs.buffer, normals.buffer, texIndices.buffer]);
        }
      };

      function generateMesh(voxels, neighbors, cx, cz) {
        const CHUNK_SIZE = 16;
        const CHUNK_HEIGHT = 128;
        
        const positions = [];
        const uvs = [];
        const normals = [];
        const texIndices = [];

        const faces = [
          { dir: [0, 1, 0], norm: [0,1,0] }, // Top
          { dir: [0, -1, 0], norm: [0,-1,0] }, // Bottom
          { dir: [0, 0, 1], norm: [0,0,1] }, // Front
          { dir: [0, 0, -1], norm: [0,0,-1] }, // Back
          { dir: [1, 0, 0], norm: [1,0,0] }, // Right
          { dir: [-1, 0, 0], norm: [-1,0,0] }, // Left
        ];

        function getVoxel(x, y, z) {
          if (y < 0 || y >= CHUNK_HEIGHT) return 0;
          
          if (x >= 0 && x < CHUNK_SIZE && z >= 0 && z < CHUNK_SIZE) {
            return voxels[y * CHUNK_SIZE * CHUNK_SIZE + z * CHUNK_SIZE + x];
          }
          
          // Check neighbors
          let nx = x, nz = z;
          let neighborKey = "";
          if (x < 0) { nx = CHUNK_SIZE - 1; neighborKey = "-1,0"; }
          else if (x >= CHUNK_SIZE) { nx = 0; neighborKey = "1,0"; }
          else if (z < 0) { nz = CHUNK_SIZE - 1; neighborKey = "0,-1"; }
          else if (z >= CHUNK_SIZE) { nz = 0; neighborKey = "0,1"; }
          
          const neighborVoxels = neighbors[neighborKey];
          if (!neighborVoxels) return 0; // Assume air if neighbor not loaded
          
          return neighborVoxels[y * CHUNK_SIZE * CHUNK_SIZE + nz * CHUNK_SIZE + nx];
        }

        const isTransparent = (block) => {
          return block === 0 || block === 7 || block === 9; // Air, Water, Glass
        };

        const getTexIndex = (block, faceIdx) => {
           if (block === 1) return faceIdx === 0 ? 0 : (faceIdx === 1 ? 2 : 1); // Grass: Top(0), Bottom(2), Sides(1)
           if (block === 2) return 2; // Dirt
           if (block === 3) return 3; // Stone
           if (block === 4) return faceIdx < 2 ? 4 : 5; // Wood: Top/Bottom(4), Sides(5)
           if (block === 5) return 6; // Leaves
           if (block === 6) return 7; // Bedrock
           if (block === 7) return 8; // Water
           if (block === 8) return 9; // Sand
           if (block === 9) return 10; // Glass
           if (block === 10) return 11; // Diamond
           if (block === 11) return 12; // Coal
           return 0;
        };

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
          for (let z = 0; z < CHUNK_SIZE; z++) {
            for (let x = 0; x < CHUNK_SIZE; x++) {
              const block = voxels[y * CHUNK_SIZE * CHUNK_SIZE + z * CHUNK_SIZE + x];
              if (block === 0) continue;

              for (let f = 0; f < 6; f++) {
                const face = faces[f];
                const nx = x + face.dir[0];
                const ny = y + face.dir[1];
                const nz = z + face.dir[2];
                
                const neighborBlock = getVoxel(nx, ny, nz);
                
                // FACE CULLING: Only render face if neighbor is transparent
                if (isTransparent(neighborBlock)) {
                  let p = [];
                  const x0 = x + cx * CHUNK_SIZE;
                  const y0 = y;
                  const z0 = z + cz * CHUNK_SIZE;
                  const x1 = x0 + 1;
                  const y1 = y0 + 1;
                  const z1 = z0 + 1;

                  if(f === 0) p = [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]];
                  else if(f === 1) p = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
                  else if(f === 2) p = [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
                  else if(f === 3) p = [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]];
                  else if(f === 4) p = [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]];
                  else if(f === 5) p = [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]];

                  const indices = [0, 1, 2, 0, 2, 3];
                  const texIdx = getTexIndex(block, f);
                  
                  for(let i of indices) {
                    positions.push(p[i][0], p[i][1], p[i][2]);
                    normals.push(...face.norm);
                    texIndices.push(texIdx);
                  }
                  // UVs for the quad: (0,0), (0,1), (1,1), (1,0)
                  uvs.push(0,0, 0,1, 1,1, 0,0, 1,1, 1,0);
                }
              }
            }
          }
        }

        return {
          positions: new Float32Array(positions),
          uvs: new Float32Array(uvs),
          normals: new Float32Array(normals),
          texIndices: new Float32Array(texIndices)
        };
      }
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    return new Worker(URL.createObjectURL(blob));
  }

  private handleWorkerMessage(e: MessageEvent) {
    const { type, data } = e.data;
    if (type === 'meshResult') {
      const { chunkX, chunkZ, positions, uvs, normals, texIndices } = data;
      const key = `${chunkX},${chunkZ}`;
      const chunk = this.chunks.get(key);
      if (chunk) {
        chunk.setMesh(this.gl, { positions, uvs, normals, texIndices });
      }
    }
  }

  public update(playerPosition: [number, number, number]) {
    const px = Math.floor(playerPosition[0] / CHUNK_SIZE);
    const pz = Math.floor(playerPosition[2] / CHUNK_SIZE);

    const neededKeys = new Set<string>();

    for (let x = px - this.renderDistance; x <= px + this.renderDistance; x++) {
      for (let z = pz - this.renderDistance; z <= pz + this.renderDistance; z++) {
        const key = `${x},${z}`;
        neededKeys.add(key);
        if (!this.chunks.has(key)) {
          const chunk = new Chunk(x, z, this.seed);
          this.chunks.set(key, chunk);
        }
      }
    }

    // Remesh if needed (e.g. neighbors changed)
    for (const [key, chunk] of this.chunks.entries()) {
      if (!chunk.meshRequested) {
        const neighbors: Record<string, Uint8Array> = {};
        const nCoords = [[-1,0],[1,0],[0,-1],[0,1]];
        let allNeighborsLoaded = true;
        for (const [nx, nz] of nCoords) {
          const nKey = `${chunk.x + nx},${chunk.z + nz}`;
          const nChunk = this.chunks.get(nKey);
          if (nChunk) {
            neighbors[`${nx},${nz}`] = nChunk.voxels;
          } else {
            allNeighborsLoaded = false;
          }
        }

        if (allNeighborsLoaded) {
          chunk.meshRequested = true;
          this.worker.postMessage({
            type: 'mesh',
            data: { voxels: chunk.voxels, neighbors, chunkX: chunk.x, chunkZ: chunk.z }
          });
        }
      }
    }

    // Unload far chunks
    for (const [key, chunk] of this.chunks.entries()) {
      if (!neededKeys.has(key)) {
        chunk.dispose(this.gl);
        this.chunks.delete(key);
      }
    }
  }

  public getBlock(x: number, y: number, z: number): number {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const chunk = this.chunks.get(`${cx},${cz}`);
    if (!chunk) return 0;
    
    let lx = Math.floor(x % CHUNK_SIZE);
    if (lx < 0) lx += CHUNK_SIZE;
    let lz = Math.floor(z % CHUNK_SIZE);
    if (lz < 0) lz += CHUNK_SIZE;
    const ly = Math.floor(y);
    
    if (ly < 0 || ly >= CHUNK_HEIGHT) return 0;
    return chunk.voxels[ly * CHUNK_SIZE * CHUNK_SIZE + lz * CHUNK_SIZE + lx];
  }

  public getChunksToRender() {
    return Array.from(this.chunks.values());
  }

  public getLoadedChunkKeys(): string[] {
    return Array.from(this.chunks.keys());
  }

  public dispose() {
    this.worker.terminate();
    for (const chunk of this.chunks.values()) {
      chunk.dispose(this.gl);
    }
  }
}