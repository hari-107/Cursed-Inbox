# Requirements: Cursed Inbox

## Introduction
A haunted email client for the Kiroween "Costume Contest" category. The UI itself
is the costume: it visibly decays in response to how long messages go unanswered.

## Requirement 1: Time and decay
**User story:** As a user, I want unanswered emails to age in front of me, so that neglect feels tangible.

1. THE SYSTEM SHALL advance in-world time by 1 hour per real second while the page is open.
2. WHEN the page is reopened THE SYSTEM SHALL advance time by the real time elapsed since the last save.
3. THE SYSTEM SHALL compute each open email's decay as `ageHours / 504`, clamped to 0–1.
4. WHEN an email's decay reaches 1 THE SYSTEM SHALL mark it RISEN, move it to the top of the inbox and announce it.

## Requirement 2: Visual haunting
**User story:** As a user, I want the interface to look worse the longer I ignore it.

1. WHILE decay increases THE SYSTEM SHALL apply sepia, blur, tilt, blood drips and (above 0.45) cracks to the email row.
2. WHILE decay is above 0.15 THE SYSTEM SHALL corrupt sender, subject and body text with glyphs and combining marks, deterministically per email.
3. THE SYSTEM SHALL show a haunt meter equal to total decay divided by total emails.
4. WHILE the candle is on THE SYSTEM SHALL darken the screen except for a flickering light at the pointer whose radius shrinks as haunt rises.
5. WHILE an email's decay is above 0.5 THE SYSTEM SHALL occasionally show floating whispers from it.

## Requirement 3: Answering
**User story:** As a user, I want replying to feel like a release.

1. WHEN the user submits a non-empty reply THE SYSTEM SHALL burn the letter into particles that fly to the Graveyard folder.
2. WHEN the user submits an empty reply THE SYSTEM SHALL shake the form and show "The dead want words, not silence."
3. WHEN an email is answered THE SYSTEM SHALL store the reply and the hours waited, and show it as a tombstone in the Graveyard.

## Requirement 4: Sound and voice (opt-in)
1. WHEN the user enables sound THE SYSTEM SHALL play a generated drone and a heartbeat whose tempo rises with haunt.
2. WHEN the user enables spoken whispers THE SYSTEM SHALL read whispers aloud at most once every 10 seconds.

## Requirement 6: Live Gmail mode
**User story:** As a user, I want my real unanswered email to haunt me, so the costume is about my own inbox.

1. WHEN the user clicks "Haunt my Gmail" THE SYSTEM SHALL request read and compose access through Google sign-in, in the browser only.
2. THE SYSTEM SHALL show inbox threads from the last 90 days where a message arrived after the user's last sent reply, aged from the first such message.
3. WHILE connected THE SYSTEM SHALL re-sync every 20 seconds, add new threads, bury threads answered in Gmail, and revive buried threads that receive a new message.
4. WHEN the user answers a thread THE SYSTEM SHALL save the reply as a Gmail draft in that thread and SHALL NOT send it.
5. WHEN the user disconnects THE SYSTEM SHALL revoke the access token and clear the stored graveyard.

## Requirement 5: Quality
1. THE SYSTEM SHALL persist state in localStorage and SHALL still run if storage is unavailable.
2. THE SYSTEM SHALL support keyboard navigation (↑/↓, j/k, L, Ctrl+Enter).
3. WHERE the user prefers reduced motion THE SYSTEM SHALL disable all animation and particles.
4. THE SYSTEM SHALL render usably at 400px width.
