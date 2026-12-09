import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAchievements } from './useAchievements';
import { useAuth } from './useAuth';
import { getSecondsRemaining, resolveExpiredFocusPhase } from '@/utils/focusTimer';

export type SessionStatus = 'idle' | 'active' | 'paused' | 'break' | 'completed';
export type FocusSubject = 'current_affairs' | 'history' | 'geography' | 'polity' | 'economics' | 'science_tech' | 'ethics';

interface FocusSessionData {
  subject: FocusSubject;
  topic: string;
  duration: number;
  notes?: string;
}

interface StoredFocusSession {
  status?: SessionStatus;
  timeLeft?: number;
  focusTimeLeft?: number;
  totalDuration?: number;
  focusTime?: number;
  breakTime?: number;
  sessionId?: string;
  exitAttempts?: number;
  savedAt?: number;
}

export function useFocusSession() {
  const { user } = useAuth();
  const { checkAchievements } = useAchievements();
  const { toast } = useToast();
  const [status, setStatus] = useState<SessionStatus>('idle');
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [focusTime, setFocusTime] = useState(0);
  const [breakTime, setBreakTime] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [exitAttempts, setExitAttempts] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const statusRef = useRef<SessionStatus>('idle');
  const deadlineRef = useRef<number | null>(null);
  const lastTickAtRef = useRef<number | null>(null);
  const focusTimeLeftRef = useRef(0);
  const breakTimeLeftRef = useRef(0);
  const completingRef = useRef(false);
  const storageKey = user ? `studybyself.focus.${user.id}` : null;

  const startTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      const deadlineAt = deadlineRef.current;
      if (deadlineAt === null) return;

      const now = Date.now();
      const remaining = getSecondsRemaining(deadlineAt, now);
      const lastTickAt = lastTickAtRef.current;
      const elapsed = lastTickAt === null ? 0 : Math.max(0, (now - lastTickAt) / 1000);

      if (statusRef.current === 'active') {
        const focusedSeconds = Math.min(elapsed, focusTimeLeftRef.current);
        if (focusedSeconds > 0) setFocusTime((previous) => previous + focusedSeconds);
        focusTimeLeftRef.current = remaining;
      } else if (statusRef.current === 'break') {
        const elapsedBreakSeconds = Math.min(elapsed, breakTimeLeftRef.current);
        if (elapsedBreakSeconds > 0) setBreakTime((previous) => previous + elapsedBreakSeconds);
        breakTimeLeftRef.current = remaining;
      }

      lastTickAtRef.current = now;
      setTimeLeft(remaining);

      if (remaining === 0 && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => stopTimer, [stopTimer]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (!storageKey) return;

    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as StoredFocusSession;
      if (!saved.sessionId || !saved.status || saved.status === 'idle' || saved.status === 'completed') return;

      const savedRemaining = Math.max(0, saved.timeLeft || 0);
      const elapsed = saved.savedAt ? Math.max(0, (Date.now() - saved.savedAt) / 1000) : 0;
      const isTimedPhase = saved.status === 'active' || saved.status === 'break';
      const restoredTimeLeft = isTimedPhase ? Math.max(0, savedRemaining - elapsed) : savedRemaining;
      const restoredFocusTime = Math.max(0, saved.focusTime || 0);
      const restoredBreakTime = Math.max(0, saved.breakTime || 0);

      setSessionId(saved.sessionId);
      setTotalDuration(Math.max(0, saved.totalDuration || 0));
      setTimeLeft(restoredTimeLeft);
      setFocusTime(restoredFocusTime + (saved.status === 'active' ? Math.min(elapsed, savedRemaining) : 0));
      setBreakTime(restoredBreakTime + (saved.status === 'break' ? Math.min(elapsed, savedRemaining) : 0));
      setExitAttempts(Math.max(0, saved.exitAttempts || 0));

      focusTimeLeftRef.current = saved.status === 'break'
        ? Math.max(0, saved.focusTimeLeft ?? ((saved.totalDuration || 0) - restoredFocusTime))
        : restoredTimeLeft;
      breakTimeLeftRef.current = saved.status === 'break' ? restoredTimeLeft : 0;
      deadlineRef.current = isTimedPhase ? Date.now() + restoredTimeLeft * 1000 : null;
      lastTickAtRef.current = Date.now();
      statusRef.current = saved.status;
      setStatus(saved.status);

      if (isTimedPhase) startTimer();
    } catch {
      localStorage.removeItem(storageKey);
    }
  }, [storageKey, startTimer]);

  useEffect(() => {
    if (!storageKey) return;
    if (status === 'idle' || status === 'completed') {
      localStorage.removeItem(storageKey);
      return;
    }

    localStorage.setItem(storageKey, JSON.stringify({
      status,
      timeLeft,
      focusTimeLeft: status === 'break' ? focusTimeLeftRef.current : timeLeft,
      totalDuration,
      focusTime,
      breakTime,
      sessionId,
      exitAttempts,
      savedAt: Date.now(),
    }));
  }, [storageKey, status, timeLeft, totalDuration, focusTime, breakTime, sessionId, exitAttempts]);

  const completeSession = useCallback(async () => {
    if (completingRef.current) return;
    completingRef.current = true;
    stopTimer();
    deadlineRef.current = null;
    lastTickAtRef.current = null;

    if (sessionId) {
      try {
        const { error } = await supabase.functions.invoke('complete-focus-session', {
          body: { sessionId },
        });
        if (error) throw error;

        window.postMessage({ type: 'FOCUS_END' }, window.location.origin);
        toast({
          title: 'Session Completed!',
          description: `Great work! You focused for ${Math.floor(focusTime / 60)} minutes.`,
        });
        checkAchievements('session_complete');
      } catch (error) {
        console.error('Failed to complete session:', error);
        completingRef.current = false;
        focusTimeLeftRef.current = 0;
        statusRef.current = 'paused';
        setStatus('paused');
        toast({
          title: 'Session could not be verified',
          description: 'Resume the timer to retry completing this session.',
          variant: 'destructive',
        });
        return;
      }
    }

    statusRef.current = 'completed';
    setStatus('completed');
    setSessionId(null);
    completingRef.current = false;
  }, [stopTimer, sessionId, focusTime, toast, checkAchievements]);

  useEffect(() => {
    if (timeLeft !== 0) return;

    if (status === 'active') {
      void completeSession();
    } else if (status === 'break') {
      const nextPhase = resolveExpiredFocusPhase('break', focusTimeLeftRef.current);
      if (nextPhase.status === 'active') {
        const now = Date.now();
        focusTimeLeftRef.current = nextPhase.timeLeft;
        breakTimeLeftRef.current = 0;
        deadlineRef.current = now + nextPhase.timeLeft * 1000;
        lastTickAtRef.current = now;
        statusRef.current = 'active';
        setTimeLeft(nextPhase.timeLeft);
        setStatus('active');
        startTimer();
        toast({ title: 'Break Over', description: 'Time to get back to studying!' });
      } else {
        void completeSession();
      }
    }
  }, [timeLeft, status, completeSession, startTimer, toast]);

  const startSession = useCallback(async (duration: number, data: FocusSessionData) => {
    try {
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (!currentUser) throw new Error('Not authenticated');

      const { data: session, error } = await supabase
        .from('sessions')
        .insert([{
          user_id: currentUser.id,
          subject: data.subject,
          topic: data.topic,
          notes: data.notes,
          planned_duration: duration,
        }])
        .select()
        .single();

      if (error) throw error;

      const now = Date.now();
      const durationSeconds = duration * 60;
      setSessionId(session.id);
      setTotalDuration(durationSeconds);
      setTimeLeft(durationSeconds);
      setFocusTime(0);
      setBreakTime(0);
      setExitAttempts(0);
      focusTimeLeftRef.current = durationSeconds;
      breakTimeLeftRef.current = 0;
      deadlineRef.current = now + durationSeconds * 1000;
      lastTickAtRef.current = now;
      completingRef.current = false;
      statusRef.current = 'active';
      setStatus('active');
      startTimer();

      window.postMessage({ type: 'FOCUS_START', sessionId: session.id }, window.location.origin);
      toast({ title: 'Focus Session Started', description: `Stay focused for ${duration} minutes!` });
    } catch (error) {
      console.error('Failed to start session:', error);
      toast({
        title: 'Error',
        description: 'Failed to start focus session',
        variant: 'destructive',
      });
    }
  }, [startTimer, toast]);

  const pauseSession = useCallback(() => {
    const now = Date.now();
    const deadlineAt = deadlineRef.current;
    const remaining = deadlineAt === null ? timeLeft : getSecondsRemaining(deadlineAt, now);
    const lastTickAt = lastTickAtRef.current;
    if (lastTickAt !== null) {
      const elapsed = Math.min(Math.max(0, (now - lastTickAt) / 1000), focusTimeLeftRef.current);
      if (elapsed > 0) setFocusTime((previous) => previous + elapsed);
    }

    stopTimer();
    focusTimeLeftRef.current = remaining;
    deadlineRef.current = null;
    lastTickAtRef.current = null;
    statusRef.current = 'paused';
    setTimeLeft(remaining);
    setStatus('paused');
    toast({ title: 'Session Paused', description: 'Take a moment, but come back soon!' });
  }, [stopTimer, timeLeft, toast]);

  const resumeSession = useCallback(() => {
    const remaining = focusTimeLeftRef.current;
    if (remaining <= 0) {
      void completeSession();
      return;
    }

    const now = Date.now();
    deadlineRef.current = now + remaining * 1000;
    lastTickAtRef.current = now;
    statusRef.current = 'active';
    setTimeLeft(remaining);
    setStatus('active');
    startTimer();
  }, [completeSession, startTimer]);

  const startBreak = useCallback((minutes: number) => {
    const now = Date.now();
    const deadlineAt = deadlineRef.current;
    const focusRemaining = deadlineAt === null ? timeLeft : getSecondsRemaining(deadlineAt, now);
    const lastTickAt = lastTickAtRef.current;
    if (lastTickAt !== null) {
      const elapsed = Math.min(Math.max(0, (now - lastTickAt) / 1000), focusTimeLeftRef.current);
      if (elapsed > 0) setFocusTime((previous) => previous + elapsed);
    }

    stopTimer();
    focusTimeLeftRef.current = focusRemaining;
    breakTimeLeftRef.current = minutes * 60;
    deadlineRef.current = now + minutes * 60 * 1000;
    lastTickAtRef.current = now;
    statusRef.current = 'break';
    setTimeLeft(minutes * 60);
    setStatus('break');
    startTimer();
    toast({ title: 'Break Started', description: `Relax for ${minutes} minutes` });
  }, [stopTimer, startTimer, timeLeft, toast]);

  const logExitAttempt = useCallback(async () => {
    setExitAttempts((previous) => previous + 1);

    if (sessionId) {
      try {
        const { data: session } = await supabase
          .from('sessions')
          .select('notes')
          .eq('id', sessionId)
          .single();

        const currentNotes = session?.notes || '';
        const timestamp = new Date().toISOString();
        await supabase
          .from('sessions')
          .update({ notes: `${currentNotes}\n[${timestamp}] Exit attempt logged` })
          .eq('id', sessionId);
      } catch (error) {
        console.error('Failed to log exit attempt:', error);
      }
    }
  }, [sessionId]);

  const cancelSession = useCallback(async () => {
    stopTimer();

    if (sessionId) {
      try {
        await supabase.from('sessions').delete().eq('id', sessionId);
      } catch (error) {
        console.error('Failed to delete session:', error);
      }
    }

    window.postMessage({ type: 'FOCUS_END' }, window.location.origin);
    deadlineRef.current = null;
    lastTickAtRef.current = null;
    focusTimeLeftRef.current = 0;
    breakTimeLeftRef.current = 0;
    completingRef.current = false;
    statusRef.current = 'idle';
    setStatus('idle');
    setSessionId(null);
    setExitAttempts(0);
  }, [stopTimer, sessionId]);

  return {
    status,
    timeLeft,
    totalDuration,
    focusTime,
    exitAttempts,
    startSession,
    pauseSession,
    resumeSession,
    startBreak,
    completeSession,
    cancelSession,
    logExitAttempt,
  };
}