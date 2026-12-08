# Glossary

## Signature action

The one vehicle-specific behaviour a child can trigger from the Drive action
button. It is part of the vehicle's character, never changes handling, and
never causes a fail.

## Action primitive

A reusable motion or effect family from which a signature action is built:
raise, tip, spin, swing, open, lights, spray, puff, bounce or tilt. Primitives
keep the behaviour system small; the vehicle's own art and sound make it feel
specific.

## Cutout rig

The moving part of a vehicle, separated from its flat side-view art into its
own transparent layer and posed around a pivot. The rest of the vehicle stays
still.

## Socket

The painted cavity or frame revealed when a cutout rig moves. It sits behind
the moving part and covers the part's rest-pose pixels, so the vehicle never
shows a duplicate part or an unpainted hole.

## Rest pose / active pose

The two end states of a cutout rig. Rest is the vehicle as painted; active is
the part after its signature move.

## Action cue

The sound that plays when a signature action toggles. Each vehicle has its own
procedural cue.

## Light world effect

Particles, glow, a small screen nudge or audio that makes an action feel
physical without changing the simulation. Light world effects never alter
speed, grip, collisions, the course or the finish.
