import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import JSZip from 'jszip';

import { computeRmsAnalysis, formatClock, round3 } from './audioAnalysis';
import { QUALITY_PROFILES, VISUAL_FILTERS } from './presets';
import type {
  AspectRatioOption,
  ClipSegment,
  ExportQuality,
  ExportResolution,
  ExportSettings,
  PolishSettings,
  WaveformAnalysis,
} from './types';
import { getFileExtension } from '../../utils/video-formats';

function createAbortError(message: string): Error {
  return new Error(message);
}

export async function createLocalFFmpeg(signal?: AbortSignal): Promise<FFmpeg> {
  if (signal?.aborted) throw createAbortError('Operation cancelled');

  const instance = new FFmpeg();
  const abortHandler = () => {
    try {
      instance.terminate();
    } catch {
      /* ignore termination cleanup */
    }
  };
  signal?.addEventListener('abort', abortHandler, { once: true });

  try {
    await instance.load({
      coreURL: new URL(coreURL, location.href).href,
      wasmURL: new URL(wasmURL, location.href).href,
    });
  } catch {
    // Fallback to CDN only if bundled URLs could not be loaded
    const cdn = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm';
    await instance.load({
      coreURL: `${cdn}/ffmpeg-core.js`,
      wasmURL: `${cdn}/ffmpeg-core.wasm`,
    });
  }

  if (signal?.aborted) {
    abortHandler();
    throw createAbortError('Operation cancelled');
  }
  return instance;
}

export async function readVideoMetadata(
  url: string
): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = url;
    const finish = (duration: number, width: number, height: number) => {
      video.src = '';
      resolve({
        duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
        width: width || 1280,
        height: height || 720,
      });
    };
    video.onloadedmetadata = () => finish(video.duration, video.videoWidth, video.videoHeight);
    video.onerror = () => finish(0, 1280, 720);
  });
}

function mixDownToMono(buffer: AudioBuffer): Float32Array {
  const len = buffer.length;
  const chCount = Math.max(1, buffer.numberOfChannels);
  if (chCount === 1) return buffer.getChannelData(0);
  const mono = new Float32Array(len);
  for (let c = 0; c < chCount; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) {
      mono[i] += ch[i] / chCount;
    }
  }
  return mono;
}

export async function decodeVideoAudio(
  file: File,
  durationHint: number,
  onStage?: (msg: string) => void
): Promise<WaveformAnalysis> {
  // Tier 1: Direct browser decodeAudioData (very fast for MP4/WebM)
  try {
    onStage?.('direct');
    const raw = await file.arrayBuffer();
    const audioCtx = new AudioContext();
    try {
      const decoded = await audioCtx.decodeAudioData(raw.slice(0));
      const mono = mixDownToMono(decoded);
      return computeRmsAnalysis(mono, decoded.sampleRate, decoded.duration || durationHint);
    } finally {
      await audioCtx.close().catch(() => {});
    }
  } catch {
    // Fall through to Tier 2 FFmpeg WAV demux
  }

  // Tier 2: FFmpeg fast mono WAV extraction (handles MKV/AVI/MOV codecs)
  let ffmpeg: FFmpeg | null = null;
  try {
    onStage?.('ffmpeg');
    ffmpeg = await createLocalFFmpeg();
    const ext = getFileExtension(file);
    const inName = `ana_in.${ext}`;
    const outName = 'ana_audio.wav';
    await ffmpeg.writeFile(inName, await fetchFile(file));
    const code = await ffmpeg.exec([
      '-i',
      inName,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-f',
      'wav',
      '-y',
      outName,
    ]);
    if (code === 0) {
      const wavData = await ffmpeg.readFile(outName);
      if (typeof wavData !== 'string' && wavData.byteLength > 44) {
        const audioCtx = new AudioContext();
        try {
          const decoded = await audioCtx.decodeAudioData(
            new Uint8Array(wavData).buffer.slice(0)
          );
          const mono = mixDownToMono(decoded);
          return computeRmsAnalysis(mono, decoded.sampleRate, decoded.duration || durationHint);
        } finally {
          await audioCtx.close().catch(() => {});
        }
      }
    }
  } catch {
    // Video has no readable audio track
  } finally {
    try {
      ffmpeg?.terminate();
    } catch {
      /* ignore */
    }
  }

  // Tier 3: Video without audio stream
  return {
    duration: round3(Math.max(0, durationHint)),
    sampleRate: 44100,
    frameSec: 0.02,
    rms: [],
    rmsDb: [],
    peaks: [],
    noiseFloorDb: -60,
    hasAudio: false,
  };
}

