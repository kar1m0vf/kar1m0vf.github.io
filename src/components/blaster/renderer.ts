import type {
  EnemyState,
  GameState,
  GameViewport,
  ImpactState,
  MiniBlasterAssets,
  ProjectileState,
} from './types';

interface RenderOptions {
  reducedEffects: boolean;
}

type Context = CanvasRenderingContext2D;
const full = Math.PI * 2;
const north = -Math.PI / 2;

function ring(ctx: Context, x: number, y: number, r: number, portion = 1): void {
  ctx.beginPath();
  ctx.arc(x, y, r, north, north + full * portion);
  ctx.stroke();
}

/** A sparse, fixed orbital chart. The two side cursors follow actual altitude;
 * there are no moving grids, glow passes or new clocks. */
function drawChart(ctx: Context, width: number, height: number, state: GameState) {
  const cx = width * .5;
  const cy = height * .42;
  const unit = Math.min(width, height);

  ctx.fillStyle = '#080808';
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = .8;
  ctx.strokeStyle = '#1b1b1b';
  ring(ctx, cx, cy, .27 * unit);
  ring(ctx, cx, cy, .51 * unit);
  ctx.beginPath();
  ctx.moveTo(0, height * .68);
  ctx.quadraticCurveTo(cx, height * .07, width, height * .19);
  ctx.moveTo(0, height * .82);
  ctx.bezierCurveTo(cx * .73, height * .87, cx, height * .18, width, height * .05);
  ctx.stroke();

  ctx.strokeStyle = '#363636';
  ctx.beginPath();
  for (const scale of [.19, .81]) {
    for (const altitude of [.19, .48, .77]) {
      const x = width * scale;
      const y = height * altitude;
      ctx.moveTo(x - 2.5, y); ctx.lineTo(x + 2.5, y);
      ctx.moveTo(x, y - 2.5); ctx.lineTo(x, y + 2.5);
    }
  }
  ctx.stroke();

  for (let i = 1; i < 24; i++) {
    const y = Math.round(height * i / 24);
    const major = !(i % 6);
    const length = major ? 7 : 3;
    ctx.fillStyle = major ? '#696969' : '#333';
    ctx.fillRect(0, y, length, 1);
    ctx.fillRect(width - length, y, length, 1);
  }
  const marker = Math.round(state.player.y * height);
  ctx.fillStyle = '#aaa';
  ctx.fillRect(0, marker - 1, 8, 2);
  ctx.fillRect(width - 8, marker - 1, 8, 2);
}

function drawEnemy(ctx: Context, enemy: EnemyState, assets: MiniBlasterAssets, width: number, height: number): void {
  const unit = Math.min(width, height);
  const x = enemy.x * width;
  const y = enemy.y * height;

  // Keep the silhouettes of the actual Pygame sprites. The additional silver
  // cuts survive at phone scale without blurring or replacing the artwork.
  if (enemy.kind === 'boss') {
    const size = unit * .29;
    ctx.drawImage(assets.boss, x - size / 2, y - size / 2, size, size);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#656565';
    ring(ctx, x, y, size * .41);
    ctx.lineWidth = Math.max(1.7, size * .028);
    ctx.strokeStyle = '#eee';
    ring(ctx, x, y, size * .41, enemy.hp / enemy.maxHp);
    ctx.lineWidth = 1;
    ring(ctx, x, y - size * .031, size * .088);
    return;
  }

  const size = unit * .124;
  ctx.drawImage(assets.drone, x - size / 2, y - size / 2, size, size);
  ctx.strokeStyle = '#eee';
  ctx.lineWidth = Math.max(.85, size * .031);
  ctx.beginPath();
  ctx.moveTo(x - .245 * size, y - .04 * size);
  ctx.lineTo(x - .245 * size, y);
  ctx.lineTo(x, y + .25 * size);
  ctx.lineTo(x + .245 * size, y);
  ctx.lineTo(x + .245 * size, y - .04 * size);
  ctx.stroke();
  if (enemy.hp < enemy.maxHp) {
    ctx.fillStyle = '#4d4d4d';
    ctx.fillRect(x - .3 * size, y - .51 * size, .6 * size, 2);
    ctx.fillStyle = '#ddd';
    ctx.fillRect(x - .3 * size, y - .51 * size, .6 * size * enemy.hp / enemy.maxHp, 2);
  }
}

function drawProjectile(ctx: Context, shot: ProjectileState, width: number, height: number): void {
  const x = shot.x * width;
  const y = shot.y * height;
  const unit = Math.min(width, height);

  // A bright dash going up; a dark, hollow chevron going down.
  if (shot.owner === 'player') {
    const w = Math.max(1.65, .006 * unit);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - w / 2, y - unit * .019, w, unit * .038);
  } else {
    const r = Math.max(3, .012 * unit);
    ctx.strokeStyle = '#e5e5e5';
    ctx.fillStyle = '#080808';
    ctx.lineWidth = Math.max(1.1, .0042 * unit);
    ctx.beginPath();
    ctx.moveTo(x - r, y - r);
    ctx.lineTo(x + r, y - r);
    ctx.lineTo(x, y + r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawImpact(ctx: Context, impact: ImpactState, image: HTMLImageElement, width: number, height: number): void {
  const x = impact.x * width;
  const y = impact.y * height;
  const t = Math.min(1, impact.ageMs / impact.durationMs);
  const size = Math.min(width, height) * impact.size * (.65 + 1.2 * t);
  const w = image.naturalWidth / 2;
  const h = image.naturalHeight / 2;
  ctx.globalAlpha = 1 - t;
  ctx.drawImage(image, impact.kind === 'cyan' ? 0 : w, h, w, h, x - size / 2, y - size / 2, size, size);
  ctx.strokeStyle = '#dfdfdf';
  ctx.lineWidth = 1;
  ring(ctx, x, y, size * .45);
  ctx.globalAlpha = 1;
}

function drawPlayer(ctx: Context, state: GameState, image: HTMLImageElement, width: number, height: number): void {
  const size = Math.min(width, height) * .19;
  const x = state.player.x * width;
  const y = state.player.y * height;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);

  // The full ring and its shrinking outer arc mark the invulnerable interval.
  if (state.player.invulnerableMs > 0) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ring(ctx, x, y, size * .35);
    ring(ctx, x, y, size * .43, state.player.invulnerableMs / 850);
  }
}

export function renderGame(
  canvas: HTMLCanvasElement,
  viewport: GameViewport,
  state: GameState,
  assets: MiniBlasterAssets,
  options: RenderOptions,
): void {
  const ctx = canvas.getContext('2d');
  const { dpr, width, height } = viewport;
  if (!ctx || width <= 0 || height <= 0) return;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  drawChart(ctx, width, height, state);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, assets, width, height);
  for (const shot of state.projectiles) drawProjectile(ctx, shot, width, height);
  if (!options.reducedEffects) {
    for (const impact of state.impacts) {
      if (state.result === 'failed' && impact.x === state.player.x && impact.y === state.player.y) continue;
      drawImpact(ctx, impact, assets.effects, width, height);
    }
  }
  if (state.result !== 'failed') drawPlayer(ctx, state, assets.player, width, height);
}
