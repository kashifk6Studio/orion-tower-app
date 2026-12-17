---
name: k6-apps-product-sense
description: Expert "think it through first" check for K6 apps, including a live check of the latest market and tool updates. Use BEFORE building any feature or screen, and again before handing a build to Kashif, so small connected things (same control = same behaviour, no risky defaults, every request has a route, conversations keep context) are right the first time.
---
# K6 product sense: think like a professional businessman AND a senior software engineer

Kashif (14 Dec 2026): "These small things should already be known to an expert. Think first, then develop.
Everything small must connect." He should never have to point out these things. Run this before coding
(add the answers to the plan) and again before delivery (tick each line in the QA report).

## 0. Check what is new right now (live, every time, before building)
Kashif (14 Dec 2026): check the latest market updates in real time before building anything.
- Search the web now (not memory) for: the newest stable versions and known problems of the packages and
  tools you will use; Android / Flutter / Google / Cloudflare / Claude changes that affect this feature
  (permissions, store rules, prices, limits, end-of-life notices); how the best current apps solve the same
  thing (voice assistants, money apps, chat UIs) so the design matches what people now expect.
- Write 3 to 5 lines in the plan: what you checked, the date, what changed, and what you will do because of it.
- If something important changed (a price, a rule, a package retired), tell Kashif in plain words before building.

## 1. Walk 5 real moments first (as Kashif, busy, on his Pixel 7)
Write 5 short real scenarios in his words (Roman Urdu / Urdu / English mix): the normal case, a correction
("nahin, ye income hai"), a mistake he wants undone, a missing detail (no amount, unknown account),
and a bad moment (no internet, pocket on the wrong side, phone call in between). Follow each one tap by tap
through the design. Any step where he would be stuck, confused or surprised = fix the design before coding.

## 2. Consistency: same thing, same behaviour, everywhere
- The same control works the same in every place it appears. Example: K6 mic on Home and the bubble:
  ONE TAP = K6 listens, answers in text AND speaks; PRESS AND HOLD = talk while holding, text reply only.
  Typing = silent. A new place with a mic follows the same rule.
- Same words, icons, colours and order for the same action (Yes / Edit / No, Undo, Close) on every screen.
- When you change one place, search for every other place with the same job and change it too
  (grep the code; check the design board). Say in the delivery which places you checked.

## 3. Money and data: no silent guesses
- Never default a choice that changes money or data (K6 Studio vs Personal side, pocket, income vs
  expense, date far away). Take it from his own words, otherwise make him choose. Example bug (14 Dec):
  the new-pocket form started on K6 Studio, so "Personal" was lost and minus 6,000 was saved.
- Every kind of request needs its own route. Opening a pocket with an opening balance is NOT income or
  expense. List all intents (add, change, remove, open pocket, transfer, ask, undo) and check each has a path.
- Plain app code checks what the AI proposes; the AI's action is never trusted on its own.
- Nothing saves without the confirm card; every save can be undone; nothing is deleted, only marked removed.
- He must be able to find and fix a wrong entry himself (tap it, remove it, Undo).

## 4. Conversations and dead ends
- When K6 asks a question, he can answer right there (voice, tap or typing) and K6 remembers what came before.
  A follow-up changes the same card; it never starts over.
- No dead ends: every state has a clear next action (Yes / Edit / No / Close / speak again). A card that can be
  saved always shows Yes.
- Listening stops when HE is done (pauses do not cut him off), with a clear stop button and a safety time cap.
- Test or proof screens must say plainly that they save nothing, and are replaced when the real feature ships.
  Tell Kashif which parts are still test-only.

## 5. Screens on a real phone
Pixel 7 with 3-button AND gesture bars, a small phone, big text: nothing under the tab bar, the phone bars or
the keyboard; toasts never cover the type / speak bar or buttons. (Layout test + screenshot check.)

## 6. Delivery check (add to every handover)
- Which of sections 2 to 5 this build touched, and what was checked.
- What is still not connected or still test-only, in plain words, BEFORE he finds it.
- New lesson from his feedback? Add it to this skill in the same pull request.
