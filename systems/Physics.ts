
import { World } from '../world/World';
import { Camera } from '../engine/Camera';
import { WALK_SPEED, RUN_SPEED, GRAVITY, JUMP_FORCE } from '../constants';

export class Physics {
  private velocity: [number, number, number] = [0, 0, 0];
  private isGrounded: boolean = false;
  private fallDistance: number = 0;

  constructor(private world: World) {}

  public isPlayerGrounded() {
    return this.isGrounded;
  }

  public updatePlayer(camera: Camera, moveInput: {x: number, z: number}, jump: boolean, run: boolean, dt: number): number {
    const speed = run ? RUN_SPEED : WALK_SPEED;
    
    // Horizontal Movement
    const yaw = camera.rotation[1];
    const dx = (moveInput.x * Math.cos(yaw) + moveInput.z * Math.sin(yaw)) * speed;
    const dz = (-moveInput.x * Math.sin(yaw) + moveInput.z * Math.cos(yaw)) * speed;

    // Gravity and Fall Distance Tracking
    const prevY = camera.position[1];
    this.velocity[1] += GRAVITY * dt;
    
    if (jump && this.isGrounded) {
      this.velocity[1] = JUMP_FORCE;
      this.isGrounded = false;
    }

    // Apply Velocity
    const nextPos: [number, number, number] = [
      camera.position[0] + dx * dt,
      camera.position[1] + this.velocity[1] * dt,
      camera.position[2] + dz * dt
    ];

    // Simple AABB Collision
    let damage = 0;
    const playerWidth = 0.3;
    const playerHeight = 1.8;
    
    // Y-collision (Floor)
    const floorY = this.world.getBlock(nextPos[0], nextPos[1] - playerHeight, nextPos[2]);
    if (floorY !== 0 && this.velocity[1] <= 0) {
      // Impact logic for fall damage
      if (this.fallDistance > 3.5) {
          damage = Math.floor((this.fallDistance - 3) * 5);
      }
      
      nextPos[1] = Math.ceil(nextPos[1] - playerHeight) + playerHeight;
      this.velocity[1] = 0;
      this.isGrounded = true;
      this.fallDistance = 0;
    } else {
        if (this.velocity[1] < 0) {
            this.fallDistance += Math.abs(nextPos[1] - prevY);
        } else {
            this.fallDistance = 0;
        }
    }

    // Basic wall collision
    const wallX = this.world.getBlock(nextPos[0] + (dx > 0 ? playerWidth : -playerWidth), camera.position[1], camera.position[2]);
    if (wallX !== 0) nextPos[0] = camera.position[0];

    const wallZ = this.world.getBlock(camera.position[0], camera.position[1], nextPos[2] + (dz > 0 ? playerWidth : -playerWidth));
    if (wallZ !== 0) nextPos[2] = camera.position[2];

    camera.position = nextPos;
    return damage;
  }
}
