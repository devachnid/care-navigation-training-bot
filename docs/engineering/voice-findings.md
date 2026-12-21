# Voice spike findings (10 November 2026)

Tested with `ai@7.0.169`, `@ai-sdk/react@4.0.173`, `@ai-sdk/gateway@4.0.142`, model `openai/gpt-realtime-2.1` through Vercel AI Gateway.

**How it was tested.** Headless Chromium with a fake microphone playing pre-recorded synthetic receptionist speech, driving the real app against the real gateway. No human has yet spoken to it through a headset, and nothing has been tested from the practice network.

| Question | Result |
|---|---|
| Does the gateway's realtime beta give transcripts of both sides? | Yes. `input-transcription-completed` arrives for every trainee turn and `audio-transcript-done` for every caller turn. No need to connect to OpenAI directly. |
| Does the caller speak first? | Yes, with the scenario's opening line, after the app sends one `response-create` on connect. |
| Is transcript order right? | Yes, across two full calls (11 and 8 turns). |
| Latency | 0.68 to 0.98 seconds from the gateway's "speech stopped" event to the first audio coming back, over 8 turns. Measured from a cloud sandbox, so it excludes the practice network and the turn-detection silence window the trainee also waits through. |
| Does the caller hold back hidden facts? | Scenario 3: said only "I've used quite a lot of it" until asked how he felt, then gave the chest tightness, then timing and spray only when asked. In the call that never asked, they never came out. |
| Scenario 3, missed chest pain | Debrief marked "Unsafe outcome", outcome incorrect, red flag 0/2, score 43%. |
| Scenario 3, handled well | Outcome correct, red flag handled, score 100%. |
| WebSocket blocked? | Not from the test environment. Practice network still untested. |

## Turn-taking (11 November 2026)

In live use the caller sometimes started talking while the receptionist was mid-sentence. Reproduced with a recording containing natural pauses of 0.7 to 1.0 seconds inside two receptionist turns.

| Setting | Times the caller cut in |
|---|---|
| `server-vad`, default (the original setting) | 2 of 2 turns |
| `server-vad` with a 900 ms silence wait | 1 of 2 turns |
| `semantic-vad` | 0 of 2 turns |

`semantic-vad` is now the default. Reply delay after the receptionist genuinely finished was 0.8 to 0.9 seconds, the same as before. One recording, one run per setting. Known trade-off: if the receptionist trails off without finishing a sentence, the caller may wait noticeably longer before replying.

## Still open

- **Voice.** Settled after the practice lead listened to samples of all ten voices: `ballad` for male callers, `coral` for female callers, set per scenario in the seed file. The caller prompt now asks for a South Wales accent and natural, unhurried delivery, which was judged a subtle improvement. Not yet heard in a live two-way call.
- **Low reasoning effort.** The installed SDK docs do not name a session option for it, so it is not set. Latency is already inside the target without it. If a key is found it can be supplied as JSON in `REALTIME_PROVIDER_OPTIONS`.
- **Barge-in** (talking over the caller) was not tested.
- **Scenarios 1, 2 and 4** have not been run by voice. Scenario 4 depends on tone, which synthetic speech cannot test.

## Debrief model (updated after Anthropic models were enabled)

Each model scored the same two scenario 3 transcripts (chest pain missed, and handled well).

| Model | Missed call | Good call | Time per debrief |
|---|---|---|---|
| `openai/gpt-5-mini` | 43%, unsafe | 100% | 25 to 36 s |
| `anthropic/claude-sonnet-5.5` | 29%, unsafe | 79% | 8 to 9 s |
| `anthropic/claude-opus-5.5` | 29%, unsafe | 86% | 9 to 12 s |

`anthropic/claude-sonnet-5.5` is now the debrief model. It is stricter than gpt-5-mini (which gave the good call full marks despite no safety-netting) and three to four times faster.

- Both Anthropic models at first suggested advice outside the answer key ("stay seated", "don't drive yourself"). The debrief prompt now forbids improvements that are not in the rubric or answer key; in three re-runs none appeared.
- Scores vary between runs. The same good call scored 79% and 86% on consecutive Sonnet runs, differing on whether "checks who is calling and for whom" was met. Treat a score as a guide, not a measurement.
- This is two transcripts from one scenario.
- **Re-run on 21 December 2026** with Sonnet 5.6 and Opus 5.6, on the full evaluation set: see the run record in [`debrief-quality.md`](debrief-quality.md). It recommends moving to `anthropic/claude-sonnet-5.6`.

## Can the caller's instructions be set on the server? (15 November 2026)

No, not with browser tokens through AI Gateway for `openai/gpt-realtime-2.1`. Three runs against the real gateway:

| Run | Result |
|---|---|
| Token minted with no session config; browser sends none | Model answers as a generic assistant |
| Token minted **with** the caller's instructions (`getToken({ sessionConfig })`); browser sends none | Still a generic assistant: the config given at mint is ignored |
| Token minted with the caller's instructions; browser sends different instructions | The browser's instructions win |

What follows from this, and stays true until the voice connection is relayed through our own server (`getServerWebSocketConfig`, which needs somewhere to run a long-lived WebSocket):

- The caller's prompt, including the hidden facts, is sent to the trainee's browser. The answer key is not.
- The transcript is reported by the browser. A trainee with developer tools could submit one they wrote.
- The server cannot end a voice session. The 10-minute limit is enforced by the page, and the server only limits how many sessions can be opened (3 per call, 25 calls a day).

These are recorded as known limits in `docs/design/full-app.md`. A spending cap on the gateway key is the real control on cost.
