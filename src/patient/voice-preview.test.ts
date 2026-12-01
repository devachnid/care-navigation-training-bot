import { describe, expect, it } from 'vitest';
import { VOICES } from '@/scenarios/types';
import { SAMPLE_LINE, buildVoicePreviewConfig, isVoice, sampleLine } from './voice-preview';

describe('voice sample', () => {
  it('speaks the opening line in the chosen voice, with the call’s accent', () => {
    const config = buildVoicePreviewConfig('cedar', 'Hello, is that the surgery?');
    expect(config.voice).toBe('cedar');
    expect(config.instructions).toContain('"Hello, is that the surgery?"');
    expect(config.instructions).toContain('South Wales accent');
  });

  it('uses a stock line when the opening line is empty or only spaces', () => {
    expect(sampleLine('')).toBe(SAMPLE_LINE);
    expect(sampleLine('   \n ')).toBe(SAMPLE_LINE);
    expect(sampleLine(undefined)).toBe(SAMPLE_LINE);
    expect(buildVoicePreviewConfig('coral', null).instructions).toContain(SAMPLE_LINE);
  });

  it('tidies the line and keeps it within the opening line’s limit', () => {
    expect(sampleLine('  Hello,\n\n  doctor  ')).toBe('Hello, doctor');
    expect(sampleLine('a'.repeat(600))).toHaveLength(500);
  });

  it('knows every voice the scenario editor offers, and nothing else', () => {
    for (const v of VOICES) expect(isVoice(v)).toBe(true);
    expect(isVoice('onyx')).toBe(false);
    expect(isVoice('')).toBe(false);
  });
});
