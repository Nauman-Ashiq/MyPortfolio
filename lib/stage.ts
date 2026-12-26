/** Shared, non-React state for things that change every frame. */
export const stage = {
  holding: false,
  ready: false,
  /** True once the opening rebuild has finished. */
  built: false,
  /** 1 is fully shattered, 0 is fully built. Springs past 0 slightly on the way back. */
  break: 1,
  velocity: 0,
  /** 1 while the real photo is fully shown, so the glow can stay off it. */
  photo: 0,
  /** 0 to 1 while the paper plane flies off after a message is sent. */
  launch: 0,
  pointer: { x: 0, y: 0, active: false },
};

export function setHolding(holding: boolean) {
  stage.holding = holding;
}

export function setReady() {
  stage.ready = true;
}

export function setPointer(x: number, y: number, active: boolean) {
  stage.pointer.x = x;
  stage.pointer.y = y;
  stage.pointer.active = active;
}

/** Damped spring, stepped in small slices so a slow frame cannot make it unstable. */
export function stepBreak(seconds: number) {
  const target = stage.holding || !stage.ready ? 1 : 0;
  const stiffness = target ? 46 : 30;
  const damping = target ? 11 : 7.5;
  let left = Math.min(seconds, 0.1);
  while (left > 0) {
    const dt = Math.min(left, 1 / 120);
    stage.velocity += ((target - stage.break) * stiffness - stage.velocity * damping) * dt;
    stage.break += stage.velocity * dt;
    left -= dt;
  }
  if (stage.ready && !stage.built && Math.abs(stage.break) < 0.02) {
    stage.built = true;
    document.documentElement.dataset.built = "true";
  }
}
