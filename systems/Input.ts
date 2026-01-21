
import { ControlBindings } from '../types';

export class InputManager {
  private keys: Set<string> = new Set();
  private mouseDelta = { x: 0, y: 0 };
  private bindings: ControlBindings;

  constructor(
    private canvas: HTMLCanvasElement, 
    private onEsc: () => void, 
    private onMap: () => void,
    private onInventory: () => void,
    private onChat: () => void,
    private onDebug: () => void,
    initialBindings: ControlBindings
  ) {
    this.bindings = initialBindings;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousemove', this.handleMouseMove);
  }

  public updateBindings(newBindings: ControlBindings) {
    this.bindings = newBindings;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;

    if (e.code === this.bindings.pause) this.onEsc();
    if (e.code === this.bindings.map) this.onMap();
    if (e.code === this.bindings.inventory) this.onInventory();
    if (e.code === this.bindings.chat) this.onChat();
    if (e.code === this.bindings.debug) this.onDebug();
    
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (document.pointerLockElement === this.canvas) {
      this.mouseDelta.x += e.movementX;
      this.mouseDelta.y += e.movementY;
    }
  };

  public getMouseMovement() {
    const delta = { ...this.mouseDelta };
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    return delta;
  }

  public getMoveInput() {
    const input = { x: 0, z: 0 };
    if (this.keys.has(this.bindings.forward)) input.z -= 1; 
    if (this.keys.has(this.bindings.backward)) input.z += 1;
    if (this.keys.has(this.bindings.left)) input.x -= 1;
    if (this.keys.has(this.bindings.right)) input.x += 1;
    return input;
  }

  public isKeyHeld(codeKey: keyof ControlBindings) {
    return this.keys.has(this.bindings[codeKey]);
  }

  public dispose() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
  }
}
