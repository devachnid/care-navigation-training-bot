'use client';

import { experimental_useRealtime as useRealtime } from '@ai-sdk/react';
import { gateway } from 'ai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/ui';
import { buildVoicePreviewConfig, isVoice, type VoicePreviewConfig } from '@/patient/voice-preview';
import styles from './scenarios.module.css';

type Outcome = 'done' | 'stopped' | 'failed' | 'limit';

/** The longest a sample may take from pressing the button, in case the voice never finishes. */
const SAMPLE_TIMEOUT_MS = 30_000;
/** How long to wait for sound once the voice says it has finished, before giving up. */
const NO_AUDIO_GRACE_MS = 3_000;

const FAILED = 'The sample could not play. Check your speakers or headset and try again. If it keeps failing, the voice service may be busy.';
const LIMIT = 'You have played a lot of voice samples in the last hour. Try again later.';

type Props = {
  /** The voice model's gateway id, the same one calls use. */
  modelId: string;
  /** The voice chosen in the form now. */
  voice: string;
  /** Its name as shown in the list. */
  voiceLabel: string;
  /** Reads the opening line from the form when the button is pressed. */
  getOpeningLine: () => string;
};

/**
 * "Hear the … voice" in the scenario editor: the realtime voice model says the scenario's opening
 * line in the chosen voice, as the caller will sound on a call, then the connection is closed.
 * Sound only plays: the microphone is never opened and nothing is kept.
 */
export function VoicePreview({ modelId, voice, voiceLabel, getOpeningLine }: Props) {
  const model = useMemo(() => gateway.experimental_realtime(modelId), [modelId]);
  // A new config for each press makes the hook start a fresh session for it.
  const [config, setConfig] = useState<VoicePreviewConfig | null>(null);
  /** The sample playing now, or null. */
  const [run, setRun] = useState<{ label: string } | null>(null);
  /** The voice has sent its first sound for this sample. */
  const [heard, setHeard] = useState(false);
  /** The voice has finished sending the line. */
  const [responseDone, setResponseDone] = useState(false);
  /** What to say once a sample has ended. */
  const [result, setResult] = useState('');

  /** The label of the sample playing now; null once it has ended, so ending twice does nothing. */
  const active = useRef<string | null>(null);
  const connectAsked = useRef(false);
  const requested = useRef(false);
  const sawSound = useRef(false);
  const failure = useRef<Outcome | null>(null);

  // The control functions are stable across renders; only the state values change.
  const { connect, disconnect, requestResponse, stopPlayback, status, isPlaying } = useRealtime({
    model,
    api: { token: '/api/voice-preview/token' },
    sessionConfig: config ?? undefined,
    onEvent: event => {
      if (event.type === 'audio-delta') {
        sawSound.current = true;
        setHeard(true);
      } else if (event.type === 'response-done') {
        setResponseDone(true);
      }
    },
    onError: err => {
      // The token route answers 429 when the hourly allowance is used up.
      failure.current ??= /\b429\b/.test(err.message) ? 'limit' : 'failed';
    },
  });

  const finish = useCallback(
    (outcome: Outcome) => {
      try {
        stopPlayback();
        disconnect();
      } catch {
        // Already closed.
      }
      const label = active.current;
      if (label === null) return;
      active.current = null;
      const said = { done: `Finished playing the ${label} voice.`, stopped: 'Stopped.', failed: FAILED, limit: LIMIT };
      setResult(said[outcome]);
      setRun(null);
    },
    [stopPlayback, disconnect],
  );

  function play() {
    if (!isVoice(voice)) return;
    active.current = voiceLabel;
    connectAsked.current = false;
    requested.current = false;
    sawSound.current = false;
    failure.current = null;
    setHeard(false);
    setResponseDone(false);
    setResult('');
    setConfig(buildVoicePreviewConfig(voice, getOpeningLine()));
    setRun({ label: voiceLabel });
  }

  // Connect once the hook has a session for the new config: after a press, never on mount.
  useEffect(() => {
    if (!run || connectAsked.current) return;
    connectAsked.current = true;
    connect().catch(() => {
      failure.current ??= 'failed';
    });
  }, [run, connect]);

  // Connected: ask for the line. Failed or dropped: stop and say so.
  useEffect(() => {
    if (!run) return;
    if (status === 'connected' && !requested.current) {
      requested.current = true;
      requestResponse();
    } else if (status === 'error' || (status === 'disconnected' && requested.current)) {
      finish(failure.current ?? (sawSound.current ? 'done' : 'failed'));
    }
  }, [run, status, requestResponse, finish]);

  // The voice has sent the whole line: close the connection once the last of it has played.
  useEffect(() => {
    if (!run || !responseDone) return;
    if (isPlaying) return;
    if (heard) {
      finish('done');
      return;
    }
    const id = setTimeout(() => finish('failed'), NO_AUDIO_GRACE_MS);
    return () => clearTimeout(id);
  }, [run, responseDone, isPlaying, heard, finish]);

  // Never let a sample run on. Leaving the page closes the connection too: the hook disposes its session.
  useEffect(() => {
    if (!run) return;
    const id = setTimeout(() => finish(sawSound.current ? 'done' : 'failed'), SAMPLE_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [run, finish]);

  const message = run ? (heard || isPlaying ? `Playing the ${run.label} voice.` : `Connecting to the ${run.label} voice…`) : result;

  return (
    <div className={styles.preview}>
      {run ? (
        <Button variant="secondary" onClick={() => finish('stopped')}>
          Stop
        </Button>
      ) : (
        <Button variant="secondary" onClick={play} disabled={!isVoice(voice)}>
          Hear the {voiceLabel} voice
        </Button>
      )}
      <p role="status" aria-live="polite" className={styles.previewStatus}>
        {message}
      </p>
    </div>
  );
}