function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/** Creates a genuine 6.6s demo speaker clip (3 spoken tone phrases + 3 silent pauses) for instant testing. */
export async function generateSampleSpeakerClip(lang: 'ar' | 'en'): Promise<File> {
  const sampleRate = 22050;
  const duration = 6.6;
  const offline = new OfflineAudioContext(1, Math.round(sampleRate * duration), sampleRate);

  const phrases: Array<[number, number, number]> = [
    [0.2, 1.5, 210],
    [2.9, 4.3, 240],
    [5.4, 6.4, 225],
  ];

  for (const [start, end, baseFreq] of phrases) {
    const osc = offline.createOscillator();
    const mod = offline.createOscillator();
    const modGain = offline.createGain();
    const env = offline.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseFreq, start);
    osc.frequency.linearRampToValueAtTime(baseFreq * 1.15, (start + end) / 2);
    osc.frequency.linearRampToValueAtTime(baseFreq * 0.92, end);

    mod.frequency.value = 5.5;
    modGain.gain.value = 0.25;
    mod.connect(modGain);
    modGain.connect(env.gain);

    env.gain.setValueAtTime(0.001, start);
    env.gain.linearRampToValueAtTime(0.55, start + 0.05);
    env.gain.setValueAtTime(0.45, end - 0.06);
    env.gain.linearRampToValueAtTime(0.001, end);

    const filter = offline.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 1.6;

    osc.connect(filter);
    filter.connect(env);
    env.connect(offline.destination);

    osc.start(start);
    osc.stop(end);
    mod.start(start);
    mod.stop(end);
  }

  const rendered = await offline.startRendering();
  const wavBlob = encodeWavBlob(rendered.getChannelData(0), sampleRate);

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#171717';
  ctx.fillRect(0, 0, 640, 360);
  ctx.fillStyle = '#24795e';
  ctx.fillRect(36, 36, 568, 288);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    lang === 'ar' ? 'مقطع تجريبي · 3 جمل و 3 سكتات' : 'Demo Clip · 3 Phrases & 3 Pauses',
    320,
    170
  );
  ctx.font = '18px monospace';
  ctx.fillStyle = '#d1fae5';
  ctx.fillText('UniTool Smart Silence Cutter', 320, 215);

  const pngBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas encode failed'))), 'image/png')
  );

  const ffmpeg = await createLocalFFmpeg();
  try {
    await ffmpeg.writeFile('demo_bg.png', new Uint8Array(await pngBlob.arrayBuffer()));
    await ffmpeg.writeFile('demo_audio.wav', new Uint8Array(await wavBlob.arrayBuffer()));
    const code = await ffmpeg.exec([
      '-loop',
      '1',
      '-i',
      'demo_bg.png',
      '-i',
      'demo_audio.wav',
      '-t',
      String(duration),
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-pix_fmt',
      'yuv420p',
      '-r',
      '24',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-shortest',
      '-y',
      'demo_speaker.mp4',
    ]);
    if (code !== 0) throw new Error('Demo video generation failed');
    const mp4 = await ffmpeg.readFile('demo_speaker.mp4');
    return new File([new Uint8Array(mp4 as Uint8Array)], 'speaker_demo_pauses.mp4', {
      type: 'video/mp4',
    });
  } finally {
    try {
      ffmpeg.terminate();
    } catch {
      /* ignore */
    }
  }
}

function makeEven(n: number): number {
  const v = Math.max(16, Math.round(n));
  return v % 2 === 0 ? v : v - 1;
}

