import { describe, it, expect, beforeAll } from 'vitest';
import { PhysicsWorld } from '../src/physics/PhysicsWorld';
import { Game } from '../src/core/Game';
import { LEVEL_1 } from '../src/levels/LevelLoader';
import { validateLevel } from '../src/levels/LevelValidator';
import { canTransition } from '../src/core/GameState';
 
beforeAll(async () => { await PhysicsWorld.init(); });
const run = (g: Game, s: number) => { for (let i = 0; i < s * 60; i++) g.tick(1 / 60); };
const pull = (g: Game, id: string) => { expect(g.beginPull(id)).toBe(true); g.dragPin(id, 99); run(g, 1); };
 
describe('physics', () => {
  it('initializes a world', () => { const p = new PhysicsWorld(); expect(p.world.gravity.y).toBeLessThan(0); p.dispose(); });
  it('balls fall under gravity', () => { const p = new PhysicsWorld(); const b = p.addBall(0, 3, 0.25); for (let i = 0; i < 30; i++) p.update(1 / 60); expect(b.translation().y).toBeLessThan(2.5); p.dispose(); });
  it('ball collides with floor and does not tunnel', () => {
    const p = new PhysicsWorld(); p.addStatic(0, 0, 3, 0.06); const b = p.addBall(0, 4, 0.25);
    for (let i = 0; i < 300; i++) p.update(1 / 60);
    expect(b.translation().y).toBeGreaterThan(0.25); expect(b.translation().y).toBeLessThan(0.45); p.dispose();
  });
  it('balls collide with each other', () => {
    const p = new PhysicsWorld(); p.addStatic(0, 0, 3, 0.06); const a = p.addBall(0, 1, 0.25), b = p.addBall(0.01, 2, 0.25);
    for (let i = 0; i < 400; i++) p.update(1 / 60);
    const d = Math.hypot(a.translation().x - b.translation().x, a.translation().y - b.translation().y); expect(d).toBeGreaterThan(0.45); p.dispose();
  });
});
describe('level', () => {
  it('is valid', () => expect(validateLevel(LEVEL_1)).toEqual([]));
  it('creates balls and pins', () => { const g = new Game(LEVEL_1); expect(g.balls.length).toBe(5); expect(g.pins.length).toBe(3); });
  it('balls rest on pins until pulled', () => { const g = new Game(LEVEL_1); run(g, 3); expect(g.balls[0].body.translation().y).toBeGreaterThan(1.7); });
});
describe('pins', () => {
  it('selection: unknown/removed/second pin rejected', () => {
    const g = new Game(LEVEL_1); expect(g.beginPull('zzz')).toBe(false); expect(g.beginPull('a')).toBe(true); expect(g.beginPull('b')).toBe(false);
  });
  it('partial pull stays put (no spring-back that could crush a ball), is not removed, and can be continued', () => {
    const g = new Game(LEVEL_1); g.beginPull('a'); g.dragPin('a', 1); run(g, 1); g.releasePin('a'); run(g, 1);
    const p = g.pinSys.get('a')!; expect(p.removed).toBe(false); expect(p.disp).toBeGreaterThan(0.9); expect(g.moves).toBe(0);
    expect(g.beginPull('a')).toBe(true); g.dragPin('a', 99); run(g, 1); expect(p.removed).toBe(true); expect(g.moves).toBe(1); expect(g.clean).toBe(false);
  });
  it('full pull removes pin, counts a move, cannot be re-pulled', () => {
    const g = new Game(LEVEL_1); pull(g, 'a'); expect(g.pinSys.get('a')!.removed).toBe(true); expect(g.moves).toBe(1); expect(g.beginPull('a')).toBe(false);
  });
  it('dragging is clamped to the pin axis travel', () => { const g = new Game(LEVEL_1); g.beginPull('a'); g.dragPin('a', -5); expect(g.pinSys.get('a')!.target).toBe(0); });
});
describe('win / fail', () => {
  it('solves: pull a then b -> won with 3 blue collected', () => {
    const g = new Game(LEVEL_1); run(g, 2); pull(g, 'a'); run(g, 6); expect(g.state).toBe('playing'); pull(g, 'b'); run(g, 6);
    expect(g.collectedBlue).toBe(3); expect(g.state).toBe('won'); expect(g.moves).toBe(2);
  });
  it('no false completion before pulling pins', () => { const g = new Game(LEVEL_1); run(g, 5); expect(g.state).toBe('playing'); expect(g.collectedBlue).toBe(0); });
  it('pulling the red pin fails the level', () => { const g = new Game(LEVEL_1); pull(g, 'c'); run(g, 5); expect(g.state).toBe('failed'); });
  it('input is locked after the end', () => { const g = new Game(LEVEL_1); pull(g, 'c'); run(g, 5); expect(g.beginPull('a')).toBe(false); });
  it('restart restores a stable initial state', () => {
    const g = new Game(LEVEL_1); pull(g, 'c'); run(g, 5); g.reset();
    expect(g.state).toBe('playing'); expect(g.moves).toBe(0); expect(g.collectedBlue).toBe(0); expect(g.pinSys.get('c')!.removed).toBe(false);
    run(g, 3); expect(g.balls[3].body.translation().y).toBeGreaterThan(0.8); pull(g, 'a'); run(g, 6); pull(g, 'b'); run(g, 6); expect(g.state).toBe('won');
  });
});
describe('state machine', () => {
  it('allows only valid transitions', () => { expect(canTransition('playing', 'won')).toBe(true); expect(canTransition('won', 'failed')).toBe(false); expect(canTransition('failed', 'playing')).toBe(true); });
});
import { LEVELS } from '../src/levels/LevelGenerator';
describe('100 generated levels', () => {
  it('has 100 valid levels in 3 worlds', () => { expect(LEVELS.length).toBe(100); LEVELS.forEach((l) => expect(validateLevel(l)).toEqual([])); expect(new Set(LEVELS.map((l) => l.world)).size).toBe(3); });
  it.each(LEVELS.map((l) => [l.id, l] as const))('level %i solvable within its time limit; decoy pin fails', (_, L) => {
    const g = new Game(L); for (const id of L.solution!) { g.beginPull(id); g.dragPin(id, 99); run(g, 0.4); }
    const cap = Math.round((L.goal?.time ?? 60) / (1 / 60));
    for (let i = 0; i < cap && g.state === 'playing'; i++) g.tick(1 / 60);
    expect(g.state).toBe('won'); expect(g.collectedBlue).toBe(L.requiredBlue); expect(g.stars).toBe(3);
    if (L.goal!.red > 0) { const h = new Game(L); h.beginPull('d'); h.dragPin('d', 99); run(h, 1); expect(h.state).toBe('failed'); }
  });
});
 
