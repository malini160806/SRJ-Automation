import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/PageShell.js';
import { useCandidateSession } from '../../context/CandidateSessionContext.js';

export function InstructionsPage() {
  const navigate = useNavigate();
  const { registration } = useCandidateSession();
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (!registration) navigate('/', { replace: true });
  }, [registration, navigate]);

  if (!registration) return null;

  return (
    <PageShell title="Interview Instructions" subtitle="Please read carefully before proceeding." wide>
      <div className="space-y-5 text-sm text-slate-700">
        <section>
          <h2 className="font-semibold text-slate-900 mb-1">How the interview works</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Questions are shown one at a time, each with its own countdown timer.</li>
            <li>Your answer is saved automatically when you submit or when time runs out.</li>
            <li>Once you move to the next question, you cannot go back to a previous one.</li>
            <li>The interview submits automatically after the last question.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900 mb-1">Browser activity monitoring</h2>
          <p>
            During the interview we record certain browser activity: switching tabs or applications,
            opening a new tab or window, minimizing the window, exiting fullscreen or resizing/splitting
            the screen, copy/paste attempts, right-clicks, and window focus changes. Each detected event is
            timestamped and stored in your activity log, which is visible to administrators.
          </p>
          <p className="mt-2">
            <strong>
              Opening a new tab or window, switching tabs/apps, or leaving fullscreen (including splitting
              or resizing the screen) ends the interview immediately.
            </strong>{' '}
            There is no warning or second chance — the first time any of this happens, your interview is
            submitted as-is and marked as ended early. Copy and paste are strictly disabled throughout the
            interview.
          </p>
          <p className="mt-2 text-slate-500 italic">
            Limitation: a browser page cannot literally prevent you from opening another tab or window at
            the operating-system level — it can only detect that you left and end the interview as above.
            It also cannot see a second physical device.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900 mb-1">Camera monitoring</h2>
          <p>
            Camera access is required. While the interview is active, your video is analyzed locally in
            your browser to check that your face is visible, centered, and that only one person is
            present. We do not upload or store continuous video — only short incident summaries (type,
            time, duration) are saved when something unusual is detected, such as no face visible,
            multiple faces, or moving out of position. Keep your face steady and centered in the frame;
            significant movement is treated the same as moving out of frame. A visible indicator confirms
            when monitoring is active.
          </p>
          <p className="mt-2 text-slate-500 italic">
            If a phone or similar restricted object is detected in the camera frame, the interview will be
            ended immediately and the incident reported to the administrator.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-slate-900 mb-1">Fullscreen requirement</h2>
          <p>
            The interview must be taken in fullscreen mode on a single screen for its entire duration.
            Exiting fullscreen for any reason — including window snapping/split screen — ends the
            interview immediately, as described above.
          </p>
        </section>
      </div>

      <label className="flex items-start gap-3 mt-6 p-4 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5"
        />
        <span className="text-sm text-slate-700">
          I understand and consent to browser activity monitoring and local camera-based focus detection
          during this interview.
        </span>
      </label>

      <button
        disabled={!agreed}
        onClick={() => navigate('/camera-setup')}
        className="w-full mt-4 btn-primary py-3"
      >
        Continue to Camera Setup
      </button>
    </PageShell>
  );
}