export function resolveOutputDimensions(
  srcWidth: number,
  srcHeight: number,
  aspectRatio: AspectRatioOption,
  resolution: ExportResolution
): { width: number; height: number } {
  const safeW = makeEven(srcWidth || 1280);
  const safeH = makeEven(srcHeight || 720);
  const maxH = resolution === '1080' ? 1080 : resolution === '720' ? 720 : resolution === '480' ? 480 : 0;

  if (aspectRatio === 'original') {
    if (!maxH || safeH <= maxH) return { width: safeW, height: safeH };
    const ratio = safeW / safeH;
    return { width: makeEven(maxH * ratio), height: makeEven(maxH) };
  }

  const base = resolution === '1080' ? 1080 : resolution === '480' ? 480 : 720;
  if (aspectRatio === '16:9') {
    return base === 1080
      ? { width: 1920, height: 1080 }
      : base === 480
        ? { width: 854, height: 480 }
        : { width: 1280, height: 720 };
  }
  if (aspectRatio === '9:16') {
    return base === 1080
      ? { width: 1080, height: 1920 }
      : base === 480
        ? { width: 480, height: 854 }
        : { width: 720, height: 1280 };
  }
  if (aspectRatio === '1:1') {
    return { width: base, height: base };
  }
  // 4:5 portrait
  return base === 1080
    ? { width: 1080, height: 1350 }
    : base === 480
      ? { width: 480, height: 600 }
      : { width: 720, height: 900 };
}

function buildAtempoChain(speed: number): string[] {
  const clamped = Math.max(0.25, Math.min(8, speed));
  if (Math.abs(clamped - 1) < 0.01) return [];
  const filters: string[] = [];
  let rem = clamped;
  while (rem > 2.0) {
    filters.push('atempo=2.0');
    rem /= 2.0;
  }
  while (rem < 0.5) {
    filters.push('atempo=0.5');
    rem /= 0.5;
  }
  if (Math.abs(rem - 1) >= 0.01) {
    filters.push(`atempo=${rem.toFixed(3)}`);
  }
  return filters;
}

function buildSegmentVideoFilter(
  seg: ClipSegment,
  polish: PolishSettings,
  targetW: number,
  targetH: number
): string {
  const totalSpeed = Math.max(0.25, seg.speed * polish.globalSpeed);
  const parts: string[] = [];

  if (Math.abs(totalSpeed - 1) >= 0.01) {
    parts.push(`setpts=PTS/${totalSpeed.toFixed(3)}`);
  }

  if (polish.punchZoom && seg.zoomBoost && seg.action === 'keep') {
    const z = Math.max(1.02, Math.min(1.25, polish.punchZoomAmount));
    parts.push(`crop=iw/${z}:ih/${z}:(iw-iw/${z})/2:(ih-ih/${z})/2`);
  }

  const look = VISUAL_FILTERS.find((f) => f.id === polish.visualFilter);
  if (look?.ffmpegFilter) {
    parts.push(look.ffmpegFilter);
  }

  if (polish.aspectRatio !== 'original') {
    if (polish.reframeMode === 'blur') {
      const pre = parts.length ? `${parts.join(',')},` : '';
      return (
        `[0:v]${pre}split=2[fg][bg];` +
        `[bg]scale=48:-2:flags=bilinear,scale=${targetW}:${targetH}:force_original_aspect_ratio=increase:flags=bicubic,crop=${targetW}:${targetH},eq=brightness=-0.08[bgf];` +
        `[fg]scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease:flags=bicubic[fgf];` +
        `[bgf][fgf]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=30,format=yuv420p[vout]`
      );
    }
    if (polish.reframeMode === 'crop') {
      parts.push(
        `scale=${targetW}:${targetH}:force_original_aspect_ratio=increase:flags=bicubic`,
        `crop=${targetW}:${targetH}`
      );
    } else {
      parts.push(
        `scale=${targetW}:${targetH}:force_original_aspect_ratio=decrease:flags=bicubic`,
        `pad=${targetW}:${targetH}:(ow-iw)/2:(oh-ih)/2:black`
      );
    }
  } else {
    parts.push(`scale=${targetW}:${targetH}:flags=bicubic`);
  }

  parts.push('setsar=1', 'fps=30', 'format=yuv420p');
  return `[0:v]${parts.join(',')}[vout]`;
}

