# Next update

## He should meet the crab by chance, not by plan

Seen in a Day 1 run: the moment he had a berry in his pocket and the crab was
anywhere within 1200px, he stopped what he was doing and walked straight at it.
The crab stands stillish and the branch fires every frame, so the meeting is
guaranteed rather than lucky. It reads as a fetch quest, not as an animal he
bumped into.

Where it lives now (game.js):

- `deliberate()` — the `// the crab keeps watching him` branch sets `goToCrab()`
  as soon as `G.crab` is 1200px away and he holds a berry.
- `goToCrab()` — a full walking plan to the crab.
- `updateCrab()` — the crab only drifts 16–34 px/s for 1.2–3.2s at a time, so it
  loiters on the same patch of sand and can never surprise him.

What the next update should do:

- Delete the crab plan. No intentional walk to it, ever.
- The meeting happens when the crab's own wandering brings it to him: within a
  short radius while he is busy with something else (sitting, resting, eating,
  tending a fire, watching the water) or simply passing close enough for him to
  notice. A one-time "something is watching him" beat, not a queue entry.
- Make the crab genuinely roam — wider wander, and if it is fed it follows him.
  Before it is fed it should keep its distance and be hard to corner.
- Kindness becomes an offer he can only make in that accidental moment: he has a
  berry, the crab is at his feet, he holds it out. If he has no food in that
  moment, the chance passes and may not come again that day.
- Keep it unlearnable by brute force: a crab he spooks scuttles off and stays
  wary for a while, so feeding it is earned rather than farmed.
- Same principle for the rest of the island as it grows: creatures and one-off
  sights are found by being in the right place, not targeted from 1200px away.
  (The monolith deliberately stays a goal — that one is the ending.)
