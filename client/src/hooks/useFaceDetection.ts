import { useEffect, useRef, useState, type RefObject } from 'react';
import { FaceDetector, FilesetResolver } from '@mediapipe/tasks-vision';
import type { CameraEventType } from '../types.js';

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite';

const CHECK_INTERVAL_MS = 600;
const CONFIRM_TICKS = 2;
const EDGE_MARGIN_RATIO = 0.04;
const MIN_FACE_AREA_RATIO = 0.015;
const MOVEMENT_THRESHOLD_RATIO = 0.16;
const BASELINE_ADAPT_RATE = 0.06;
// BlazeFace keypoint order: 0 right eye, 1 left eye, 2 nose tip, 3 mouth, 4/5 ear tragions.
const NOSE_OFFSET_RATIO_LIMIT = 0.45;

type LiveState = CameraEventType | null;

export interface CameraIncident {
  type: CameraEventType;
  startedAt: Date;
  endedAt: Date;
  durationSeconds: number;
}

export function useFaceDetection(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onIncident: (incident: CameraIncident) => void,
) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [warning, setWarning] = useState<LiveState>(null);

  const detectorRef = useRef<FaceDetector | null>(null);
  const activeIncidentRef = useRef<{ type: CameraEventType; startedAt: Date } | null>(null);
  const pendingStateRef = useRef<{ state: LiveState; count: number }>({ state: null, count: 0 });
  const baselineCenterRef = useRef<{ x: number; y: number } | null>(null);
  const onIncidentRef = useRef(onIncident);
  onIncidentRef.current = onIncident;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const filesetResolver = await FilesetResolver.forVisionTasks(WASM_BASE);
        const detector = await FaceDetector.createFromOptions(filesetResolver, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
          runningMode: 'VIDEO',
          minDetectionConfidence: 0.5,
        });
        if (cancelled) {
          detector.close();
          return;
        }
        detectorRef.current = detector;
        setStatus('ready');
      } catch (err) {
        console.error('Failed to initialize face detector', err);
        if (!cancelled) setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      detectorRef.current?.close();
      detectorRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!enabled || status !== 'ready') return;

    const flushActiveIncident = (endedAt: Date) => {
      const active = activeIncidentRef.current;
      if (!active) return;
      const durationSeconds = Math.max(1, Math.round((endedAt.getTime() - active.startedAt.getTime()) / 1000));
      onIncidentRef.current({ type: active.type, startedAt: active.startedAt, endedAt, durationSeconds });
      activeIncidentRef.current = null;
    };

    const classify = (): LiveState => {
      const video = videoRef.current;
      const detector = detectorRef.current;
      if (!video || !detector || video.readyState < 2 || video.videoWidth === 0) return null;

      const result = detector.detectForVideo(video, performance.now());
      const detections = result.detections;

      if (detections.length === 0) {
        baselineCenterRef.current = null;
        return 'no_face';
      }
      if (detections.length > 1) {
        baselineCenterRef.current = null;
        return 'multiple_faces';
      }

      const box = detections[0].boundingBox;
      if (!box) return null;

      const frameW = video.videoWidth;
      const frameH = video.videoHeight;
      const marginX = frameW * EDGE_MARGIN_RATIO;
      const marginY = frameH * EDGE_MARGIN_RATIO;

      const touchesEdge =
        box.originX <= marginX ||
        box.originY <= marginY ||
        box.originX + box.width >= frameW - marginX ||
        box.originY + box.height >= frameH - marginY;

      const areaRatio = (box.width * box.height) / (frameW * frameH);
      const tooSmall = areaRatio < MIN_FACE_AREA_RATIO;

      if (touchesEdge || tooSmall) {
        // Reset the resting position so it's re-learned once the face is steady again,
        // rather than comparing a fresh position against a now-stale baseline.
        baselineCenterRef.current = null;
        return 'out_of_frame';
      }

      const keypoints = detections[0].keypoints;
      if (keypoints && keypoints.length >= 3) {
        const rightEye = keypoints[0];
        const leftEye = keypoints[1];
        const nose = keypoints[2];
        const eyeDist = Math.hypot(leftEye.x - rightEye.x, leftEye.y - rightEye.y);
        if (eyeDist > 0.01) {
          const eyeMidX = (rightEye.x + leftEye.x) / 2;
          const noseOffsetRatio = Math.abs(nose.x - eyeMidX) / eyeDist;
          // A face turned to the side (or showing the back of the head, which the
          // detector typically won't even pick up as a face) pushes the nose well
          // off-center relative to the eyes — only a near-frontal face is allowed.
          if (noseOffsetRatio > NOSE_OFFSET_RATIO_LIMIT) {
            return 'out_of_frame';
          }
        }
      }

      const centerX = (box.originX + box.width / 2) / frameW;
      const centerY = (box.originY + box.height / 2) / frameH;

      if (!baselineCenterRef.current) {
        // First good reading establishes the resting position immediately; it then
        // slowly adapts (see below) rather than being pinned forever, so ordinary
        // posture shifts over a long interview don't get permanently flagged.
        baselineCenterRef.current = { x: centerX, y: centerY };
        return null;
      }

      const baseline = baselineCenterRef.current;
      const drift = Math.hypot(centerX - baseline.x, centerY - baseline.y);

      if (drift > MOVEMENT_THRESHOLD_RATIO) {
        // Don't move the baseline while flagged — if the candidate returns close to
        // their original resting position, drift shrinks and the warning clears.
        return 'out_of_frame';
      }

      baseline.x += (centerX - baseline.x) * BASELINE_ADAPT_RATE;
      baseline.y += (centerY - baseline.y) * BASELINE_ADAPT_RATE;
      return null;
    };

    const tick = () => {
      let nextState: LiveState;
      try {
        nextState = classify();
      } catch (err) {
        console.error('Face detection tick failed', err);
        return;
      }

      const pending = pendingStateRef.current;
      if (pending.state === nextState) {
        pending.count += 1;
      } else {
        pendingStateRef.current = { state: nextState, count: 1 };
      }

      if (pendingStateRef.current.count < CONFIRM_TICKS) return;

      const confirmed = pendingStateRef.current.state;
      const active = activeIncidentRef.current;

      if (confirmed) {
        if (!active) {
          activeIncidentRef.current = { type: confirmed, startedAt: new Date() };
        } else if (active.type !== confirmed) {
          flushActiveIncident(new Date());
          activeIncidentRef.current = { type: confirmed, startedAt: new Date() };
        }
        setWarning(confirmed);
      } else {
        if (active) flushActiveIncident(new Date());
        setWarning(null);
      }
    };

    const intervalId = setInterval(tick, CHECK_INTERVAL_MS);
    return () => {
      clearInterval(intervalId);
      flushActiveIncident(new Date());
    };
  }, [enabled, status, videoRef]);

  return { status, warning };
}