function buildSegmentAudioFilter(seg: ClipSegment, polish: PolishSettings): string {
  const totalSpeed = Math.max(0.25, seg.speed * polish.globalSpeed);
  const rawDur = Math.max(0.05, seg.endTime - seg.startTime);
  const outDur = rawDur / totalSpeed;
  const parts: string[] = [];

  if (seg.action === 'mute') {
    parts.push('volume=0');
  } else {
    if (polish.voiceCleanup) {
      parts.push('highpass=f=85', 'lowpass=f=15000');
    }
    if (polish.voiceClarity) {
      parts.push('equalizer=f=3000:t=h:w=1800:g=4.5', 'equalizer=f=220:t=h:w=120:g=-2.5');
    }
    if (polish.normalizeAudio) {
      parts.push('dynaudnorm=f=150:g=15');
    }
  }

  parts.push(...buildAtempoChain(totalSpeed));

  if (polish.audioFadeMs > 0 && outDur > 0.12 && seg.action !== 'mute') {
    const fadeSec = Math.min(outDur / 3, polish.audioFadeMs / 1000);
    if (fadeSec >= 0.008) {
      const outStart = Math.max(0, outDur - fadeSec);
      parts.push(
        `afade=t=in:st=0:d=${fadeSec.toFixed(3)}`,
        `afade=t=out:st=${outStart.toFixed(3)}:d=${fadeSec.toFixed(3)}`
      );
    }
  }

  if (parts.length === 0) parts.push('anull');
  return `[0:a]${parts.join(',')}[aout]`;
}

function canUseFastCopy(
  segments: ClipSegment[],
  polish: PolishSettings,
  exportOpts: ExportSettings
): boolean {
  if (!exportOpts.fastCopy || exportOpts.mode !== 'merged') return false;
  if (polish.globalSpeed !== 1 || polish.aspectRatio !== 'original' || polish.visualFilter !== 'none') return false;
  if (polish.punchZoom || polish.voiceCleanup || polish.voiceClarity || polish.normalizeAudio) return false;
  if (exportOpts.resolution !== 'source') return false;
  return !segments.some((s) => s.action === 'mute' || s.action === 'speed' || s.speed !== 1);
}

