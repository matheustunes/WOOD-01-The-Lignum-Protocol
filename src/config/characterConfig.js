export const MOVEMENT = Object.freeze({
  acceleration: 2100, braking: 3600, drag: 2400, maxFall: 850,
  coyoteTime: 100, jumpBuffer: 120, jumpCut: .5, jumpCutLimit: -180,
  dashSpeed: 620, dashDuration: 150, dashCooldown: 650,
  slideSpeed: 420, crawlSpeed: 180, slideDuration: 450, slideHeight: 38,
  wallSlideSpeed: 110, wallJumpSpeed: 360, wallJumpLock: 140,
  landDuration: 160, startRunDuration: 110, brakeDuration: 120,
});

// Os três golpes usam os seis frames reais existentes; artes próprias estão pendentes.
export const COMBO_STEPS = Object.freeze([
  { state: 'ATTACK_1', duration: 250, chainOpen: 100, damage: 20, reach: 56, activeFrames: [2, 3] },
  { state: 'ATTACK_2', duration: 280, chainOpen: 100, damage: 24, reach: 60, activeFrames: [2, 3] },
  { state: 'ATTACK_3', duration: 360, chainOpen: 140, damage: 32, reach: 66, activeFrames: [2, 3] },
]);
export const COMBO = Object.freeze({ chainGrace: 140, firstCooldown: 430, finisherCooldown: 260 });
