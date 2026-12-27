class_name AttackDef
extends Resource
## Alle varigheder er i physics-ticks (60 Hz). Træffet sker på tick windup + swing.
const SHORT_M := 1.05

@export var id: StringName
@export var clip: StringName
@export var clip_down: StringName   ## mod en, der ligger ned; samme tider som clip. Tom: clip bøjes ned
@export var clip_short: StringName  ## with something that reaches less than SHORT_M in clip: this in place of it; same times. Empty: clip
@export var clip_on: StringName     ## when it has landed on somebody standing, from the contact on in place of clip; same times. Empty: clip
@export var clip_back: StringName   ## thrown back by a rack: played backwards from where in clip it met it, same times
@export var clip_swing_s := 0.10    ## tid i klippet, hvor svinget begynder
@export var clip_contact_s := 0.20  ## tid i klippet, hvor træffet ser rigtigt ud
@export var clip_end_s := 0.87
@export var windup := 6
@export var swing := 3
@export var hitstop := 4
@export var recovery := 9
@export var cancel_after := 4       ## ticks inde i recovery, hvor undvig/grib må afbryde
@export var impulse_ns := 15.0
@export var reach_m := 0.9
@export var stand_m := 0.0           ## how far from him the attacker stands when it lands, m (0: from the reach)
@export var glide_m := 0.0           ## he storms up to this far with it, m (0: what the time allows)
@export var side_deg := 0.0          ## at least this far off the camera's own line he strikes from, so his back does not cover the blow
@export var stretch_m := 0.22         ## how far the back leg may pull his hips down when it is stretched to its foot, m
@export var blocked := false         ## once it has landed the thing gets no further than the body it struck lets it
@export var racks := false           ## and no further than a rack that stands in its way: that is struck, and throws it back
@export var at_head := false         ## it goes for his head by itself, and no higher when he points at it
@export var hook_deg := 0.0          ## how far round the side of his head a fist comes, from straight ahead
@export var drives_m := 0.17         ## how far a fist has driven his head when the hit stop holds them, m
@export var sinks_m := 0.0           ## and how far down it has gone by then, m
@export var bends := 0.0             ## how much of what the hardest blow does to an opponent he is seen to take, 0..1 (0: from the impulse)
@export var arc_deg := 60.0
@export var spin := Vector2.ZERO     ## a throw: how it turns in the air, rad/s; x: over forwards, y: flat round, the way the arm went

## Which way it drives his head when it goes along `dir`: a hook sends it on to the other side.
func drives(dir: Vector3) -> Vector3:
	return dir.rotated(Vector3.UP, deg_to_rad(hook_deg * 0.7))

func contact_tick() -> int:
	return windup + swing

func total_ticks(connected: bool) -> int:
	return windup + swing + recovery + (hitstop if connected else 0)

## Oversætter spillets tick til tid i klippet, så ethvert klip kan følge frame-tabellen.
func clip_time(tick: int, connected: bool) -> float:
	if tick <= windup:
		return remap(tick, 0, windup, 0.0, clip_swing_s)
	if tick <= contact_tick():
		return remap(tick, windup, contact_tick(), clip_swing_s, clip_contact_s)
	var t := tick - contact_tick()
	if connected:
		if t <= hitstop:
			return clip_contact_s
		t -= hitstop
	return remap(mini(t, recovery), 0, recovery, clip_contact_s, clip_end_s)
