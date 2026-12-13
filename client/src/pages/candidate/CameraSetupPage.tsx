import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/PageShell.js';
import { useCandidateSession } from '../../context/CandidateSessionContext.js';
import { useCameraStream } from '../../hooks/useCameraStream.js';
import { useFaceDetection } from '../../hooks/useFaceDetection.js';
import { useFullscreen } from '../../hooks/useFullscreen.js';
import { startSession } from '../../api/sessions.js';
import { getApiErrorMessage } from '../../api/client.js';

export function CameraSetupPage() {
  const navigate = useNavigate();
  const { registration, setSession } = useCandidateSession();
  const { videoRef, status: cameraStatus, error: cameraError, requestAccess } = useCameraStream();
  const { status: detectorStatus, warning } = useFaceDetection(videoRef, cameraStatus === 'granted', () => {});
  const { enter } = useFullscreen();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    if (!registration) navigate('/', { replace: true });
  }, [registration, navigate]);

  if (!registration) return null;

  const faceReady = cameraStatus === 'granted' && detectorStatus === 'ready' && warning === null;

  const handleStart = async () => {
    setStartError(null);
    setStarting(true);
    try {
      // Request fullscreen first, directly off this click, before any other
      // async work — browsers only grant it within a direct user gesture, and
      // an awaited network call in between risks that gesture expiring.
      const enteredFullscreen = await enter();
      if (!enteredFullscreen) {
        setStartError(
          'Your browser blocked fullscreen mode. Please click the button again to start the interview in fullscreen.',
        );
        return;
      }
      const session = await startSession(registration.interviewId);
      setSession(session);
      navigate('/interview');
    } catch (err) {
      setStartError(getApiErrorMessage(err, 'Could not start the interview. Please try again.'));
    } finally {
      setStarting(false);
    }
  };

  return (
    <PageShell title="Camera Setup" subtitle="We need to verify your camera before starting.">
      <div
        className="rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative shadow-inner ring-1 ring-black/10"
        style={{ backgroundImage: `linear-gradient(135deg, var(--brand-950), var(--brand-900))` }}
      >
        <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
        {cameraStatus !== 'granted' && (
          <div className="absolute inset-0 flex items-center justify-center text-slate-300 text-sm">
            Camera preview will appear here
          </div>
        )}
        {cameraStatus === 'granted' && (
          <span className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/55 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Monitoring active
          </span>
        )}
      </div>

      <div className="mt-4 text-sm">
        {cameraStatus === 'idle' && (
          <button
            onClick={requestAccess}
            className="w-full btn-primary py-3"
          >
            Enable Camera
          </button>
        )}
        {cameraStatus === 'requesting' && <p className="text-slate-500">Requesting camera access...</p>}
        {cameraStatus === 'denied' && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3">
            {cameraError ?? 'Camera access is required to continue.'}
            <button onClick={requestAccess} className="block mt-2 underline">
              Try again
            </button>
          </div>
        )}
        {cameraStatus === 'granted' && (
          <div className="space-y-2">
            <StatusRow label="Camera" ok={true} okText="Connected" />
            <StatusRow
              label="Face detection"
              ok={detectorStatus === 'ready'}
              okText={detectorStatus === 'ready' ? 'Ready' : detectorStatus === 'loading' ? 'Loading model...' : 'Unavailable'}
            />
            <StatusRow
              label="Face in frame"
              ok={warning === null && detectorStatus === 'ready'}
              okText={warning ? describeWarning(warning) : 'Face detected'}
            />
          </div>
        )}
      </div>

      {startError && (
        <div className="mt-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {startError}
        </div>
      )}

      <button
        disabled={!faceReady || starting}
        onClick={handleStart}
        className="w-full mt-5 btn-primary py-3"
      >
        {starting ? 'Starting...' : 'Enter Fullscreen & Start Interview'}
      </button>
    </PageShell>
  );
}

function StatusRow({ label, ok, okText }: { label: string; ok: boolean; okText: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
      <span className="text-slate-600">{label}</span>
      <span
        className={`flex items-center gap-1.5 font-semibold ${ok ? 'text-emerald-600' : 'text-amber-600'}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {okText}
      </span>
    </div>
  );
}

function describeWarning(warning: string): string {
  switch (warning) {
    case 'no_face':
      return 'No face detected';
    case 'multiple_faces':
      return 'Multiple faces detected';
    case 'out_of_frame':
      return 'Move into frame';
    default:
      return 'Checking...';
  }
}
