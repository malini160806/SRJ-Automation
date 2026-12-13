import { useEffect, useRef, useState, type RefObject } from 'react';
import { FilesetResolver, ObjectDetector } from '@mediapipe/tasks-vision';

const WASM_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/latest/efficientdet_lite0.tflite';

const CHECK_INTERVAL_MS = 1500;
const CONFIRM_TICKS = 2;
const RESTRICTED_CATEGORIES = ['cell phone'];

export function useObjectDetection(
  videoRef: RefObject<HTMLVideoElement | null>,
  enabled: boolean,
  onRestrictedObjectDetected: (category: string) => void,
) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const detectorRef = useRef<ObjectDetector | null>(null);
  const confirmRef = useRef(0);
  const triggeredRef = useRef(false);
  const onDetectedRef = useRef(onRestrictedObjectDetected);
  onDetectedRef.current = onRestrictedObjectDetected;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const filesetResolver = await FilesetResolver.forVisionTasks(WASM_BASE);
        const detector = await ObjectDetector.createFromOptions(filesetResolver, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
          runningMode: 'VIDEO',
          scoreThreshold: 0.45,
          maxResults: 5,
          categoryAllowlist: RESTRICTED_CATEGORIES,
        });
        if (cancelled) {
          detector.close();
          return;
        }
        detectorRef.current = detector;
        setStatus('ready');
      } catch (err) {
        console.error('Failed to initialize object detector', err);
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

    const tick = () => {
      if (triggeredRef.current) return;
      const video = videoRef.current;
      const detector = detectorRef.current;
      if (!video || !detector || video.readyState < 2 || video.videoWidth === 0) return;

      let result;
      try {
        result = detector.detectForVideo(video, performance.now());
      } catch (err) {
        console.error('Object detection tick failed', err);
        return;
      }

      const hit = result.detections.find((d) =>
        d.categories.some((c) => RESTRICTED_CATEGORIES.includes(c.categoryName)),
      );

      if (hit) {
        confirmRef.current += 1;
        if (confirmRef.current >= CONFIRM_TICKS && !triggeredRef.current) {
          triggeredRef.current = true;
          const category = hit.categories[0]?.categoryName ?? 'restricted object';
          onDetectedRef.current(category);
        }
      } else {
        confirmRef.current = 0;
      }
    };

    const intervalId = setInterval(tick, CHECK_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [enabled, status, videoRef]);

  return { status };
}
