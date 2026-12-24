import assert from 'node:assert/strict';
import test from 'node:test';
import { SCENES } from '../data/projectData';
import {
  FrameTimeMonitor,
  getSceneAtmosphereMood,
  getTransitionDirection,
  getTransitionSpec,
} from './motionSystem';

test('getTransitionDirection computes forward and backward accurately', () => {
  assert.equal(getTransitionDirection('intro', 'problematique'), 'forward');
  assert.equal(getTransitionDirection('problematique', 'solution'), 'forward');
  assert.equal(getTransitionDirection('conclusion', 'lab'), 'backward');
  assert.equal(getTransitionDirection('lab', 'intro'), 'backward');
  assert.equal(getTransitionDirection('showcase', 'showcase'), 'forward');
});

test('getTransitionSpec returns valid non-zero timings for every scene pair', () => {
  for (const from of SCENES) {
    for (const to of SCENES) {
      if (from.id === to.id) continue;
      const spec = getTransitionSpec(from.id, to.id);
      assert.ok(spec.veilDurationMs > 0);
      assert.ok(spec.switchDelayMs > 0);
      assert.ok(spec.unlockDelayMs >= spec.switchDelayMs);
    }
  }
  assert.equal(getTransitionSpec('problematique', 'solution').kind, 'dive');
  assert.equal(getTransitionSpec('simulation', 'lab').kind, 'grid');
  assert.equal(getTransitionSpec('lab', 'conclusion').kind, 'ribbon');
  assert.equal(getTransitionSpec('wiring', 'arduino').kind, 'fade');
});

test('getSceneAtmosphereMood adapts Lab and Alerts dynamically to severity', () => {
  const labNormal = getSceneAtmosphereMood('lab', 'normal');
  const labAlert = getSceneAtmosphereMood('lab', 'alert');
  const labDanger = getSceneAtmosphereMood('lab', 'danger');
  assert.notEqual(labNormal.rimColorHex, labDanger.rimColorHex);
  assert.notEqual(labAlert.rimColorHex, labDanger.rimColorHex);
  assert.equal(labDanger.plinthRingHex, 0xf04444);
  assert.equal(labAlert.plinthRingHex, 0xff9d42);
  assert.equal(labNormal.plinthRingHex, 0x00cfe8);

  const prob = getSceneAtmosphereMood('problematique', 'normal');
  const sol = getSceneAtmosphereMood('solution', 'normal');
  assert.notEqual(prob.rimColorHex, sol.rimColorHex);
});

test('FrameTimeMonitor tracks rolling FPS and p95 frame time accurately', () => {
  const mon = new FrameTimeMonitor(10);
  for (let i = 0; i < 10; i++) mon.record(16.67);
  const snap60 = mon.snapshot(1, false);
  assert.equal(snap60.samples, 10);
  assert.ok(Math.abs(snap60.avgFps - 60) < 0.5);
  assert.ok(Math.abs(snap60.p95FrameMs - 16.67) < 0.1);

  mon.record(50);
  const snapDrop = mon.snapshot(1, false);
  assert.equal(snapDrop.samples, 10);
  assert.equal(snapDrop.maxFrameMs, 50);
  assert.ok(snapDrop.minFps <= 20.5);
});
