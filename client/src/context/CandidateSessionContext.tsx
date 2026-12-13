import { createContext, useContext, useState, type ReactNode } from 'react';
import type { RegisterResponse, StartSessionResponse } from '../types.js';

const STORAGE_KEY = 'candidate_session_v1';

interface StoredState {
  registration: RegisterResponse | null;
  session: StartSessionResponse | null;
}

function loadStored(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { registration: null, session: null };
    return JSON.parse(raw) as StoredState;
  } catch {
    return { registration: null, session: null };
  }
}

function persist(state: StoredState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

interface CandidateSessionContextValue {
  registration: RegisterResponse | null;
  session: StartSessionResponse | null;
  setRegistration: (reg: RegisterResponse) => void;
  setSession: (session: StartSessionResponse) => void;
  clear: () => void;
}

const CandidateSessionContext = createContext<CandidateSessionContextValue | null>(null);

export function CandidateSessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredState>(() => loadStored());

  const setRegistration = (reg: RegisterResponse) => {
    const next = { ...state, registration: reg };
    setState(next);
    persist(next);
  };

  const setSession = (session: StartSessionResponse) => {
    const next = { ...state, session };
    setState(next);
    persist(next);
  };

  const clear = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState({ registration: null, session: null });
  };

  return (
    <CandidateSessionContext.Provider
      value={{ registration: state.registration, session: state.session, setRegistration, setSession, clear }}
    >
      {children}
    </CandidateSessionContext.Provider>
  );
}

export function useCandidateSession(): CandidateSessionContextValue {
  const ctx = useContext(CandidateSessionContext);
  if (!ctx) throw new Error('useCandidateSession must be used within CandidateSessionProvider');
  return ctx;
}