/** Merges adjacent 'keep' clips ONLY when visual zoom / speed / audio settings match (e.g. fast copy or uniform clips). */
function collapseContiguousRanges(
  segments: ClipSegment[],
  mergeEvenZoom: boolean
): ClipSegment[] {
  const active = segments.filter((s) => s.action !== 'cut' && s.endTime - s.startTime >= 0.04);
  if (active.length <= 1) return active;

  const out: ClipSegment[] = [];
  for (const seg of active) {
    const prev = out[out.length - 1];
    const isContiguous = prev && Math.abs(prev.endTime - seg.startTime) < 0.03;
    const sameAttrs =
      prev &&
      prev.action === seg.action &&
      Math.abs(prev.speed - seg.speed) < 0.01 &&
      (mergeEvenZoom || prev.zoomBoost === seg.zoomBoost);
    if (prev && isContiguous && sameAttrs) {
      prev.endTime = seg.endTime;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
}

export async function exportSingleClip(
  file: File,
  segment: ClipSegment,
  videoSize: { width: number; height: number },
  polish: PolishSettings,
  quality: ExportQuality,
  resolution: ExportResolution,
  hasAudio: boolean,
  onProgress: (p: number) => void,
  signal?: AbortSignal
): Promise<ExportResult> {
  return exportEditedVideo(
    file,
    [segment],
    videoSize,
    polish,
    { mode: 'merged', quality, resolution, fastCopy: false },
    hasAudio,
    onProgress,
    () => {},
    signal,
    `${file.name.replace(/\.[^.]+$/, '')}_clip_${segment.index}.mp4`
  );
}

export async function exportEditedVideo(
  file: File,
  segments: ClipSegment[],
  videoSize: { width: number; height: number },
  polish: PolishSettings,
  exportOpts: ExportSettings,
  hasAudio: boolean,
  onProgress: (pct: number) => void,
  onStage: (stage: string) => void,
  signal?: AbortSignal,
  customFilename?: string
): Promise<ExportResult> {
  const mergeEvenZoom = !polish.punchZoom;
  const activeSegments = collapseContiguousRanges(segments, mergeEvenZoom);
  if (activeSegments.length === 0) {
    throw new Error('NO_ACTIVE_SEGMENTS');
  }

  onStage('load');
  onProgress(2);
  const ffmpeg = await createLocalFFmpeg(signal);
  const ext = getFileExtension(file);
  const inputName = `vc_input.${ext}`;
  const baseName = file.name.replace(/\.[^.]+$/, '') || 'video';
  const qualitySpec = QUALITY_PROFILES[exportOpts.quality];
  const { width: targetW, height: targetH } = resolveOutputDimensions(
    videoSize.width,
    videoSize.height,
    polish.aspectRatio,
    exportOpts.resolution
  );

  try {
    onStage('prepare');
    await ffmpeg.writeFile(inputName, await fetchFile(file));
    onProgress(8);

    // 1) Audio-only exports (MP3 / WAV)
    if (exportOpts.mode === 'audio-mp3' || exportOpts.mode === 'audio-wav') {
      if (!hasAudio) throw new Error('NO_AUDIO_STREAM');
      const isMp3 = exportOpts.mode === 'audio-mp3';
      const audioExt = isMp3 ? 'mp3' : 'wav';
      const segFiles: string[] = [];

      for (let i = 0; i < activeSegments.length; i++) {
        if (signal?.aborted) throw createAbortError('Operation cancelled');
        const seg = activeSegments[i];
        const dur = Math.max(0.05, seg.endTime - seg.startTime);
        const segOut = `aseg_${i}.wav`;
        onStage(`segment:${i + 1}/${activeSegments.length}`);

        const af = buildSegmentAudioFilter(seg, polish);
        const code = await ffmpeg.exec([
          '-ss',
          seg.startTime.toFixed(3),
          '-i',
          inputName,
          '-t',
          dur.toFixed(3),
          '-vn',
          '-filter_complex',
          af,
          '-map',
          '[aout]',
          '-ar',
          '44100',
          '-ac',
          '2',
          '-c:a',
          'pcm_s16le',
          '-y',
          segOut,
        ]);
        if (code !== 0) throw new Error('Audio cut failed');
        segFiles.push(segOut);
        onProgress(10 + Math.round(((i + 1) / activeSegments.length) * 75));
      }

      onStage('finalize');
      const outName = `clean_audio.${audioExt}`;
      const listTxt = segFiles.map((f) => `file '${f}'`).join('\n');
      await ffmpeg.writeFile('alist.txt', listTxt);

      const finalArgs = [
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        'alist.txt',
        ...(isMp3 ? ['-c:a', 'libmp3lame', '-b:a', '192k'] : ['-c:a', 'copy']),
        '-y',
        outName,
      ];
      const finalCode = await ffmpeg.exec(finalArgs);
      if (finalCode !== 0) throw new Error('Audio merge failed');
      const raw = await ffmpeg.readFile(outName);
      onProgress(100);
      return {
        blob: new Blob([new Uint8Array(raw as Uint8Array)], {
          type: isMp3 ? 'audio/mpeg' : 'audio/wav',
        }),
        filename: `${baseName}_clean.${audioExt}`,
        mimeType: isMp3 ? 'audio/mpeg' : 'audio/wav',
      };
    }

    // 2) Render each active clip (used for both 'zip' and accurate 'merged')
    const renderedFiles: string[] = [];
    const useFastCopy = canUseFastCopy(activeSegments, polish, exportOpts);
    const totalSteps = activeSegments.length;

    for (let i = 0; i < totalSteps; i++) {
      if (signal?.aborted) throw createAbortError('Operation cancelled');
      const seg = activeSegments[i];
      const dur = Math.max(0.05, seg.endTime - seg.startTime);
      const segFile = `vc_seg_${i}.mp4`;
      onStage(`segment:${i + 1}/${totalSteps}`);

      let code = 1;
      if (useFastCopy) {
        code = await ffmpeg.exec([
          '-ss',
          seg.startTime.toFixed(3),
          '-i',
          inputName,
          '-t',
          dur.toFixed(3),
          '-c',
          'copy',
          '-avoid_negative_ts',
          'make_zero',
          '-movflags',
          '+faststart',
          '-y',
          segFile,
        ]);
      }

      if (code !== 0) {
        const vf = buildSegmentVideoFilter(seg, polish, targetW, targetH);
        if (hasAudio) {
          const af = buildSegmentAudioFilter(seg, polish);
          code = await ffmpeg.exec([
            '-ss',
            seg.startTime.toFixed(3),
            '-i',
            inputName,
            '-t',
            dur.toFixed(3),
            '-filter_complex',
            `${vf};${af}`,
            '-map',
            '[vout]',
            '-map',
            '[aout]',
            '-c:v',
            'libx264',
            '-preset',
            qualitySpec.preset,
            '-crf',
            qualitySpec.crf,
            '-c:a',
            'aac',
            '-ar',
            '44100',
            '-ac',
            '2',
            '-b:a',
            '128k',
            '-movflags',
            '+faststart',
            '-y',
            segFile,
          ]);
        }

        // Video-only or missing audio stream fallback
        if (!hasAudio || code !== 0) {
          code = await ffmpeg.exec([
            '-ss',
            seg.startTime.toFixed(3),
            '-i',
            inputName,
            '-t',
            dur.toFixed(3),
            '-filter_complex',
            vf,
            '-map',
            '[vout]',
            '-an',
            '-c:v',
            'libx264',
            '-preset',
            qualitySpec.preset,
            '-crf',
            qualitySpec.crf,
            '-movflags',
            '+faststart',
            '-y',
            segFile,
          ]);
        }
      }

      if (code !== 0) throw new Error(`Failed processing clip ${i + 1}`);
      renderedFiles.push(segFile);
      onProgress(10 + Math.round(((i + 1) / totalSteps) * 78));
    }

    if (signal?.aborted) throw createAbortError('Operation cancelled');

    // 3) ZIP separate clips export
    if (exportOpts.mode === 'zip') {
      onStage('zip');
      const zip = new JSZip();
      const lines: string[] = [];
      for (let i = 0; i < renderedFiles.length; i++) {
        const raw = await ffmpeg.readFile(renderedFiles[i]);
        const seg = activeSegments[i];
        const fname = `${String(i + 1).padStart(2, '0')}_${baseName}.mp4`;
        zip.file(fname, new Uint8Array(raw as Uint8Array));
        lines.push(`${fname}: ${formatClock(seg.startTime, true)} -> ${formatClock(seg.endTime, true)}`);
      }
      zip.file('clips_index.txt', lines.join('\n'));
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      onProgress(100);
      return {
        blob: zipBlob,
        filename: `${baseName}_clips.zip`,
        mimeType: 'application/zip',
      };
    }

    // 4) Merged single MP4 export
    onStage('finalize');
    if (renderedFiles.length === 1) {
      const single = await ffmpeg.readFile(renderedFiles[0]);
      onProgress(100);
      return {
        blob: new Blob([new Uint8Array(single as Uint8Array)], { type: 'video/mp4' }),
        filename: customFilename || `${baseName}_cut.mp4`,
        mimeType: 'video/mp4',
      };
    }

    const concatTxt = renderedFiles.map((f) => `file '${f}'`).join('\n');
    await ffmpeg.writeFile('vlist.txt', concatTxt);
    const outName = 'vc_final.mp4';
    let concatCode = await ffmpeg.exec([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'vlist.txt',
      '-c',
      'copy',
      '-movflags',
      '+faststart',
      '-y',
      outName,
    ]);

    if (concatCode !== 0) {
      concatCode = await ffmpeg.exec([
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        'vlist.txt',
        '-c:v',
        'libx264',
        '-preset',
        qualitySpec.preset,
        '-crf',
        qualitySpec.crf,
        ...(hasAudio ? ['-c:a', 'aac', '-b:a', '128k'] : ['-an']),
        '-movflags',
        '+faststart',
        '-y',
        outName,
      ]);
    }
    if (concatCode !== 0) throw new Error('Final merge failed');

    const finalData = await ffmpeg.readFile(outName);
    onProgress(100);
    return {
      blob: new Blob([new Uint8Array(finalData as Uint8Array)], { type: 'video/mp4' }),
      filename: customFilename || `${baseName}_cut.mp4`,
      mimeType: 'video/mp4',
    };
  } finally {
    try {
      ffmpeg.terminate();
    } catch {
      /* ignore */
    }
  }
}
