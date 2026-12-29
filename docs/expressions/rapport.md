# PROJECT RAPPORT — MetaPet Social Nervous System

A presentation-only extension of Project ALIVE. The shared director interprets discrete interactions through the current registered creature's inherited traits, its vitals and the recent session. It never attempts to infer the player's emotions, identity or personality.

## Capability map
- Five temperament styles: Mischievous, Affectionate, Inquisitive, Independent, Steady.
- Contextual greeting, touch, play, discovery, quiet and space responses. Recent two-expression memory avoids repetitive poses; recent accepted turns permit a familiar greeting and an optional reciprocal suggestion.
- A recent reciprocal exchange may produce one optional pet-led gesture through the existing ambient scheduler. No prompt after disengagement, no extra timer, no repeated nudging, no motion in reduced-motion mode.
- Repeated high-intensity gestures increment a bounded stimulation value which decays with elapsed time. Gentle input reduces it. High stimulation and low vitals select quieter cues. Giving space suppresses ambient cues for eight seconds without writing care state.
- Five shared original choreography cues: reciprocal bow, cheeky wag, shared discovery, double echo, settle. They use the existing expression contract and sampler for Auralia, Evolved and Geometry, with anticipation, peak, and return to neutral.
- A mobile-friendly panel provides keyboard-accessible equivalents to direct gestures and a reset. Suggestions are optional and have no streak, score, reminder, penalty or exclusive unlock.
- Rhythm recognition, recording, existing learned habits, wardrobe, evolution and care priority are respected. No new dependency, model, microphone, camera, remote service, identifier, storage key or save migration.

## Verification
Run `npm test -- --run src/pet/alive/social.test.ts src/pet/alive/SocialPlay.test.tsx src/pet/alive/director.test.ts src/pet/alive/AliveContext.test.tsx src/pet/alive/livingInteractions.test.ts`.
Run normal lint/build and `node scripts/verify-alive.mjs` on the candidate.
Follow [the public release checklist](../deployment/metapet-public-release.md) before promoting.
At phone and desktop widths, check all three forms: gestures, buttons, repeated greetings, reciprocal play, calm/space, reduced motion, pause, recording, touch scrolling, critical needs and evolution. Watch for clipping and frame drops. Verify no new storage or outbound requests are introduced by social play. Verify a body forge and Vimana round trip as required by the public checklist.

Session state belongs to the mounted director only and resets on remount or Reset session. It is not a claim of sentience or clinical social evaluation. No penalties or welfare consequences follow from ending a session.
