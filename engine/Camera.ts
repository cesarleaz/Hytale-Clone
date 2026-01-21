
export class Camera {
  public position: [number, number, number] = [0, 0, 0];
  public rotation: [number, number] = [0, 0]; // pitch, yaw
  private projectionMatrix: Float32Array = new Float32Array(16);

  constructor(private fov: number, private aspect: number) {
    this.updateProjection();
  }

  public updateAspect(aspect: number) {
    this.aspect = aspect;
    this.updateProjection();
  }

  private updateProjection() {
    this.projectionMatrix = this.createPerspective(this.fov * Math.PI / 180, this.aspect, 0.1, 1000.0);
  }

  private createPerspective(fov: number, aspect: number, near: number, far: number): Float32Array {
    const f = 1.0 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }

  public rotate(dx: number, dy: number) {
    this.rotation[1] -= dx * 0.002;
    this.rotation[0] = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.rotation[0] - dy * 0.002));
  }

  public getViewMatrix(): Float32Array {
    const pitch = this.rotation[0];
    const yaw = this.rotation[1];
    
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    const right = [cosY, 0, -sinY];
    const up = [sinY * sinP, cosP, cosY * sinP];
    const forward = [sinY * cosP, -sinP, cosY * cosP];

    const pos = this.position;
    
    return new Float32Array([
      right[0], up[0], forward[0], 0,
      right[1], up[1], forward[1], 0,
      right[2], up[2], forward[2], 0,
      -(right[0] * pos[0] + right[1] * pos[1] + right[2] * pos[2]),
      -(up[0] * pos[0] + up[1] * pos[1] + up[2] * pos[2]),
      -(forward[0] * pos[0] + forward[1] * pos[1] + forward[2] * pos[2]),
      1
    ]);
  }

  public getProjectionMatrix(): Float32Array {
    return this.projectionMatrix;
  }
}
