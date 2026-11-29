import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBulkSilenceAction,
  applyTrimBounds,
  buildChaptersExport,
  buildSegmentsFromSilence,
  computeRmsAnalysis,
  computeTimelineStats,
  estimateOptimalThresholdDb,
  mergeWithNextSegment,
  splitByInterval,
  splitEqualSegments,
  splitSegmentAtTime,
} from './audioAnalysis';
import { DEFAULT_SILENCE_SETTINGS } from './presets';

function makeSyntheticSpeechSamples(sampleRate = 10000): Float32Array {
  // 6.0 seconds total:
  // [0.0 - 1.0] speech (amp 0.5)
  // [1.0 - 2.5] silence (amp 0.002)
  // [2.5 - 4.0] speech (amp 0.6)
  // [4.0 - 5.2] silence (amp 0.002)
  // [5.2 - 6.0] speech (amp 0.5)
  const total = sampleRate * 6;
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const isSpeech = (t < 1.0) || (t >= 2.5 && t < 4.0) || (t >= 5.2);
    const amp = isSpeech ? 0.55 : 0.002;
    out[i] = amp * Math.sin(2 * Math.PI * 220 * t);
  }
  return out;
}

test('computeRmsAnalysis detects signal vs silent noise floor accurately', () => {
  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);
  assert.equal(analysis.hasAudio, true);
  assert.equal(analysis.duration, 6);
  assert.ok(analysis.noiseFloorDb < -35, `Expected quiet noise floor, got ${analysis.noiseFloorDb}`);
  assert.ok(analysis.peaks.length >= 24);
});

test('estimateOptimalThresholdDb sits cleanly between noise floor and speech level', () => {
  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);
  const threshold = estimateOptimalThresholdDb(analysis.rmsDb, analysis.noiseFloorDb);
  assert.ok(threshold >= -55 && threshold <= -18, `Threshold out of range: ${threshold}`);
  assert.ok(threshold > analysis.noiseFloorDb, 'Threshold should stay above noise floor');
});

test('buildSegmentsFromSilence detects speech and silent gaps and preserves contiguous timeline', () => {
  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);
  const segs = buildSegmentsFromSilence(analysis, DEFAULT_SILENCE_SETTINGS, 'en');

  const speech = segs.filter((s) => s.kind === 'speech');
  const silences = segs.filter((s) => s.kind === 'silence');
  assert.equal(speech.length, 3);
  assert.equal(silences.length, 2);
  assert.ok(silences.every((s) => s.action === 'cut'));

  // Contiguous check
  assert.equal(segs[0].startTime, 0);
  assert.equal(segs[segs.length - 1].endTime, 6);
  for (let i = 1; i < segs.length; i++) {
    assert.ok(Math.abs(segs[i].startTime - segs[i - 1].endTime) < 0.05);
  }
});

test('shorten mode splits long silence into kept natural pause + cut remainder', () => {
  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);
  const segs = buildSegmentsFromSilence(
    analysis,
    { ...DEFAULT_SILENCE_SETTINGS, silenceMode: 'shorten', shortenToSec: 0.25 },
    'ar'
  );
  const keptPauses = segs.filter((s) => s.kind === 'silence' && s.action === 'keep');
  const cutPauses = segs.filter((s) => s.kind === 'silence' && s.action === 'cut');
  assert.equal(keptPauses.length, 2);
  assert.equal(cutPauses.length, 2);
  for (const kp of keptPauses) {
    assert.ok(Math.abs(kp.endTime - kp.startTime - 0.25) < 0.06);
  }
});

test('speedup & mute modes preserve video duration or accelerate silences cleanly', () => {
  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);

  const muted = buildSegmentsFromSilence(
    analysis,
    { ...DEFAULT_SILENCE_SETTINGS, silenceMode: 'mute' },
    'en'
  );
  const muteStats = computeTimelineStats(muted, 1);
  assert.ok(Math.abs(muteStats.outputDuration - 6.0) < 0.05);
  assert.equal(muteStats.muteCount, 2);

  const sped = buildSegmentsFromSilence(
    analysis,
    { ...DEFAULT_SILENCE_SETTINGS, silenceMode: 'speedup', silenceSpeed: 4 },
    'en'
  );
  const spedStats = computeTimelineStats(sped, 1);
  assert.ok(spedStats.outputDuration < 5.0 && spedStats.outputDuration > 3.2);
  assert.equal(spedStats.speedCount, 2);
});

test('split, merge, trim, equal parts, interval split, bulk silence, and chapter exports work consistently', () => {
  const eq = splitEqualSegments(10, 4, 'en');
  assert.equal(eq.length, 4);
  assert.equal(eq[0].startTime, 0);
  assert.equal(eq[3].endTime, 10);

  const split = splitSegmentAtTime(eq, 1.2, 'en');
  assert.equal(split.length, 5);
  assert.equal(split[0].endTime, 1.2);
  assert.equal(split[1].startTime, 1.2);

  const merged = mergeWithNextSegment(split, split[0].id);
  assert.equal(merged.length, 4);

  const trimmed = applyTrimBounds(eq, 10, 2.0, 8.0, 'en');
  const statsTrim = computeTimelineStats(trimmed, 1);
  assert.ok(Math.abs(statsTrim.outputDuration - 6.0) < 0.05);

  const iv = splitByInterval(10, 3, 'ar');
  assert.equal(iv.length, 4);
  assert.equal(iv[3].endTime, 10);

  const samples = makeSyntheticSpeechSamples(10000);
  const analysis = computeRmsAnalysis(samples, 10000, 6.0);
  const detected = buildSegmentsFromSilence(analysis, DEFAULT_SILENCE_SETTINGS, 'en');
  const restored = applyBulkSilenceAction(detected, 'keep');
  assert.ok(restored.every((s) => s.action === 'keep'));

  const chapters = buildChaptersExport(detected, 'youtube', 1);
  assert.ok(chapters.includes('00:00'));

  const json = JSON.parse(buildChaptersExport(detected, 'json', 1));
  assert.equal(json.segments.length, detected.length);
});
