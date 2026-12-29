class_name PoseLib
## Every key pose in the game, right-handed. Blocked in like an animator would and tuned from contact sheets.
## Character space: +Z ahead, +X to the character's left. In an AttackDef the swing starts at clip_swing_s and lands at
## clip_contact_s; those times are the second and third column of the comments here.

const REST := {"hips": Vector3(0.0, 0.84, -0.03), "hr": Vector3(6, -28, 0), "cr": Vector3(6, -4, 0), "hd": Vector3(4, 0, 0),
	"lf": Vector3(0.14, 0.1, 0.13), "lfr": Vector2(0, 12), "rf": Vector3(-0.14, 0.1, -0.2), "rfr": Vector2(0, -25)}


static func _rest(t: float, more := {}) -> Dictionary:
	var p := REST.duplicate()
	p["t"] = t
	p.merge(more, true)
	return p


## A pole at somebody on the floor: up over the strong shoulder, clear of the head, then round and down along the floor
## with the hips going after it. The same times as the flat blow it stands in for; `big` is how much there is behind it.
static func _long_down(rest: Dictionary, swing: float, contact: float, end: float, big: float) -> Array:
	return [
		_rest(0.0, rest),
		{"t": swing, "e": "out", "hips": Vector3(-0.07, 0.8, -0.05 - 0.03 * big), "hr": Vector3(-2, -50 - 14 * big, 0), "cr": Vector3(-8, -28 - 10 * big, -4), "hd": Vector3(20, 0, 0), "lf": Vector3(0.16, 0.1, 0.3 + 0.04 * big),
			"prop": Vector3(-0.42, 1.42 + 0.06 * big, -0.04 - 0.08 * big), "tip": Vector3(-0.4, 0.75, -0.6)},
		{"t": lerpf(swing, contact, 0.5), "e": "in", "hips": Vector3(0.0, 0.72, 0.06), "hr": Vector3(16, -20, 0), "cr": Vector3(14, -12, 0), "prop": Vector3(-0.42, 1.1, 0.56), "tip": Vector3(-0.9, 0.35, 0.3)},
		{"t": contact, "e": "lin", "hips": Vector3(0.08, 0.62 - 0.05 * big, 0.1), "hr": Vector3(24, 34, 0), "cr": Vector3(20, 28, 0), "hd": Vector3(34, 0, 0), "rfr": Vector2(24, -20),
			"prop": Vector3(0.28, 0.6, 0.66), "tip": Vector3(-0.5, -0.37, 0.88)},
		# and on along the floor, for as far as its weight takes it
		{"t": lerpf(contact, end, 0.18), "e": "out", "hips": Vector3(0.1, 0.64 - 0.05 * big, 0.1), "hr": Vector3(22, 50, 0), "cr": Vector3(18, 36, 0), "prop": Vector3(0.5, 0.64, 0.64), "tip": Vector3(0.15, -0.3, 0.94)},
		{"t": lerpf(contact, end, 0.45), "hips": Vector3(0.0, 0.72, 0.04), "hr": Vector3(16, 6, 0), "cr": Vector3(12, 8, 0), "hd": Vector3(16, 0, 0), "rfr": Vector2(0, -25), "prop": Vector3(0.1, 0.92, 0.6), "tip": Vector3(0.1, 0.3, 0.9)},
		_rest(end, rest),
	]


## A loaded bar at somebody on the floor, see "bar_swing".
static func _bar_down(rest: Dictionary, swing: float, contact: float, end: float) -> Array:
	return [
		_rest(0.0, rest),
		_with(_with(_behind(-40, -4, -14, -10), _bar(Vector3(-0.04, 0.8, -0.1), -50, 0.36, 1.62, 0, 24)), {"t": swing, "e": "out", "lf": Vector3(0.18, 0.1, 0.36), "hd": Vector3(16, 0, 0), "rfr": Vector2(0, -40)}),
		_with(_with(_behind(-4, 20, 4, 14), _bar(Vector3(0.02, 0.72, 0.06), 6, 0.5, 1.35, 6, 14)), {"t": lerpf(swing, contact, 0.5), "e": "in"}),
		_with(_with(_behind(34, 26, 20, 16), _bar(Vector3(0.08, 0.58, 0.14), 52, 0.5, 0.74, 12, -26)), {"t": contact, "e": "lin", "hd": Vector3(30, 0, 0), "rfr": Vector2(30, -20)}),
		_with(_with(_behind(48, 22, 28, 12), _bar(Vector3(0.1, 0.6, 0.14), 76, 0.5, 0.78, 12, -20)), {"t": lerpf(contact, end, 0.2), "e": "out"}),
		_with(_with(_behind(8, 14, 8, 6), _bar(Vector3(0.04, 0.7, 0.06), 14, 0.46, 0.9, 4, -6)), {"t": lerpf(contact, end, 0.5), "hd": Vector3(12, 0, 0), "rfr": Vector2(0, -25)}),
		_rest(end, rest),
	]


## The chair held by its back on straight arms, castors outermost: he, his arms and the chair go round as one piece, so
## where it goes is given by how far round it points (degrees, minus: to his right), how high the castors point (degrees
## above level), how high the hands are and how far out from the hips (m). `lag`: how far its castors trail behind the
## hands that pull it round (degrees).
static func _slung(hips: Vector3, yaw: float, up: float, height: float, out := 0.46, lag := 0.0) -> Dictionary:
	var arm := Vector3(yaw, height, out)
	return {"hips": hips, "arm": arm, "prop": PoseClip.arm_end(hips, arm), "pr": Vector3(CHAIR_TILT - 90.0 - up, yaw - lag, 0)}

const CHAIR_TILT := 60.0           ## how far the thumbs lean from the chair's back, as in its build.gd


## A bar across him in both hands, the middle of them `out` ahead of his hips the way his chest is turned (`yaw`, minus: to his
## right) and `height` up. `turn`: how much further round than the chest its far end is, `up`: how far that points above level
## (degrees). It goes round with him and never through him.
static func _bar(hips: Vector3, yaw: float, out: float, height: float, turn := 0.0, up := 0.0) -> Dictionary:
	var tip := Vector3.LEFT.rotated(Vector3.BACK, -deg_to_rad(up)).rotated(Vector3.UP, deg_to_rad(yaw + turn))
	var hand := Vector3(0.0, height, out).rotated(Vector3.UP, deg_to_rad(yaw)) + tip * BAR_HANDS
	var arm := Vector3(rad_to_deg(atan2(hand.x, hand.z)), hand.y, Vector2(hand.x, hand.z).length())
	return {"hips": hips, "arm": arm, "prop": PoseClip.arm_end(hips, arm), "tip": tip}

const BAR_HANDS := 0.22            ## half as far as it is between his hands, m


## He hangs back from what he swings, so far (degrees) and the way his hips and chest are turned: his weight against its.
static func _hangs(hips_yaw: float, chest_yaw: float, back: float) -> Dictionary:
	return {"hr": Vector3(-0.4 * back, hips_yaw, 0), "cr": Vector3(-0.6 * back, chest_yaw, 0)}


## A bar that has met a rack, for a clip that is played backwards from there: it is thrown back over him and he goes with it, back
## hollow, then down in his knees under it until he has it, and up. `gone` is when it has left the rack, `there` is it against it.
static func _thrown_back(bar: Dictionary, gone: float, there: Dictionary) -> Array:
	return [
		_rest(0.0, bar),
		_with(_with(_behind(-10, 14, 0, 10), _bar(Vector3(0.0, 0.64, -0.06), -4, 0.46, 0.84, 0, 4)), {"t": gone * 0.4, "hd": Vector3(12, 0, 0)}),
		_with(_with(_hangs(-16, -6, 30), _bar(Vector3(-0.02, 0.72, -0.12), -14, 0.42, 1.2, 0, 14)), {"t": gone * 0.8, "hd": Vector3(-10, 0, 0)}),
		_with(_with(_hangs(-10, -4, 22), _bar(Vector3(0.0, 0.71, -0.02), -5, 0.44, 1.2, 0, 14)), {"t": gone, "hd": Vector3(-6, 0, 0)}),
		_with(there.duplicate(), {"e": "in"}),
	]


static func _with(p: Dictionary, more: Dictionary) -> Dictionary:
	p.merge(more, true)
	return p


## The trunk behind a blow: how far round the hips are and how much further the chest, and how far each of them leans
## ahead (degrees). Ahead is at the other one and not the way they are turned: with pitch alone he would bow to the side.
static func _behind(hips_yaw: float, hips_lean: float, chest_yaw: float, chest_lean: float) -> Dictionary:
	var a := deg_to_rad(hips_yaw)
	var b := a + deg_to_rad(chest_yaw)
	return {"hr": Vector3(hips_lean * cos(a), hips_yaw, hips_lean * sin(a)), "cr": Vector3(chest_lean * cos(b), chest_yaw, chest_lean * sin(b))}


## A man in both hands, `arm` as in PoseClip, with `trunk` from _behind.
static func _heaved(hips: Vector3, arm: Vector3, trunk: Dictionary, more: Dictionary) -> Dictionary:
	return _with(_with(trunk, {"hips": hips, "arm": arm, "prop": PoseClip.arm_end(hips, arm)}), more)


## He cannot stand still with 75 kg on his arms: it sinks, and his knees and the head end with it, his face goes down between
## his shoulders; then he drops in under it, heaves it back up with his legs and puts the other foot back to stand on.
## `side` 1: his weight goes over on the left foot meanwhile, -1: on the right one. `at`: when it begins, s.
static func _tires(man: Dictionary, at: float, side: float) -> Array:
	var back := {"lf": Vector3(0.24, 0.1, 0.12), "lfr": Vector2(0, 24), "rf": Vector3(-0.25, 0.1, -0.3), "rfr": Vector2(0, -42)} if side > 0.0 \
		else {"lf": Vector3(0.26, 0.1, -0.24), "lfr": Vector2(0, 38), "rf": Vector3(-0.24, 0.1, 0.14), "rfr": Vector2(0, -26)}
	var stands := man.merged(back, true)
	return [
		_with(_rest(0.0, man), {"t": at + 0.95, "e": "io", "hips": Vector3(0.07 * side, 0.62, -0.1), "hr": Vector3(-2, -4 - 8 * side, 7 * side), "cr": Vector3(-6, 2, -12 * side), "hd": Vector3(46, 0, 0), "prop": Vector3(0.05 * side, 0.88, 0.45), "pr": Vector3(0, 6 * side, 14)}),
		_with(_rest(0.0, man), {"t": at + 1.1, "e": "io", "hips": Vector3(0.04 * side, 0.57, -0.08), "hr": Vector3(2, -4, 3 * side), "cr": Vector3(-4, 2, -4 * side), "hd": Vector3(20, 0, 0), "prop": Vector3(0.03 * side, 0.85, 0.46), "pr": Vector3(0, 0, 16)}),
		_with(_rest(0.0, stands), {"t": at + 1.32, "e": "out", "hips": Vector3(-0.03 * side, 0.77, -0.12), "hr": Vector3(-14, -4, -4 * side), "cr": Vector3(-22, 2, 6 * side), "hd": Vector3(-24, 0, 0), "prop": Vector3(0.0, 1.13, 0.33), "pr": Vector3(0, -4 * side, 42)}),
		_with(_rest(0.0, stands), {"t": at + 1.65, "e": "io"}),
	]


## The chair at somebody on the floor: slung up behind the strong shoulder, round and down on him, castors first, with
## the back and the knees going after it.
static func _wide_down(rest: Dictionary, swing: float, contact: float, end: float) -> Array:
	return [
		_rest(0.0, rest),
		_with(_slung(Vector3(-0.02, 0.78, -0.02), -56, -20, 1.2, 0.44), {"t": swing * 0.45, "e": "in", "hr": Vector3(2, -36, 0), "cr": Vector3(-4, -14, 0), "lf": Vector3(0.18, 0.1, 0.34)}),
		_with(_slung(Vector3(-0.06, 0.8, -0.1), -112, 32, 1.4, 0.4), {"t": swing, "e": "out", "hr": Vector3(-4, -70, 0), "cr": Vector3(-6, -34, 0), "hd": Vector3(16, -20, 0)}),
		_with(_slung(Vector3(0.0, 0.76, 0.04), -62, 12, 1.32, 0.46), {"t": lerpf(swing, contact, 0.5), "e": "in", "hr": Vector3(10, -36, 0), "cr": Vector3(8, -20, 0)}),
		_with(_slung(Vector3(0.02, 0.56, 0.12), -8, -38, 0.8, 0.6), {"t": contact, "e": "lin", "hr": Vector3(26, 0, 0), "cr": Vector3(22, -4, 0), "hd": Vector3(30, 0, 0), "rfr": Vector2(24, -20)}),
		_with(_slung(Vector3(0.04, 0.57, 0.13), 22, -36, 0.8, 0.6), {"t": lerpf(contact, end, 0.15), "e": "out", "hr": Vector3(24, 16, 0), "cr": Vector3(20, 6, 0)}),
		_with(_slung(Vector3(0.01, 0.68, 0.06), 4, -40, 0.98, 0.52), {"t": lerpf(contact, end, 0.4), "hr": Vector3(18, 0, 0), "cr": Vector3(12, 2, 0), "hd": Vector3(20, 0, 0)}),
		_with(_slung(Vector3(0.0, 0.77, 0.04), 2, -58, 1.1, 0.42), {"t": lerpf(contact, end, 0.72), "hr": Vector3(4, -6, 0), "cr": Vector3(-6, 3, 0), "hd": Vector3(6, 0, 0), "rfr": Vector2(0, -25)}),
		_rest(end, rest),
	]


## Up and pointed, and from 0.1 on what one shot does: it jumps back in his hands by `kick`, his shoulders go with it, and it comes down again.
static func _aim(rest: Dictionary, at: Dictionary, kick: Vector3, gives: float) -> Array:
	var trunk: Vector3 = at["cr"]
	return [
		_rest(0.0, rest),
		_rest(0.1, at),
		{"t": 0.13, "e": "out", "cr": trunk + Vector3(-gives, -gives * 0.4, 0), "hd": Vector3(-gives * 0.3, 0, 0), "prop": at["prop"] + kick},
		{"t": 0.2, "cr": trunk + Vector3(-gives * 0.6, -gives * 0.2, 0), "prop": at["prop"] + kick * 0.7},
		_rest(0.4, at),
		_rest(0.5, at),
	]


## See "spray". `kick`: how far it jumps back in his hands.
static func _spray(rest: Dictionary, at: Dictionary, kick: Vector3) -> Array:
	var trunk: Vector3 = at["cr"]
	var braced := at.duplicate()
	braced["cr"] = trunk + Vector3(14, 2, 0)
	return [
		_rest(0.0, rest),
		_rest(0.133, at),
		{"t": 0.183, "e": "out", "cr": trunk + Vector3(-22, -6, -3), "hd": Vector3(-6, 0, 0), "prop": at["prop"] + kick},
		_rest(0.35, braced),
		{"t": 0.43, "cr": trunk + Vector3(9, -2, 1), "prop": at["prop"] + kick * 0.15},
		_rest(0.51, braced),
	]


## What he has over his head straight down on somebody on the floor: up with it first and back over his head, then his knees
## give and it goes all the way, upside down, and stays there for a moment.
static func _over_down(rest: Dictionary, swing: float, contact: float, end: float) -> Array:
	return [
		_rest(0.0, rest),
		_with(_behind(-20, -12, -6, -14), {"t": swing, "hips": Vector3(-0.02, 0.85, -0.02), "hd": Vector3(14, 0, 0), "lf": Vector3(0.32, 0.1, 0.04), "lfr": Vector2(0, 36), "prop": Vector3(0.0, 1.98, -0.24), "pr": Vector3(-122, 0, 0), "rfr": Vector2(16, -30)}),
		_with(_behind(-6, 10, -2, 10), {"t": lerpf(swing, contact, 0.5), "e": "in", "hips": Vector3(0.02, 0.74, 0.04), "prop": Vector3(0.0, 1.62, 0.6), "pr": Vector3(-30, 0, 0)}),
		_with(_behind(2, 46, 0, 30), {"t": contact, "e": "lin", "hips": Vector3(0.04, 0.62, -0.08), "hd": Vector3(8, 0, 0), "prop": Vector3(0.0, 0.62, 0.96), "pr": Vector3(76, 0, 0), "rfr": Vector2(30, -24)}),
		_with(_behind(2, 44, 0, 28), {"t": lerpf(contact, end, 0.3), "e": "out", "hips": Vector3(0.04, 0.63, -0.08), "prop": Vector3(0.0, 0.8, 0.9), "pr": Vector3(58, 0, 0)}),
		_with(_behind(0, 12, 0, 4), {"t": lerpf(contact, end, 0.7), "hips": Vector3(0.02, 0.74, 0.02), "hd": Vector3(8, 0, 0), "prop": Vector3(0.0, 1.3, 0.72), "pr": Vector3(-40, 0, 0), "rfr": Vector2(0, -25)}),
		_with(_behind(0, 2, 0, -2), {"t": lerpf(contact, end, 0.85), "hips": Vector3(0.01, 0.79, 0.01), "prop": Vector3(0.0, 1.86, 0.4), "pr": Vector3(-60, 0, 0), "rfr": Vector2(0, -25)}),
		_rest(end, rest),
	]


## Something flat at somebody on the floor: up over his head on its edge, and then down on him with the whole face of it. What is so
## broad that it would come down in his own lap that way lands on its lower edge.
static func _shield_down(rest: Dictionary, swing: float, contact: float, end: float, on_edge := false) -> Array:
	var hit := _with(_behind(2, 50, 0, 32), {"e": "lin", "hips": Vector3(0.04, 0.58, -0.12), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 0.39, 0.98), "pr": Vector3(98, 0, 0), "rfr": Vector2(30, -24)})
	if on_edge:
		hit.merge({"hips": Vector3(0.04, 0.6, -0.04), "cr": Vector3(12, 0, 0), "hd": Vector3(12, 0, 0), "prop": Vector3(0.0, 0.66, 0.9), "pr": Vector3(-8, 0, 0)}, true)
	return [
		_rest(0.0, rest),
		_with(_behind(-14, -4, -4, -6), {"t": swing * 0.5, "e": "in", "hips": Vector3(-0.01, 0.79, -0.04), "hd": Vector3(10, 0, 0), "lf": Vector3(0.34, 0.1, 0.02), "lfr": Vector2(0, 40), "prop": Vector3(0.0, 1.5, 0.42), "pr": Vector3(-24, 0, 0)}),
		_with(_behind(-20, -10, -6, -14), {"t": swing, "e": "out", "hips": Vector3(-0.02, 0.85, -0.03), "hd": Vector3(14, 0, 0), "prop": Vector3(0.0, 1.92, 0.1), "pr": Vector3(-52, 0, 0), "rfr": Vector2(16, -30)}),
		_with(_behind(-6, 10, -2, 10), {"t": lerpf(swing, contact, 0.5), "e": "in", "hips": Vector3(0.02, 0.74, 0.04), "prop": Vector3(0.0, 1.5, 0.66), "pr": Vector3(-20 if on_edge else 34, 0, 0)}),
		_with(hit.duplicate(), {"t": contact}),
		_with(hit, {"t": lerpf(contact, end, 0.35), "e": "io"}),
		_with(_behind(0, 14, 0, 8), {"t": lerpf(contact, end, 0.7), "hips": Vector3(0.01, 0.72, 0.0), "hd": Vector3(8, 0, 0), "prop": Vector3(0.0, 0.92, 0.66), "pr": Vector3(-12 if on_edge else 20, 0, 0), "rfr": Vector2(0, -25)}),
		_rest(end, rest),
	]


static func all() -> Dictionary:
	var fists := {"lh": Vector3(0.16, 1.34, 0.3), "rh": Vector3(-0.2, 1.3, 0.12)}
	var long := {"cr": Vector3(6, 4, 0), "prop": Vector3(-0.16, 1.0, 0.3), "tip": Vector3(0.3, 0.75, 0.6)}
	var one := {"cr": Vector3(4, -4, 0), "prop": Vector3(-0.3, 1.08, 0.3), "tip": Vector3(0.05, 1.0, 0.15), "lh": Vector3(0.26, 1.15, 0.24)}
	# by its back before him on all but straight arms, seat and castors out from his knees, hips under it and his back leaning away from it
	var wide := _with(_slung(Vector3(0.0, 0.8, 0.04), 0, -70, 1.12, 0.36), {"hr": Vector3(-2, -10, 0), "cr": Vector3(-14, 4, 0)})
	# hugged to his chest, on the way up
	var chest := {"hips": Vector3(0.0, 0.74, -0.06), "hr": Vector3(-6, -6, 0), "cr": Vector3(-14, 4, 0), "lf": Vector3(0.2, 0.1, 0.12), "rf": Vector3(-0.2, 0.1, -0.14), "prop": Vector3(0.0, 1.02, 0.36), "pr": Vector3(-90, 0, 0)}
	# with its back to whoever comes, as a shield, and its castors out in front of his shins
	var guard_wide := {"hips": Vector3(0.0, 0.78, -0.02), "hr": Vector3(4, -8, 0), "cr": Vector3(6, 4, 0), "prop": Vector3(0.0, 1.16, 0.6), "pr": Vector3(40, 0, 0)}
	# a man by his shirt and his belt, up on the slant before him with the head to the left: he sits back in his knees against the weight
	var man := {"hips": Vector3(0.0, 0.7, -0.14), "hr": Vector3(-10, -4, 0), "cr": Vector3(-16, 2, 0), "hd": Vector3(12, 0, 0), "lf": Vector3(0.24, 0.1, 0.14), "lfr": Vector2(0, 24), "rf": Vector3(-0.24, 0.1, -0.08), "rfr": Vector2(0, -30), "prop": Vector3(0.0, 1.0, 0.36), "pr": Vector3(0, 0, 32)}
	# straight up over his crown on all but straight arms: from the camera's side his face shows under it whichever way he turns
	var over := {"hips": Vector3(0.0, 0.82, 0.0), "hr": Vector3(0, -8, 0), "cr": Vector3(-4, 4, 0), "hd": Vector3(-2, 0, 0), "prop": Vector3(0.0, 2.0, 0.0), "pr": Vector3(-90, 0, 0)}
	# out before him at the hip, top tipped back, so he looks over it and his knees go clear under it
	var shield := {"hips": Vector3(0.0, 0.81, 0.0), "hr": Vector3(2, -8, 0), "cr": Vector3(-4, 4, 0), "prop": Vector3(0.0, 1.12, 0.44), "pr": Vector3(-14, 0, 0)}
	# the elbow stands out to the side, so the arm over the eyes also shows from above
	var away := {"cr": Vector3(-8, 34, 4), "hd": Vector3(14, 40, 0), "lh": Vector3(-0.1, 1.6, 0.16), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.16, 1.42, 0.58), "rp": Vector3(-1.0, -0.4, 0.0)}
	var on_fire := {"cr": Vector3(-6, -14, -5), "hd": Vector3(-10, 0, 0), "lh": Vector3(0.3, 1.9, 0.1), "lp": Vector3(1.0, 0.1, 0.3), "rh": Vector3(-0.5, 1.35, 0.3), "rp": Vector3(-1.0, 0.1, 0.3)}
	var grope := {"cr": Vector3(6, 14, 0), "hd": Vector3(6, 0, 0), "lh": Vector3(-0.06, 1.6, 0.2), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.45, 1.35, 0.5), "rp": Vector3(-1.0, -0.4, 0.0)}
	var aim := {"hr": Vector3(0, -13, 0), "cr": Vector3(12, -20, 0), "hd": Vector3(6, 0, 0), "prop": Vector3(-0.41, 0.82, 0.1), "tip": Vector3(0.0, 0.1, 1.0)}
	var braced := {"cr": Vector3(28, -16, 0)}
	var out_l := Vector3(1.0, 0.0, 0.0)
	var out_r := Vector3(-1.0, 0.0, 0.0)
	var hooded := {"cr": Vector3(16, 4, 0), "hd": Vector3(14, 0, 0), "lh": Vector3(0.2, 1.58, 0.18), "rh": Vector3(-0.2, 1.58, 0.18), "lp": out_l, "rp": out_r}
	var dizzy := {"cr": Vector3(34, 0, 0), "hd": Vector3(30, 0, 0), "rh": Vector3(-0.1, 1.38, 0.5), "rp": out_r, "lh": Vector3(0.52, 1.04, 0.34)}
	var hark := {"cr": Vector3(22, 20, 8), "hd": Vector3(6, 14, 10), "rh": Vector3(-0.24, 1.5, 0.2), "rp": out_r, "lh": Vector3(0.44, 1.02, 0.14)}
	var tied := {"hips": Vector3(0.0, 0.62, -0.2), "hr": Vector3(48, 0, 0), "cr": Vector3(40, 0, 0), "hd": Vector3(34, 0, 0), "lf": Vector3(0.05, 0.1, 0.02), "rf": Vector3(-0.05, 0.1, -0.02), "lfr": Vector2(0, 3), "rfr": Vector2(0, -3),
		"lh": Vector3(0.12, 0.34, 0.24), "rh": Vector3(-0.12, 0.34, 0.24), "lp": Vector3(1.0, 0.2, -0.3), "rp": Vector3(-1.0, 0.2, -0.3)}
	var picks := {"hips": Vector3(0.0, 0.5, -0.14), "hr": Vector3(30, -12, 0), "cr": Vector3(36, 0, 0), "hd": Vector3(40, 0, 0), "lf": Vector3(0.18, 0.1, 0.24), "rf": Vector3(-0.15, 0.14, -0.42), "rfr": Vector2(58, -8), "rh": Vector3(-0.08, 0.3, 0.5), "lh": Vector3(0.2, 0.56, 0.32)}
	var beholds := {"hr": Vector3(2, -14, 0), "cr": Vector3(10, 4, 0), "hd": Vector3(28, 0, 0), "rh": Vector3(-0.08, 1.3, 0.38), "rp": Vector3(-1.0, -0.6, 0.0), "lh": Vector3(0.12, 1.22, 0.36)}
	var stiff := {"hips": Vector3(0.0, 0.86, -0.02), "hr": Vector3(-4, -6, 0), "cr": Vector3(-16, 0, 0), "hd": Vector3(-20, 0, 0), "lfr": Vector2(16, 14), "rfr": Vector2(18, -20), "lh": Vector3(0.44, 1.44, 0.16), "rh": Vector3(-0.44, 1.44, 0.16), "lp": Vector3(1.0, -0.5, -0.4), "rp": Vector3(-1.0, -0.5, -0.4)}
	var air := {"t": 0.0, "hips": Vector3(0.0, 0.9, 0.0), "hr": Vector3.ZERO, "cr": Vector3(-10, 16, 10), "hd": Vector3(-8, 0, 0), "lf": Vector3(0.44, 0.44, 0.3), "rf": Vector3(-0.4, 0.4, -0.4), "lfr": Vector2(10, 30), "rfr": Vector2(70, -30),
		"lh": Vector3(0.56, 1.76, 0.1), "rh": Vector3(-0.72, 1.16, 0.08), "lp": Vector3(1.0, 0.0, -0.4), "rp": Vector3(-0.4, -0.6, -0.8)}
	# all in: folded over his belly, arms and head hanging
	var spent := {"cr": Vector3(56, 0, 0), "hd": Vector3(52, 0, 0), "lh": Vector3(0.24, 0.72, 0.3), "rh": Vector3(-0.22, 0.7, 0.3), "lp": Vector3(0.5, 0.2, -1.0), "rp": Vector3(-0.5, 0.2, -1.0)}
	var folded := {"cr": Vector3(58, 0, 0), "hd": Vector3(50, 0, 0), "lh": Vector3(-0.08, 0.86, 0.3), "rh": Vector3(0.08, 0.8, 0.32), "lp": Vector3(1.0, 0.1, 0.2), "rp": Vector3(-1.0, 0.1, 0.2)}
	var sore := {"cr": Vector3(34, 8, -14), "hd": Vector3(38, 0, -14), "rh": Vector3(-0.1, 1.38, 0.48), "rp": out_r, "lh": Vector3(0.4, 0.72, 0.3), "lp": Vector3(0.6, 0.2, -1.0)}
	# hunched over the telephone at his ear, the other hand cupped before his mouth
	var phones := {"hips": Vector3(0.0, 0.79, -0.04), "hr": Vector3(4, 0, 0), "cr": Vector3(4, 4, 0), "hd": Vector3(6, 0, 14), "lf": Vector3(0.1, 0.1, 0.06), "rf": Vector3(-0.1, 0.1, -0.06), "rh": Vector3(-0.24, 1.47, 0.04), "rp": Vector3(-0.7, -0.6, 0.8), "lh": Vector3(-0.02, 1.02, 0.24), "lp": Vector3(1.0, -0.6, -0.2)}
	# the guard of the captured punches, to leave from and come back to
	var guard := {"hips": Vector3(0.02, 0.83, -0.02), "hr": Vector3(4, -13, 0), "cr": Vector3(6, -10, 0), "lf": Vector3(0.2, 0.1, 0.13), "rf": Vector3(-0.16, 0.1, -0.27),
		"lh": Vector3(0.12, 1.42, 0.24), "rh": Vector3(-0.22, 1.32, 0.06)}
	# across him at the belt on all but straight arms, his back hollow against the weight
	var bar := _with(_bar(Vector3(0.0, 0.8, 0.02), 0, 0.44, 1.02, 0, 4), {"hr": Vector3(-2, -8, 0), "cr": Vector3(-10, 6, 0)})
	var quick := [
		_with(_with(_behind(-14, -4, -6, -8), _bar(Vector3(-0.01, 0.76, -0.12), -10, 0.33, 1.14)), {"t": 0.16, "e": "out", "lf": Vector3(0.32, 0.1, 0.31)}),
		_with(_with(_behind(8, 20, 4, 14), _bar(Vector3(0.03, 0.76, 0.16), 8, 0.66, 1.24)), {"t": 0.24, "e": "in", "hd": Vector3(4, 0, 0), "rfr": Vector2(30, -18)}),
		_with(_with(_behind(10, 22, 4, 16), _bar(Vector3(0.04, 0.74, 0.2), 8, 0.68, 1.2)), {"t": 0.32, "e": "out"}),
		_with(_with(_behind(0, 8, 0, 2), _bar(Vector3(0.02, 0.78, 0.08), 0, 0.5, 1.1)), {"t": 0.45, "rfr": Vector2(8, -25)}),
		_rest(0.6, bar),
	]
	var hard := [
		_with(_with(_hangs(-40, -8, 8), _bar(Vector3(0.02, 0.74, -0.08), -46, 0.46, 1.04, 0, 12)), {"t": 0.12, "e": "in", "lf": Vector3(0.32, 0.1, 0.31), "lfr": Vector2(0, 26)}),
		_with(_with(_hangs(-62, -28, 18), _bar(Vector3(0.06, 0.7, -0.12), -94, 0.5, 1.16, 0, 26)), {"t": 0.25, "e": "out", "hd": Vector3(4, -10, 0), "rfr": Vector2(0, -50)}),
		_with(_with(_behind(4, 10, -34, 6), _bar(Vector3(0.04, 0.7, 0.1), -46, 0.5, 1.18, -8, 14)), {"t": 0.30, "e": "in", "hd": Vector3(4, 0, 0), "rfr": Vector2(16, -30)}),
		_with(_with(_behind(48, 24, 18, 12), _bar(Vector3(0.08, 0.68, 0.3), 58, 0.52, 1.12, 20, 0)), {"t": 0.35, "e": "lin", "hd": Vector3(10, 0, 0), "rfr": Vector2(38, -10)}),
		_with(_with(_behind(66, 20, 34, 8), _bar(Vector3(0.14, 0.67, 0.34), 92, 0.52, 1.0, 14, -6)), {"t": 0.41, "e": "lin", "hd": Vector3(14, 16, 0)}),
		_with(_with(_hangs(86, 34, 4), _bar(Vector3(0.18, 0.67, 0.32), 122, 0.54, 0.94, 8, -8)), {"t": 0.50, "e": "lin", "hd": Vector3(14, 34, 0), "rf": Vector3(-0.06, 0.1, 0.5), "rfr": Vector2(0, 40)}),
		_with(_with(_hangs(78, 26, 20), _bar(Vector3(0.06, 0.62, 0.26), 118, 0.52, 0.88, 4, -4)), {"t": 0.60, "e": "out", "hd": Vector3(10, 30, 0)}),
		_with(_with(_hangs(34, 12, 12), _bar(Vector3(0.03, 0.72, 0.1), 48, 0.47, 0.98, 0, 0)), {"t": 0.73, "hd": Vector3(4, 0, 0), "rf": Vector3(-0.14, 0.1, -0.2), "rfr": Vector2(0, -25)}),
		_rest(0.85, bar),
	]
	return {
		"carry_one": [_rest(0.0, one), _rest(0.1)],
		"carry_long": [_rest(0.0, long), _rest(0.1)],
		"carry_bar": [_rest(0.0, bar), _rest(0.1)],
		"carry_wide": [_rest(0.0, wide), _rest(0.1)],
		"carry_overhead": [_rest(0.0, over), _rest(0.1)],
		"carry_shield": [_rest(0.0, shield), _rest(0.1)],
		"guard_wide": [_rest(0.0, guard_wide), _rest(0.1)],
		"carry_chest": [_rest(0.0, chest), _rest(0.1)],
		"carry_body": [_rest(0.0, man)] + _tires(man, 0.0, 1.0) + _tires(man, 1.65, -1.0) + [_rest(3.6, man)],

		# 0.30 / 0.44 / 0.95: he turns away with him, legs trailing, and comes all the way round with the whole of his back
		"body_swing": [
			_rest(0.0, man),
			_with(_behind(-58, -6, -26, -4), {"t": 0.3, "e": "out", "hips": Vector3(-0.07, 0.68, -0.06), "arm": Vector3(-84, 1.04, 0.52), "prop": PoseClip.arm_end(Vector3(-0.07, 0.68, -0.06), Vector3(-84, 1.04, 0.52)), "pr": Vector3(0, -84, 16), "lf": Vector3(0.24, 0.1, 0.3)}),
			_with(_behind(10, 4, 12, 0), {"t": 0.44, "e": "in", "hips": Vector3(0.05, 0.74, 0.06), "arm": Vector3(16, 1.18, 0.62), "prop": PoseClip.arm_end(Vector3(0.05, 0.74, 0.06), Vector3(16, 1.18, 0.62)), "pr": Vector3(0, 16, 14), "rfr": Vector2(26, -20)}),
			_with(_behind(44, 6, 28, 4), {"t": 0.62, "e": "out", "hips": Vector3(0.06, 0.74, 0.08), "arm": Vector3(78, 1.12, 0.58), "prop": PoseClip.arm_end(Vector3(0.06, 0.74, 0.08), Vector3(78, 1.12, 0.58)), "pr": Vector3(0, 78, 10)}),
			_rest(0.95, man),
		],
		# 0.26 / 0.44 / 0.94: down over the back foot with him at the hip, the front foot out and the hips in under him, then up through
		# the legs and off over the front foot; the arms go on after him as far as they reach
		"throw_body": [
			_rest(0.0, man),
			_heaved(Vector3(-0.1, 0.56, -0.2), Vector3(-50, 0.86, 0.46), _behind(-34, 14, -20, 4), {"t": 0.26, "e": "out", "pr": Vector3(0, -50, 22)}),
			_heaved(Vector3(0.0, 0.68, 0.1), Vector3(-20, 1.14, 0.38), _behind(-12, -8, -8, -14), {"t": 0.35, "e": "in", "lf": Vector3(0.2, 0.1, 0.44), "lfr": Vector2(0, 14), "pr": Vector3(-6, -20, 24)}),
			_heaved(Vector3(0.04, 0.84, 0.28), Vector3(0, 1.6, 0.6), _behind(4, 4, 6, 0), {"t": 0.44, "e": "lin", "hd": Vector3(-4, 0, 0), "pr": Vector3(-20, 0, 18), "rfr": Vector2(30, -20)}),
			_heaved(Vector3(0.06, 0.76, 0.38), Vector3(2, 1.38, 0.84), _behind(10, 26, 6, 20), {"t": 0.53, "e": "out", "hd": Vector3(4, 0, 0), "pr": Vector3(-50, 2, 10), "rfr": Vector2(52, -20)}),
			_heaved(Vector3(0.05, 0.72, 0.34), Vector3(2, 1.1, 0.74), _behind(8, 24, 4, 18), {"t": 0.68, "pr": Vector3(-40, 2, 10), "rfr": Vector2(46, -20)}),
			_rest(0.94, man),
		],
		# through the air, round and round: one knee up before him and the other heel behind, one arm over his head and the other out
		"thrown": [
			air,
			_with(PoseClip.mirrored([air])[0], {"t": 0.24}),
			_with(air.duplicate(), {"t": 0.48}),
		],
		# 0.30 / 0.40 / 0.95: both palms drawn in to his chest with his elbows out, and off with the weight of all of him behind them
		"foe_shove": [
			_rest(0.0, fists),
			_with(_behind(-6, -8, 0, -14), {"t": 0.22, "e": "out", "hips": Vector3(0.0, 0.74, -0.2), "lf": Vector3(0.18, 0.1, 0.34), "lh": Vector3(0.25, 1.26, -0.1), "rh": Vector3(-0.25, 1.26, -0.1), "lp": Vector3(1.0, 0.1, -0.5), "rp": Vector3(-1.0, 0.1, -0.5)}),
			_with(_behind(-6, -8, 0, -16), {"t": 0.3, "hips": Vector3(0.0, 0.72, -0.22)}),
			_with(_behind(0, 20, 0, 14), {"t": 0.4, "e": "in", "hips": Vector3(0.0, 0.76, 0.24), "lh": Vector3(0.17, 1.36, 0.84), "rh": Vector3(-0.17, 1.36, 0.84), "rfr": Vector2(34, -14)}),
			_with(_behind(0, 24, 0, 18), {"t": 0.52, "e": "out", "hips": Vector3(0.0, 0.74, 0.28), "lh": Vector3(0.2, 1.3, 0.9), "rh": Vector3(-0.2, 1.3, 0.9)}),
			_rest(0.95, fists),
		],
		# 0.30 / 0.36 / 0.80: his face turned away and his arms going like a mill
		"foe_flail": [
			_rest(0.0, fists),
			{"t": 0.12, "e": "out", "hips": Vector3(0.0, 0.76, -0.1), "hr": Vector3(-6, 20, 0), "cr": Vector3(-10, 20, 0), "hd": Vector3(20, 40, 0), "lh": Vector3(0.4, 1.8, 0.0), "rh": Vector3(-0.2, 1.1, 0.4)},
			{"t": 0.3, "hips": Vector3(0.0, 0.76, -0.1), "hr": Vector3(-6, -24, 0), "cr": Vector3(-8, -24, 0), "hd": Vector3(20, 40, 0), "rh": Vector3(-0.42, 1.84, 0.0), "lh": Vector3(0.2, 1.1, 0.42)},
			{"t": 0.36, "e": "in", "hips": Vector3(0.0, 0.78, 0.06), "hr": Vector3(8, 14, 0), "cr": Vector3(10, 16, 0), "rh": Vector3(-0.1, 1.36, 0.72), "lh": Vector3(0.36, 1.7, 0.1)},
			{"t": 0.46, "e": "lin", "rh": Vector3(0.1, 0.94, 0.5), "lh": Vector3(0.2, 1.5, 0.56), "cr": Vector3(10, -10, 0)},
			{"t": 0.58, "e": "lin", "rh": Vector3(-0.4, 1.6, 0.1), "lh": Vector3(0.1, 1.0, 0.56), "cr": Vector3(6, -20, 0)},
			_rest(0.8, fists),
		],

		# out of a run and to a halt: the heel far out ahead, sunk behind it with the arms flung forward, then the weight
		# comes up over that foot
		"brake": [
			{"t": 0.0, "hips": Vector3(0.0, 0.77, -0.03), "hr": Vector3(2, -10, 0), "cr": Vector3(0, 0, 0), "hd": Vector3(6, 0, 0),
				"lf": Vector3(0.12, 0.12, 0.5), "lfr": Vector2(-18, 8), "rf": Vector3(-0.13, 0.17, -0.3), "rfr": Vector2(34, -14),
				"lh": Vector3(0.46, 1.1, -0.06), "rh": Vector3(-0.38, 1.1, 0.26), "lp": Vector3(0.6, -0.6, -0.9), "rp": Vector3(-0.6, -1.0, -0.3)},
			{"t": 0.09, "e": "lin", "hips": Vector3(0.02, 0.7, -0.08), "hr": Vector3(-6, -14, 0), "cr": Vector3(-6, -6, 0), "lf": Vector3(0.12, 0.1, 0.5), "lfr": Vector2(0, 8)},
			{"t": 0.16, "e": "out", "hips": Vector3(0.03, 0.67, -0.08), "hr": Vector3(-6, -18, 0), "cr": Vector3(0, -8, 0), "lh": Vector3(0.52, 1.0, -0.06), "rh": Vector3(-0.38, 1.0, 0.3)},
			{"t": 0.28, "hips": Vector3(0.02, 0.77, -0.02), "hr": Vector3(4, -18, 0), "cr": Vector3(8, -2, 0), "lf": Vector3(0.14, 0.1, 0.16), "lh": Vector3(0.38, 0.95, 0.04), "rh": Vector3(-0.34, 0.95, 0.18)},
			{"t": 0.48, "hips": Vector3(0.0, 0.84, 0.0), "hr": Vector3(4, -20, 0), "cr": Vector3(6, 2, 0), "rf": Vector3(-0.14, 0.1, -0.15), "rfr": Vector2(0, -25)},
		],

		# off into a dive (0.1 s): down over the left foot with the arms drawn back, then that leg straightens behind him and
		# the arms and the trunk go out ahead. The foot goes back under him as fast as he goes forward: on the floor it stands
		"dive_off": [
			{"t": 0.0, "hips": Vector3(0.02, 0.85, 0.0), "hr": Vector3(18, 0, 0), "cr": Vector3(10, 0, 0), "hd": Vector3(10, 0, 0),
				"lf": Vector3(0.1, 0.1, 0.42), "lfr": Vector2(0, 4), "rf": Vector3(-0.12, 0.2, -0.35), "rfr": Vector2(50, -6),
				"lh": Vector3(0.32, 0.95, -0.2), "rh": Vector3(-0.32, 0.95, -0.2), "lp": Vector3(0.5, -0.3, -1), "rp": Vector3(-0.5, -0.3, -1)},
			{"t": 0.05, "hips": Vector3(0.04, 0.68, 0.06), "hr": Vector3(36, 0, 0), "cr": Vector3(24, 0, 0), "hd": Vector3(16, 0, 0),
				"lf": Vector3(0.1, 0.1, 0.22), "rf": Vector3(-0.12, 0.28, -0.32), "lh": Vector3(0.3, 0.72, 0.3), "rh": Vector3(-0.3, 0.72, 0.3), "lp": Vector3(0.6, -0.8, -0.6), "rp": Vector3(-0.6, -0.8, -0.6)},
			{"t": 0.1, "e": "in", "hips": Vector3(0.03, 0.84, 0.26), "hr": Vector3(58, 0, 0), "cr": Vector3(14, 0, 0), "hd": Vector3(30, 0, 0),
				"lf": Vector3(0.1, 0.14, -0.1), "lfr": Vector2(50, 0), "rf": Vector3(-0.12, 0.6, -0.4), "rfr": Vector2(80, 0),
				"lh": Vector3(0.2, 0.95, 1.05), "rh": Vector3(-0.2, 0.9, 1.05), "lp": Vector3(0.8, -1, -0.3), "rp": Vector3(-0.8, -1, -0.3)},
		],

		# 0.12 / 0.17 / 0.50
		"kick_front": [
			_rest(0.0, fists),
			# the weight goes over the standing foot while the back one still pushes off
			{"t": 0.04, "hips": Vector3(0.06, 0.83, 0.04), "hr": Vector3(4, -24, 2), "rfr": Vector2(24, -20), "lh": Vector3(0.18, 1.32, 0.28), "rh": Vector3(-0.24, 1.25, 0.1)},
			{"t": 0.12, "e": "lin", "hips": Vector3(0.1, 0.84, 0.05), "hr": Vector3(-6, -14, 4), "cr": Vector3(10, -8, 0), "rf": Vector3(-0.1, 0.55, 0.14), "rfr": Vector2(20, -5),
				"lh": Vector3(0.26, 1.3, 0.24), "rh": Vector3(-0.38, 1.08, 0.0), "rp": Vector3(-0.6, -0.3, -1.0)},
			{"t": 0.17, "e": "in", "hips": Vector3(0.08, 0.9, 0.12), "hr": Vector3(-24, 14, 6), "cr": Vector3(12, -6, 0), "rf": Vector3(-0.03, 0.78, 0.93), "rfr": Vector2(-62, 0),
				"lh": Vector3(0.36, 1.2, 0.14), "rh": Vector3(-0.46, 1.0, -0.2)},
			{"t": 0.24, "e": "out", "rf": Vector3(-0.03, 0.76, 0.95)},
			{"t": 0.36, "hips": Vector3(0.07, 0.87, 0.02), "hr": Vector3(-6, -8, 3), "cr": Vector3(8, -4, 0), "rf": Vector3(-0.1, 0.42, 0.22), "rfr": Vector2(10, -5)},
			_rest(0.5, fists),
		],

		# 0.16 / 0.22 / 0.60 — the hard fist: wound up over the back leg with the fist kept at the jaw, then the back foot
		# drives the hips round and forward on to the front leg, the shoulder comes after them and the arm last
		"cross_drive": [
			_rest(0.0, guard),
			_with(_behind(-44, 6, -20, 6), {"t": 0.11, "e": "out", "hips": Vector3(-0.07, 0.76, -0.13), "hd": Vector3(6, 0, 0), "lf": Vector3(0.18, 0.1, 0.44), "rfr": Vector2(0, -45), "lh": Vector3(0.08, 1.4, 0.34), "lp": Vector3(0.3, -1, 0.0), "rh": Vector3(-0.32, 1.3, -0.04)}),
			_with(_behind(-36, 8, -24, 8), {"t": 0.16, "hips": Vector3(-0.04, 0.73, -0.06), "rfr": Vector2(12, -35)}),
			_with(_behind(6, 18, -14, 12), {"t": 0.19, "e": "in", "hips": Vector3(0.03, 0.71, 0.12), "rfr": Vector2(26, -20), "lh": Vector3(0.16, 1.32, 0.38), "rh": Vector3(-0.34, 1.32, 0.3)}),
			_with(_behind(40, 24, 28, 16), {"t": 0.22, "e": "lin", "hips": Vector3(0.08, 0.68, 0.3), "rfr": Vector2(40, -5), "lh": Vector3(0.24, 1.26, 0.44), "rh": Vector3(-0.06, 1.42, 0.98)}),
			_with(_behind(54, 26, 32, 18), {"t": 0.30, "e": "out", "hips": Vector3(0.1, 0.67, 0.33), "rh": Vector3(0.1, 1.34, 0.96)}),
			_with(_behind(6, 10, 4, 10), {"t": 0.44, "hips": Vector3(0.05, 0.76, 0.12), "hd": Vector3(4, 0, 0), "rfr": Vector2(10, -25), "lh": Vector3(0.18, 1.38, 0.3), "rh": Vector3(-0.18, 1.32, 0.36)}),
			_rest(0.6, guard),
		],
		# 0.16 / 0.244 / 0.60 — pole, a short backhand: stood up before him, tipped out over the weak shoulder, and flat across
		# from the left on bent arms with the shoulders turning after it
		"long_quick": [
			_rest(0.0, long),
			{"t": 0.11, "hips": Vector3(-0.03, 0.82, -0.08), "hr": Vector3(4, 0, 0), "cr": Vector3(2, 14, 0), "lf": Vector3(0.16, 0.1, 0.32), "prop": Vector3(0.1, 1.2, 0.34), "tip": Vector3(0.35, 0.9, 0.0)},
			{"t": 0.16, "e": "out", "hips": Vector3(-0.02, 0.81, -0.08), "hr": Vector3(4, 26, 0), "cr": Vector3(0, 32, 4), "prop": Vector3(0.32, 1.22, 0.2), "tip": Vector3(0.8, 0.4, -0.45)},
			_with(_behind(14, 14, 16, 10), {"t": 0.20, "e": "in", "hips": Vector3(0.02, 0.79, 0.06), "prop": Vector3(0.24, 1.2, 0.5), "tip": Vector3(1.0, 0.1, 0.2)}),
			_with(_behind(-16, 21, -14, 18), {"t": 0.24, "e": "lin", "hips": Vector3(0.05, 0.79, 0.18), "rfr": Vector2(24, -15), "prop": Vector3(-0.14, 1.2, 0.7), "tip": Vector3(0.3, 0.05, 0.95)}),
			_with(_behind(-30, 18, -26, 12), {"t": 0.275, "e": "lin", "hips": Vector3(0.05, 0.78, 0.17), "prop": Vector3(-0.4, 1.16, 0.66), "tip": Vector3(-0.25, 0.15, 0.95)}),
			_with(_behind(-40, 12, -36, 6), {"t": 0.32, "e": "out", "hips": Vector3(0.05, 0.78, 0.13), "prop": Vector3(-0.56, 1.16, 0.44), "tip": Vector3(-0.75, 0.3, 0.55)}),
			_with(_behind(-34, 4, -16, 0), {"t": 0.42, "hips": Vector3(0.02, 0.8, 0.04), "prop": Vector3(-0.38, 1.14, 0.48), "tip": Vector3(-0.35, 0.85, 0.4)}),
			_rest(0.6, long),
		],
		# 0.16 / 0.24 / 0.60 — a loaded bar, light: in to the chest and straight out against his with the back leg behind it
		"bar_quick": [_rest(0.0, bar)] + quick,
		"bar_quick_back": _thrown_back(bar, 0.19, quick[1]) + quick.slice(2),
		# 0.25 / 0.35 / 0.85 — a loaded bar, hard: he, his arms and the bar turn as one piece. Wound up he hangs back against it
		# with the hips on the far side of it; they go first and drag it round into him; it goes on, takes the hips and the back
		# foot round with it, and he sits down against it until he has it stopped
		"bar_swing": [_rest(0.0, bar)] + hard,
		"bar_swing_back": _thrown_back(bar, 0.29, hard[3]) + hard.slice(4),
		# the same at somebody on the floor: hoisted high over the strong side, and the far end down on him with the knees under it
		"bar_quick_down": _bar_down(bar, 0.16, 0.24, 0.6),
		"bar_swing_down": _bar_down(bar, 0.25, 0.35, 0.85),
		# 0.16 / 0.24 / 0.60 — something heavy with a handle, both hands: hoisted up over the strong shoulder with his back
		# hollow under it, then over and down on him, bottom first, and its weight folds him over his front knee
		"heave": [
			_rest(0.0, long),
			_with(_behind(-24, 8, -8, 6), {"t": 0.05, "e": "in", "hips": Vector3(-0.02, 0.76, -0.04), "lf": Vector3(0.17, 0.1, 0.42), "prop": Vector3(-0.26, 1.16, 0.4), "tip": Vector3(-0.2, 0.8, 0.6)}),
			_with(_behind(-34, -4, -16, -6), {"t": 0.11, "e": "lin", "hips": Vector3(-0.03, 0.82, -0.08), "prop": Vector3(-0.3, 1.62, 0.26), "tip": Vector3(-0.1, 1.0, -0.1)}),
			_with(_behind(-38, -8, -20, -10), {"t": 0.16, "e": "out", "hips": Vector3(-0.04, 0.85, -0.1), "hd": Vector3(-4, 0, 0), "prop": Vector3(-0.27, 1.78, 0.1), "tip": Vector3(-0.1, 0.5, -0.86), "rfr": Vector2(0, -45)}),
			_with(_behind(-12, 14, -8, 10), {"t": 0.20, "e": "in", "hips": Vector3(0.02, 0.79, 0.1), "hd": Vector3(6, 0, 0), "prop": Vector3(-0.2, 1.7, 0.56), "tip": Vector3(-0.05, 0.95, 0.3), "rfr": Vector2(16, -30)}),
			_with(_behind(8, 28, 4, 22), {"t": 0.24, "e": "lin", "hips": Vector3(0.07, 0.7, 0.25), "hd": Vector3(14, 0, 0), "rfr": Vector2(36, -12), "prop": Vector3(-0.06, 1.26, 0.84), "tip": Vector3(0.0, -0.05, 1.0)}),
			_with(_behind(12, 30, 6, 24), {"t": 0.30, "e": "lin", "hips": Vector3(0.09, 0.66, 0.27), "hd": Vector3(20, 0, 0), "prop": Vector3(-0.04, 0.98, 0.86), "tip": Vector3(-0.05, -0.45, 0.9)}),
			_with(_behind(8, 28, 4, 22), {"t": 0.38, "e": "out", "hips": Vector3(0.08, 0.65, 0.24), "prop": Vector3(-0.06, 0.88, 0.8), "tip": Vector3(-0.05, -0.4, 0.92)}),
			_with(_behind(-6, 16, 0, 12), {"t": 0.49, "hips": Vector3(0.03, 0.75, 0.1), "hd": Vector3(8, 0, 0), "rfr": Vector2(8, -25), "prop": Vector3(-0.1, 0.94, 0.5), "tip": Vector3(0.15, 0.2, 0.95)}),
			_rest(0.6, long),
		],
		# 0.25 / 0.35 / 0.85 — pole, everything behind it: up and out over the strong shoulder and slantwise down across him from
		# the right, down on the front leg with the back one stretched out behind, and on round low with the pole until the back
		# foot has to come along
		"long_swing": [
			_rest(0.0, long),
			{"t": 0.13, "hips": Vector3(-0.04, 0.82, -0.08), "hr": Vector3(4, -16, 0), "cr": Vector3(2, 0, 0), "lf": Vector3(0.16, 0.1, 0.36), "prop": Vector3(-0.08, 1.24, 0.34), "tip": Vector3(0.1, 1.0, 0.0)},
			{"t": 0.25, "e": "out", "hips": Vector3(-0.1, 0.79, -0.14), "hr": Vector3(0, -74, 0), "cr": Vector3(-6, -44, -6), "lf": Vector3(0.18, 0.1, 0.48), "hd": Vector3(4, -10, 0), "prop": Vector3(-0.52, 1.46, 0.11), "tip": Vector3(-0.75, 0.55, -0.35), "rfr": Vector2(0, -50)},
			_with(_behind(-22, 18, -14, 10), {"t": 0.30, "e": "in", "hips": Vector3(0.0, 0.76, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.4, 1.38, 0.5), "tip": Vector3(-0.9, 0.4, 0.2)}),
			_with(_behind(40, 28, 30, 18), {"t": 0.35, "e": "lin", "hips": Vector3(0.1, 0.7, 0.28), "hd": Vector3(10, 0, 0), "rfr": Vector2(38, -10), "prop": Vector3(0.28, 1.12, 0.84), "tip": Vector3(-0.5, 0.05, 0.88)}),
			_with(_behind(60, 32, 36, 20), {"t": 0.40, "e": "lin", "hips": Vector3(0.12, 0.67, 0.32), "hd": Vector3(14, 16, 0), "prop": Vector3(0.52, 0.94, 0.78), "tip": Vector3(0.35, -0.25, 0.9)}),
			_with(_behind(80, 32, 42, 20), {"t": 0.47, "e": "lin", "hips": Vector3(0.13, 0.66, 0.33), "hd": Vector3(18, 34, 0), "prop": Vector3(0.74, 0.84, 0.66), "tip": Vector3(0.97, -0.15, 0.05), "rf": Vector3(-0.14, 0.1, 0.02), "rfr": Vector2(34, 25)}),
			_with(_behind(88, 24, 42, 12), {"t": 0.60, "e": "out", "hips": Vector3(0.11, 0.7, 0.28), "prop": Vector3(0.72, 0.94, 0.54), "tip": Vector3(0.92, 0.2, -0.25)}),
			_with(_behind(24, 10, 22, 8), {"t": 0.74, "hips": Vector3(0.03, 0.79, 0.12), "hd": Vector3(4, 0, 0), "prop": Vector3(0.28, 1.08, 0.56), "tip": Vector3(0.8, 0.55, 0.3)}),
			_rest(0.85, long),
		],

		# 0.25 / 0.35 / 0.85 — a machine by its handle, swung like a full sack: round low behind his strong hip with his knees under
		# it and the tube trailing, then hips and legs drag it through and the housing comes up into him; it goes on up and
		# lifts him after it, and pulls him down again
		"sling": [
			_rest(0.0, long),
			_with(_behind(-34, 14, -12, 8), {"t": 0.12, "e": "in", "hips": Vector3(-0.03, 0.75, -0.05), "lf": Vector3(0.18, 0.1, 0.38), "prop": Vector3(-0.38, 0.96, 0.32), "tip": Vector3(-0.8, 0.25, 0.55)}),
			_with(_behind(-64, 24, -34, 12), {"t": 0.25, "e": "out", "hips": Vector3(-0.08, 0.66, -0.14), "hd": Vector3(6, -10, 0), "prop": Vector3(-0.56, 0.8, 0.0), "tip": Vector3(-0.8, -0.05, -0.6), "rfr": Vector2(0, -50)}),
			_with(_behind(-20, 20, -30, 12), {"t": 0.30, "e": "in", "hips": Vector3(0.02, 0.66, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.46, 0.78, 0.44), "tip": Vector3(-0.96, -0.1, -0.25), "rfr": Vector2(18, -36)}),
			_with(_behind(16, 12, 4, 8), {"t": 0.35, "e": "lin", "hips": Vector3(0.08, 0.76, 0.26), "prop": Vector3(-0.06, 1.12, 0.74), "tip": Vector3(-0.97, 0.05, 0.2), "rfr": Vector2(38, -10)}),
			_with(_behind(34, 4, 16, -6), {"t": 0.44, "e": "out", "hips": Vector3(0.1, 0.84, 0.3), "prop": Vector3(0.2, 1.46, 0.62), "tip": Vector3(-0.85, 0.1, 0.5)}),
			_with(_behind(24, 16, 10, 14), {"t": 0.62, "hips": Vector3(0.06, 0.7, 0.2), "hd": Vector3(10, 0, 0), "prop": Vector3(0.04, 1.02, 0.68), "tip": Vector3(-0.5, 0.2, 0.84), "rf": Vector3(-0.14, 0.1, -0.02), "rfr": Vector2(6, -20)}),
			_with(_behind(0, 10, 6, 6), {"t": 0.74, "hips": Vector3(0.02, 0.77, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.1, 1.06, 0.52), "tip": Vector3(0.0, 0.55, 0.8), "rfr": Vector2(0, -25)}),
			_rest(0.85, long),
		],

		# the same from 0.35 on, when it has landed: it does not go through him but takes him along, pressed on with the hips
		# and at last on straight arms, until he falls away from it and it comes free
		"long_swing_on": [
			_with(_behind(40, 28, 30, 18), {"t": 0.0, "hips": Vector3(0.1, 0.7, 0.28), "hd": Vector3(10, 0, 0), "lf": Vector3(0.18, 0.1, 0.48), "rfr": Vector2(38, -10), "prop": Vector3(0.28, 1.12, 0.84), "tip": Vector3(-0.5, 0.05, 0.88)}),
			_with(_behind(40, 28, 30, 18), {"t": 0.35}),
			_with(_behind(52, 31, 33, 20), {"t": 0.4, "e": "lin", "hips": Vector3(0.12, 0.69, 0.34), "prop": Vector3(0.36, 1.1, 0.9), "tip": Vector3(-0.24, 0.02, 0.97)}),
			_with(_behind(62, 32, 36, 20), {"t": 0.534, "e": "lin", "hips": Vector3(0.13, 0.68, 0.37), "hd": Vector3(14, 12, 0), "prop": Vector3(0.46, 1.04, 0.88), "tip": Vector3(0.12, -0.02, 1.0)}),
			_with(_behind(80, 28, 42, 16), {"t": 0.65, "e": "out", "hips": Vector3(0.13, 0.7, 0.33), "hd": Vector3(14, 28, 0), "rfr": Vector2(34, 10), "prop": Vector3(0.7, 1.0, 0.74), "tip": Vector3(0.8, 0.05, 0.6)}),
			_with(_behind(38, 12, 26, 8), {"t": 0.76, "hips": Vector3(0.05, 0.78, 0.15), "hd": Vector3(4, 0, 0), "rfr": Vector2(12, 0), "prop": Vector3(0.3, 1.16, 0.64), "tip": Vector3(0.6, 0.6, 0.55)}),
			_rest(0.85, long),
		],
		"long_quick_down": _long_down(long, 0.16, 0.24, 0.6, 0.0),
		"long_swing_down": _long_down(long, 0.25, 0.35, 0.85, 1.0),
		"wide_shove_down": _wide_down(wide, 0.17, 0.23, 0.6),
		"wide_swing_down": _wide_down(wide, 0.3, 0.48, 1.14),

		# 0.16 / 0.22 / 0.55 — one hand, short flat slap from the right
		"one_quick": [
			_rest(0.0, one),
			{"t": 0.11, "e": "out", "hips": Vector3(-0.05, 0.82, -0.09), "hr": Vector3(2, -52, 0), "cr": Vector3(0, -26, -2), "lf": Vector3(0.16, 0.1, 0.3), "prop": Vector3(-0.6, 1.22, -0.1), "tip": Vector3(-0.5, 0.85, -0.2), "lh": Vector3(0.16, 1.25, 0.38)},
			{"t": 0.16, "hips": Vector3(-0.02, 0.81, -0.02), "hr": Vector3(4, -36, 0), "cr": Vector3(2, -34, -2), "prop": Vector3(-0.64, 1.24, 0.0), "tip": Vector3(-0.6, 0.8, -0.1)},
			{"t": 0.19, "e": "in", "hips": Vector3(0.01, 0.81, 0.05), "hr": Vector3(7, -10, 0), "cr": Vector3(6, -12, 0), "prop": Vector3(-0.58, 1.21, 0.42), "tip": Vector3(-0.7, 0.6, 0.4), "lh": Vector3(0.32, 1.18, 0.2)},
			{"t": 0.22, "e": "lin", "hips": Vector3(0.04, 0.81, 0.1), "hr": Vector3(8, 14, 0), "cr": Vector3(8, 12, 0), "prop": Vector3(-0.1, 1.2, 0.66), "tip": Vector3(-0.1, 0.4, 1.0), "lh": Vector3(0.4, 1.12, 0.02)},
			{"t": 0.30, "e": "out", "hr": Vector3(8, 28, 0), "cr": Vector3(6, 22, 0), "prop": Vector3(0.24, 1.16, 0.58), "tip": Vector3(0.6, 0.7, 0.2), "lh": Vector3(0.4, 1.05, -0.12)},
			{"t": 0.42, "hips": Vector3(0.0, 0.82, 0.02), "hr": Vector3(6, -4, 0), "cr": Vector3(4, 4, 0), "prop": Vector3(-0.12, 1.14, 0.52), "tip": Vector3(0.2, 1.0, 0.1), "lh": Vector3(0.32, 1.1, 0.08)},
			_rest(0.55, one),
		],
		# 0.20 / 0.27 / 0.70 — one hand, on from the short one's windup: further round, higher, and the whole body behind it
		"one_swing": [
			_rest(0.0, one),
			{"t": 0.10, "e": "out", "hips": Vector3(-0.05, 0.82, -0.09), "hr": Vector3(2, -52, 0), "cr": Vector3(0, -26, -2), "lf": Vector3(0.17, 0.1, 0.36), "prop": Vector3(-0.6, 1.24, -0.12), "tip": Vector3(-0.5, 0.85, -0.2), "lh": Vector3(0.14, 1.25, 0.4)},
			{"t": 0.17, "hips": Vector3(-0.1, 0.77, -0.14), "hr": Vector3(0, -76, 0), "cr": Vector3(-6, -42, -6), "prop": Vector3(-0.54, 1.42, -0.4), "tip": Vector3(-0.3, 0.85, -0.45), "rfr": Vector2(0, -50)},
			{"t": 0.20, "hips": Vector3(-0.05, 0.77, -0.05), "hr": Vector3(4, -56, 0), "cr": Vector3(-4, -50, -4), "prop": Vector3(-0.62, 1.42, -0.3)},
			{"t": 0.235, "e": "in", "hips": Vector3(0.02, 0.76, 0.07), "hr": Vector3(8, -18, 0), "cr": Vector3(6, -18, 0), "prop": Vector3(-0.68, 1.28, 0.3), "tip": Vector3(-0.8, 0.45, 0.4), "lh": Vector3(0.36, 1.15, 0.2)},
			{"t": 0.27, "e": "lin", "hips": Vector3(0.07, 0.72, 0.18), "hr": Vector3(14, 28, 0), "cr": Vector3(12, 22, 0), "prop": Vector3(-0.08, 1.18, 0.7), "tip": Vector3(-0.1, 0.35, 1.0), "lh": Vector3(0.46, 1.1, -0.06)},
			{"t": 0.37, "e": "out", "hr": Vector3(10, 56, 0), "cr": Vector3(8, 38, 0), "prop": Vector3(0.42, 1.08, 0.48), "tip": Vector3(0.8, 0.6, 0.0), "lh": Vector3(0.42, 1.0, -0.3), "rfr": Vector2(25, 0)},
			{"t": 0.52, "hips": Vector3(0.03, 0.79, 0.08), "hr": Vector3(6, 14, 0), "cr": Vector3(6, 18, 0), "prop": Vector3(0.0, 1.12, 0.56), "tip": Vector3(0.25, 1.0, 0.1), "lh": Vector3(0.36, 1.05, -0.05), "rfr": Vector2(0, -25)},
			_rest(0.7, one),
		],		# the same times, one in each hand: both up behind his shoulders with his back hollow, and both down on him at once
		"one_double": [
			_rest(0.0, _with(one.duplicate(), {"lh": Vector3(0.34, 1.2, 0.3)})),
			_with(_behind(-10, 0, 0, -6), {"t": 0.10, "e": "out", "hips": Vector3(-0.01, 0.79, -0.08), "lf": Vector3(0.17, 0.1, 0.36), "prop": Vector3(-0.56, 1.46, 0.08), "tip": Vector3(-0.6, 0.8, -0.1), "lh": Vector3(0.58, 1.42, 0.06)}),
			_with(_behind(-12, -8, 0, -16), {"t": 0.17, "hips": Vector3(-0.02, 0.8, -0.12), "prop": Vector3(-0.52, 1.68, -0.14), "tip": Vector3(-0.75, 0.5, -0.45), "lh": Vector3(0.54, 1.62, -0.16), "rfr": Vector2(14, -36)}),
			_with(_behind(-12, -8, 0, -18), {"t": 0.20, "hips": Vector3(-0.01, 0.8, -0.08), "prop": Vector3(-0.52, 1.68, -0.18), "tip": Vector3(-0.75, 0.4, -0.55), "lh": Vector3(0.54, 1.62, -0.2)}),
			_with(_behind(-2, 10, 0, 2), {"t": 0.235, "e": "in", "hips": Vector3(0.03, 0.77, 0.07), "prop": Vector3(-0.42, 1.64, 0.36), "tip": Vector3(-0.4, 0.85, 0.3), "lh": Vector3(0.44, 1.6, 0.3), "rfr": Vector2(24, -25)}),
			_with(_behind(6, 24, 0, 18), {"t": 0.27, "e": "lin", "hips": Vector3(0.07, 0.7, 0.2), "hd": Vector3(10, 0, 0), "prop": Vector3(-0.26, 1.18, 0.68), "tip": Vector3(0.12, 0.35, 1.0), "lh": Vector3(0.3, 1.16, 0.6), "rfr": Vector2(36, -12)}),
			_with(_behind(8, 30, 0, 24), {"t": 0.37, "e": "out", "hips": Vector3(0.07, 0.67, 0.22), "hd": Vector3(16, 0, 0), "prop": Vector3(-0.3, 0.84, 0.6), "tip": Vector3(-0.1, -0.2, 1.0), "lh": Vector3(0.34, 0.84, 0.54)}),
			_with(_behind(0, 8, 0, 2), {"t": 0.52, "hips": Vector3(0.03, 0.78, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.34, 1.08, 0.42), "tip": Vector3(-0.2, 0.9, 0.4), "lh": Vector3(0.36, 1.12, 0.32), "rfr": Vector2(0, -25)}),
			_rest(0.7, one),
		],


		# 0.16 / 0.22 / 0.55 — a pot straight in the face, put like a shot: back beside the ear and clear of his head from above,
		# turned away over the back leg with the free arm out at the other one. Then the hips go, the shoulders come round and
		# the arm goes straight out. The foliage is laid back, so it is the bottom of the pot that gets there first
		"pot_quick": [
			_rest(0.0, one),
			{"t": 0.11, "e": "out", "hips": Vector3(0.0, 0.76, -0.15), "hr": Vector3(-4, -56, 0), "cr": Vector3(-12, -32, -4), "hd": Vector3(6, 0, 0), "lf": Vector3(0.17, 0.1, 0.34), "rfr": Vector2(0, -45), "prop": Vector3(-0.46, 1.42, -0.16), "tip": Vector3(-0.6, 0.85, -0.2), "lh": Vector3(0.08, 1.36, 0.46)},
			{"t": 0.16, "hips": Vector3(0.0, 0.74, -0.17), "hr": Vector3(-4, -62, 0), "cr": Vector3(-14, -38, -4), "prop": Vector3(-0.36, 1.44, -0.24)},
			{"t": 0.19, "e": "lin", "hips": Vector3(0.05, 0.79, 0.05), "hr": Vector3(8, -16, 0), "cr": Vector3(4, -26, 0), "prop": Vector3(-0.23, 1.47, 0.3), "tip": Vector3(-0.6, 0.8, -0.3), "lh": Vector3(0.3, 1.2, 0.26), "rfr": Vector2(16, -30)},
			{"t": 0.22, "e": "lin", "hips": Vector3(0.05, 0.82, 0.19), "hr": Vector3(12, 18, 0), "cr": Vector3(8, 14, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.13, 1.46, 0.88), "tip": Vector3(-0.55, 0.75, -0.4), "lh": Vector3(0.42, 1.08, -0.04), "rfr": Vector2(30, -12)},
			{"t": 0.30, "e": "out", "hips": Vector3(0.05, 0.82, 0.21), "hr": Vector3(12, 24, 0), "prop": Vector3(-0.12, 1.5, 0.92)},
			{"t": 0.42, "hips": Vector3(0.0, 0.83, 0.04), "hr": Vector3(6, -8, 0), "cr": Vector3(4, 0, 0), "prop": Vector3(-0.2, 1.2, 0.52), "tip": Vector3(0.05, 1.0, 0.0), "lh": Vector3(0.34, 1.1, 0.12), "rfr": Vector2(0, -25)},
			_rest(0.55, one),
		],
		# 0.20 / 0.27 / 0.70 — and the hard one, in the side of his head: from up behind the shoulder and flat round, with the whole body going after it
		"pot_swing": [
			_rest(0.0, one),
			{"t": 0.10, "e": "out", "hips": Vector3(-0.05, 0.82, -0.09), "hr": Vector3(2, -52, 0), "cr": Vector3(0, -26, -2), "lf": Vector3(0.17, 0.1, 0.36), "prop": Vector3(-0.68, 1.34, 0.06), "tip": Vector3(-0.4, 0.9, -0.3), "lh": Vector3(0.14, 1.25, 0.4)},
			{"t": 0.17, "hips": Vector3(-0.1, 0.78, -0.14), "hr": Vector3(0, -76, 0), "cr": Vector3(-6, -42, -6), "prop": Vector3(-0.58, 1.54, -0.4), "tip": Vector3(-0.3, 0.85, -0.45), "rfr": Vector2(0, -50)},
			{"t": 0.20, "hips": Vector3(-0.05, 0.79, -0.05), "hr": Vector3(4, -56, 0), "cr": Vector3(-4, -50, -4), "prop": Vector3(-0.62, 1.56, -0.3)},
			{"t": 0.235, "e": "in", "hips": Vector3(0.02, 0.81, 0.07), "hr": Vector3(8, -18, 0), "cr": Vector3(6, -18, 0), "prop": Vector3(-0.66, 1.52, 0.36), "tip": Vector3(-0.45, 0.85, -0.35), "lh": Vector3(0.36, 1.15, 0.2)},
			{"t": 0.27, "e": "lin", "hips": Vector3(0.07, 0.81, 0.2), "hr": Vector3(12, 30, 0), "cr": Vector3(10, 24, 0), "prop": Vector3(-0.13, 1.46, 0.92), "tip": Vector3(-0.3, 0.9, -0.35), "lh": Vector3(0.46, 1.1, -0.06), "rfr": Vector2(24, -20)},
			{"t": 0.37, "e": "out", "hr": Vector3(10, 56, 0), "cr": Vector3(8, 38, 0), "prop": Vector3(0.4, 1.2, 0.5), "tip": Vector3(0.4, 0.85, -0.1), "lh": Vector3(0.42, 1.0, -0.3), "rfr": Vector2(25, 0)},
			{"t": 0.52, "hips": Vector3(0.03, 0.8, 0.08), "hr": Vector3(6, 14, 0), "cr": Vector3(6, 18, 0), "prop": Vector3(0.0, 1.12, 0.56), "tip": Vector3(0.25, 1.0, 0.1), "lh": Vector3(0.36, 1.05, -0.05), "rfr": Vector2(0, -25)},
			_rest(0.7, one),
		],

		# 0.17 / 0.23 / 0.60 — the chair rammed straight out: drawn in and the weight back, then arms and hips behind the castors
		"wide_shove": [
			_rest(0.0, wide),
			_with(_slung(Vector3(-0.06, 0.74, -0.12), -22, -46, 1.12, 0.3), {"t": 0.17, "e": "out", "hr": Vector3(-6, -40, 0), "cr": Vector3(-6, 4, 0), "lf": Vector3(0.16, 0.1, 0.36)}),
			_with(_slung(Vector3(0.04, 0.75, 0.13), 0, -9, 1.08, 0.5), {"t": 0.23, "e": "in", "hr": Vector3(14, 8, 0), "cr": Vector3(12, -4, 0), "rfr": Vector2(24, -20)}),
			_with(_slung(Vector3(0.05, 0.75, 0.18), 3, -6, 1.1, 0.52), {"t": 0.32, "e": "out", "hr": Vector3(16, 12, 0), "cr": Vector3(12, -2, 0)}),
			_with(_slung(Vector3(0.02, 0.78, 0.08), 0, -44, 1.15, 0.42), {"t": 0.46, "hr": Vector3(2, -4, 0), "cr": Vector3(-8, 4, 0), "rfr": Vector2(0, -25)}),
			_rest(0.6, wide),
		],
		# 0.30 / 0.48 / 1.14 — thrown like a hammer: low and far round behind him with the hips wound up. Then the hips go, down
		# and forward on to the front leg with the trunk leaning off against the weight, while the chair still hangs back on
		# straight arms; it comes round late, castors last, and drags him on to the other side
		"wide_swing": [
			_rest(0.0, wide),
			_with(_slung(Vector3(-0.02, 0.77, 0.0), -58, -40, 1.02, 0.48), {"t": 0.17, "e": "io", "hr": Vector3(0, -42, 0), "cr": Vector3(-6, -20, 0), "lf": Vector3(0.18, 0.1, 0.4)}),
			_with(_with(_slung(Vector3(-0.09, 0.74, -0.18), -122, -16, 1.0, 0.48), _behind(-80, 0, -40, -4)), {"t": 0.30, "e": "out", "hd": Vector3(4, -30, 0), "rfr": Vector2(0, -60)}),
			_with(_with(_slung(Vector3(0.0, 0.71, 0.0), -112, -18, 0.98, 0.5, 12), _behind(-42, 14, -54, 12)), {"t": 0.36, "e": "in", "hd": Vector3(6, -10, 0), "rfr": Vector2(12, -45)}),
			_with(_with(_slung(Vector3(0.06, 0.69, 0.13), -76, -12, 1.02, 0.5, 20), _behind(-6, 20, -50, 14)), {"t": 0.42, "e": "lin", "hd": Vector3(8, 0, 0), "rfr": Vector2(26, -25)}),
			_with(_with(_slung(Vector3(0.09, 0.69, 0.2), -20, -4, 1.08, 0.5, 4), _behind(26, 22, -24, 14)), {"t": 0.48, "e": "lin", "hd": Vector3(8, 0, 0), "rfr": Vector2(36, -10)}),
			_with(_with(_slung(Vector3(0.11, 0.7, 0.21), 34, 0, 1.12, 0.5, -6), _behind(46, 20, 0, 14)), {"t": 0.63, "e": "lin", "hd": Vector3(8, 14, 0), "rf": Vector3(-0.12, 0.1, 0.1), "rfr": Vector2(24, 15)}),
			_with(_with(_slung(Vector3(0.12, 0.72, 0.17), 92, -14, 1.08, 0.48, -12), _behind(72, 14, 26, 8)), {"t": 0.81, "e": "out", "hd": Vector3(8, 26, 0)}),
			_with(_slung(Vector3(0.03, 0.78, 0.05), 40, -40, 1.12, 0.42), {"t": 0.98, "hr": Vector3(2, 20, 0), "cr": Vector3(-8, 18, 0), "hd": Vector3(4, 0, 0), "rf": Vector3(-0.14, 0.1, -0.2), "rfr": Vector2(0, -25)}),
			_rest(1.14, wide),
		],
		# the same times — with something that hardly sticks out beyond his hands. It gets as far as in "wide_swing", but he does
		# not: he stays behind it on straight arms, back over the hind leg, or the two of them stand chest to chest. What is flat
		# lands on its far edge with its face up, or from above it is only a line
		"wide_swing_short": [
			_rest(0.0, wide),
			_with(_slung(Vector3(-0.02, 0.77, 0.0), -58, -40, 1.02, 0.48), {"t": 0.17, "e": "io", "hr": Vector3(0, -42, 0), "cr": Vector3(-6, -20, 0), "lf": Vector3(0.18, 0.1, 0.4)}),
			_with(_with(_slung(Vector3(-0.09, 0.74, -0.18), -122, -16, 1.0, 0.48), _behind(-80, 0, -40, -4)), {"t": 0.30, "e": "out", "hd": Vector3(4, -30, 0), "rfr": Vector2(0, -60)}),
			_with(_with(_slung(Vector3(-0.02, 0.71, -0.06), -112, -22, 0.98, 0.52, 12), _behind(-42, 8, -54, 6)), {"t": 0.36, "e": "in", "hd": Vector3(6, -10, 0), "rfr": Vector2(12, -45)}),
			_with(_with(_slung(Vector3(0.02, 0.68, 0.0), -76, -34, 1.02, 0.58, 14), _behind(-6, 9, -50, 5)), {"t": 0.42, "e": "lin", "hd": Vector3(8, 0, 0), "rfr": Vector2(26, -25)}),
			_with(_with(_slung(Vector3(0.05, 0.67, 0.05), -18, -46, 1.08, 0.65, 4), _behind(26, 8, -24, 2)), {"t": 0.48, "e": "lin", "hd": Vector3(6, 0, 0), "rfr": Vector2(36, -10)}),
			_with(_with(_slung(Vector3(0.07, 0.68, 0.07), 34, -40, 1.12, 0.6, -6), _behind(46, 8, 0, 6)), {"t": 0.63, "e": "lin", "hd": Vector3(8, 14, 0), "rf": Vector3(-0.12, 0.1, 0.1), "rfr": Vector2(24, 15)}),
			_with(_with(_slung(Vector3(0.1, 0.72, 0.1), 92, -30, 1.08, 0.5, -12), _behind(72, 10, 26, 6)), {"t": 0.81, "e": "out", "hd": Vector3(8, 26, 0)}),
			_with(_slung(Vector3(0.03, 0.78, 0.05), 40, -40, 1.12, 0.42), {"t": 0.98, "hr": Vector3(2, 20, 0), "cr": Vector3(-8, 18, 0), "hd": Vector3(4, 0, 0), "rf": Vector3(-0.14, 0.1, -0.2), "rfr": Vector2(0, -25)}),
			_rest(1.14, wide),
		],

		# 0.19 / 0.25 / 0.68 — reared back: down in the knees, and up with it back over the strong shoulder on the back leg. Then the
		# hips go and it comes over the top and down into the other one's chest, with the arms going straight last
		"overhead_shove": [
			_rest(0.0, over),
			_with(_behind(-16, 4, -6, 4), {"t": 0.07, "e": "out", "hips": Vector3(-0.02, 0.74, -0.05), "lf": Vector3(0.17, 0.1, 0.36), "prop": Vector3(-0.02, 1.86, 0.02), "pr": Vector3(-92, -4, 0)}),
			_with(_behind(-36, -8, -14, -12), {"t": 0.16, "hips": Vector3(-0.05, 0.78, -0.12), "hd": Vector3(18, 0, 0), "prop": Vector3(-0.2, 2.06, -0.34), "pr": Vector3(-124, -14, 0), "rfr": Vector2(0, -42)}),
			_with(_behind(-36, -8, -16, -14), {"t": 0.19, "e": "out", "hips": Vector3(-0.04, 0.76, -0.1), "prop": Vector3(-0.22, 2.06, -0.38), "pr": Vector3(-128, -14, 0)}),
			_with(_behind(-14, 10, -8, 0), {"t": 0.214, "e": "in", "hips": Vector3(0.02, 0.76, 0.06), "prop": Vector3(-0.06, 1.98, 0.08), "pr": Vector3(-98, -6, 0), "rfr": Vector2(24, -25)}),
			_with(_behind(0, 20, 0, 10), {"t": 0.232, "e": "lin", "hips": Vector3(0.05, 0.76, 0.16), "prop": Vector3(0.0, 1.74, 0.6), "pr": Vector3(-50, 0, 0)}),
			_with(_behind(8, 24, 2, 14), {"t": 0.25, "e": "lin", "hips": Vector3(0.06, 0.75, 0.24), "hd": Vector3(8, 0, 0), "prop": Vector3(0.0, 1.34, 0.86), "pr": Vector3(-6, 0, 0), "rfr": Vector2(36, -12)}),
			_with(_behind(10, 26, 4, 16), {"t": 0.33, "e": "out", "hips": Vector3(0.07, 0.73, 0.26), "hd": Vector3(12, 0, 0), "prop": Vector3(0.0, 1.28, 0.88), "pr": Vector3(0, 0, 0)}),
			_with(_behind(0, 10, 2, 2), {"t": 0.5, "hips": Vector3(0.03, 0.76, 0.1), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.5, 0.46), "pr": Vector3(-46, 0, 0), "rfr": Vector2(8, -25)}),
			_rest(0.68, over),
		],
		# 0.27 / 0.37 / 0.95 — all of it: down in the knees under the weight, then up on his toes with his back hollow and it hanging
		# far down behind his head. The hips go first and the trunk after them while it still hangs back; then over the top
		# and down on him, and its weight goes on to the floor and folds him over his front knee
		"overhead_slam": [
			_rest(0.0, over),
			_with(_behind(-10, 6, -4, 6), {"t": 0.08, "e": "out", "hips": Vector3(-0.02, 0.7, -0.06), "hd": Vector3(4, 0, 0), "lf": Vector3(0.17, 0.1, 0.3), "prop": Vector3(0.0, 1.82, 0.04), "pr": Vector3(-88, 0, 0)}),
			_with(_behind(-24, -8, -8, -12), {"t": 0.2, "hips": Vector3(-0.03, 0.85, -0.02), "hd": Vector3(-6, 0, 0), "lf": Vector3(0.17, 0.1, 0.42), "prop": Vector3(-0.02, 1.98, -0.3), "pr": Vector3(-128, 0, 0), "rfr": Vector2(18, -40)}),
			_with(_behind(-26, -14, -8, -24), {"t": 0.27, "e": "out", "hips": Vector3(-0.02, 0.86, 0.08), "prop": Vector3(-0.02, 1.86, -0.46), "pr": Vector3(-152, 0, 0), "rfr": Vector2(26, -36)}),
			_with(_behind(-10, 10, -6, -4), {"t": 0.31, "e": "in", "hips": Vector3(0.03, 0.8, 0.2), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 2.0, 0.08), "pr": Vector3(-100, 0, 0), "rfr": Vector2(34, -20)}),
			_with(_behind(4, 24, 0, 18), {"t": 0.34, "e": "lin", "hips": Vector3(0.06, 0.74, 0.28), "hd": Vector3(12, 0, 0), "prop": Vector3(0.0, 1.8, 0.62), "pr": Vector3(-56, 0, 0)}),
			_with(_behind(8, 32, 2, 26), {"t": 0.37, "e": "lin", "hips": Vector3(0.08, 0.7, 0.3), "hd": Vector3(16, 0, 0), "prop": Vector3(0.0, 1.38, 0.96), "pr": Vector3(-10, 0, 0), "rfr": Vector2(42, -8)}),
			_with(_behind(10, 46, 2, 36), {"t": 0.44, "e": "lin", "hips": Vector3(0.09, 0.6, 0.28), "hd": Vector3(34, 0, 0), "prop": Vector3(0.0, 0.74, 0.92), "pr": Vector3(44, 0, 0)}),
			_with(_behind(10, 44, 2, 34), {"t": 0.55, "e": "out", "hips": Vector3(0.08, 0.59, 0.24), "prop": Vector3(0.0, 0.66, 0.84), "pr": Vector3(50, 0, 0)}),
			_with(_behind(2, 18, 0, 10), {"t": 0.74, "hips": Vector3(0.04, 0.7, 0.1), "hd": Vector3(10, 0, 0), "prop": Vector3(0.0, 1.24, 0.72), "pr": Vector3(-34, 0, 0), "rfr": Vector2(10, -25)}),
			_with(_behind(0, 4, 0, -2), {"t": 0.85, "hips": Vector3(0.02, 0.78, 0.04), "prop": Vector3(0.0, 1.84, 0.42), "pr": Vector3(-58, 0, 0), "rfr": Vector2(0, -25)}),
			_rest(0.95, over),
		],
		"overhead_shove_down": _over_down(over, 0.19, 0.25, 0.68),
		"overhead_slam_down": _over_down(over, 0.27, 0.37, 0.95),

		# 0.16 / 0.22 / 0.58 — drawn in to the chest over the back leg with the shoulder behind it, then the back foot drives hips,
		# shoulder and board into him as one, the upper edge first
		"shield_bash": [
			_rest(0.0, shield),
			_with(_behind(-34, 4, -12, 2), {"t": 0.1, "e": "out", "hips": Vector3(-0.06, 0.75, -0.13), "hd": Vector3(6, 0, 0), "lf": Vector3(0.17, 0.1, 0.38), "rfr": Vector2(0, -42), "prop": Vector3(-0.05, 1.14, 0.22), "pr": Vector3(-20, -24, 0)}),
			_with(_behind(-34, 8, -14, 4), {"t": 0.16, "hips": Vector3(-0.05, 0.71, -0.12), "prop": Vector3(-0.05, 1.14, 0.2), "pr": Vector3(-16, -26, 0)}),
			_with(_behind(-6, 18, -8, 10), {"t": 0.19, "e": "in", "hips": Vector3(0.02, 0.73, 0.08), "prop": Vector3(-0.02, 1.2, 0.5), "pr": Vector3(2, -10, 0), "rfr": Vector2(24, -25)}),
			_with(_behind(16, 24, 6, 14), {"t": 0.22, "e": "lin", "hips": Vector3(0.07, 0.75, 0.24), "prop": Vector3(0.0, 1.28, 0.78), "pr": Vector3(16, 4, 0), "rfr": Vector2(38, -10)}),
			_with(_behind(20, 24, 8, 14), {"t": 0.3, "e": "out", "hips": Vector3(0.08, 0.75, 0.27), "prop": Vector3(0.0, 1.32, 0.84), "pr": Vector3(18, 6, 0)}),
			_with(_behind(0, 10, 2, 4), {"t": 0.43, "hips": Vector3(0.03, 0.78, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.16, 0.5), "pr": Vector3(-8, 0, 0), "rfr": Vector2(6, -25)}),
			_rest(0.58, shield),
		],
		# the same for one who is to be seen coming: down in his knees under it, and all the way back behind his head with it
		"foe_throw_over": [
			_rest(0.0, over),
			_with(_behind(-10, 10, -4, 2), {"t": 0.07, "e": "io", "hips": Vector3(-0.01, 0.62, -0.08), "lf": Vector3(0.2, 0.1, 0.36), "lfr": Vector2(0, 20), "prop": Vector3(0.0, 1.76, -0.04), "pr": Vector3(-100, 0, 0)}),
			_with(_behind(-16, -14, -6, -18), {"t": 0.15, "e": "out", "hips": Vector3(-0.02, 0.64, -0.16), "hd": Vector3(-8, 0, 0), "prop": Vector3(0.0, 1.6, -0.42), "pr": Vector3(-146, 0, 0), "rfr": Vector2(10, -36)}),
			_with(_behind(-18, -16, -6, -20), {"t": 0.2, "hips": Vector3(-0.02, 0.66, -0.16), "hd": Vector3(-10, 0, 0), "prop": Vector3(0.0, 1.58, -0.48), "pr": Vector3(-154, 0, 0), "rfr": Vector2(18, -36)}),
			_with(_behind(-4, 6, -2, -2), {"t": 0.235, "e": "in", "hips": Vector3(0.03, 0.83, 0.14), "hd": Vector3(0, 0, 0), "prop": Vector3(0.0, 2.0, 0.12), "pr": Vector3(-92, 0, 0), "rfr": Vector2(28, -22)}),
			_with(_behind(4, 18, 0, 16), {"t": 0.27, "e": "lin", "hips": Vector3(0.05, 0.82, 0.2), "prop": Vector3(0.0, 1.76, 0.62), "pr": Vector3(-46, 0, 0), "rfr": Vector2(36, -12)}),
			_with(_behind(10, 32, 2, 26), {"t": 0.37, "e": "out", "hips": Vector3(0.07, 0.74, 0.24), "hd": Vector3(10, 0, 0), "prop": Vector3(0.0, 1.14, 0.86), "pr": Vector3(10, 0, 0)}),
			_rest(0.62, over),
		],
		# the same two for one who is to be seen coming, from above too: up with it, clear of his face, and there it hangs
		"foe_bash": [
			_rest(0.0, shield),
			_with(_behind(-30, -6, -14, -8), {"t": 0.08, "e": "io", "hips": Vector3(-0.05, 0.78, -0.12), "hd": Vector3(4, 24, 0), "lf": Vector3(0.17, 0.1, 0.36), "rfr": Vector2(0, -42), "prop": Vector3(-0.3, 1.6, 0.26), "pr": Vector3(-8, -52, 0)}),
			_with(_behind(-46, -12, -26, -10), {"t": 0.16, "e": "out", "hips": Vector3(-0.07, 0.7, -0.2), "hd": Vector3(4, 44, 0), "prop": Vector3(-0.42, 1.66, -0.02), "pr": Vector3(-6, -84, 0)}),
			_with(_behind(-6, 16, -8, 8), {"t": 0.19, "e": "in", "hips": Vector3(0.02, 0.76, 0.08), "prop": Vector3(-0.02, 1.62, 0.5), "pr": Vector3(-24, -10, 0), "rfr": Vector2(24, -25)}),
			_with(_behind(16, 24, 6, 14), {"t": 0.22, "e": "lin", "hips": Vector3(0.07, 0.75, 0.24), "prop": Vector3(0.0, 1.28, 0.78), "pr": Vector3(16, 4, 0), "rfr": Vector2(38, -10)}),
			_with(_behind(20, 24, 8, 14), {"t": 0.3, "e": "out", "hips": Vector3(0.08, 0.75, 0.27), "prop": Vector3(0.0, 1.32, 0.84), "pr": Vector3(18, 6, 0)}),
			_with(_behind(0, 10, 2, 4), {"t": 0.43, "hips": Vector3(0.03, 0.78, 0.08), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.16, 0.5), "pr": Vector3(-8, 0, 0), "rfr": Vector2(6, -25)}),
			_rest(0.58, shield),
		],
		"foe_charge": [
			_rest(0.0, shield),
			_with(_behind(-30, -6, -14, -8), {"t": 0.1, "e": "io", "hips": Vector3(-0.05, 0.78, -0.12), "hd": Vector3(4, 24, 0), "lf": Vector3(0.17, 0.1, 0.36), "rfr": Vector2(0, -42), "prop": Vector3(-0.3, 1.6, 0.26), "pr": Vector3(-8, -52, 0)}),
			_with(_behind(-46, -12, -26, -10), {"t": 0.2, "e": "out", "hips": Vector3(-0.07, 0.7, -0.2), "hd": Vector3(4, 44, 0), "prop": Vector3(-0.42, 1.66, -0.02), "pr": Vector3(-6, -84, 0)}),
			_with(_behind(-18, 10, -12, 4), {"t": 0.42, "e": "lin", "hips": Vector3(0.0, 0.76, 0.0), "prop": Vector3(-0.03, 1.76, 0.34), "pr": Vector3(-38, -10, 0), "rfr": Vector2(34, -20)}),
			_with(_behind(12, 26, 6, 12), {"t": 0.5, "e": "in", "hips": Vector3(0.07, 0.76, 0.24), "hd": Vector3(6, 0, 0), "prop": Vector3(0.0, 1.26, 0.8), "pr": Vector3(-6, 4, 0), "rfr": Vector2(42, -8)}),
			_with(_behind(20, 22, 10, 8), {"t": 0.62, "e": "out", "hips": Vector3(0.08, 0.8, 0.3), "hd": Vector3(0, 0, 0), "prop": Vector3(0.0, 1.42, 0.86), "pr": Vector3(-16, 6, 0)}),
			_with(_behind(2, 6, 4, 0), {"t": 0.82, "hips": Vector3(0.03, 0.78, 0.1), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.18, 0.52), "pr": Vector3(-14, 0, 0), "rfr": Vector2(6, -25)}),
			_rest(1.0, shield),
		],
		"shield_bash_down": _shield_down(shield, 0.16, 0.22, 0.58),
		"shield_bash_edge_down": _shield_down(shield, 0.16, 0.22, 0.58, true),
		# 0.20 / 0.50 / 1.00 — storms forward behind it: coiled low over the back leg with his shoulder and his head down behind the
		# board, off with the whole body leaning into the run, and up under him with legs and arms at the last
		"shield_charge": [
			_rest(0.0, shield),
			_with(_behind(-30, 10, -14, 10), {"t": 0.12, "e": "out", "hips": Vector3(-0.05, 0.7, -0.16), "hd": Vector3(12, 0, 0), "lf": Vector3(0.17, 0.1, 0.34), "rfr": Vector2(0, -42), "prop": Vector3(-0.04, 1.06, 0.22), "pr": Vector3(-14, -22, 0)}),
			_with(_behind(-30, 20, -14, 14), {"t": 0.2, "hips": Vector3(-0.03, 0.66, -0.06), "hd": Vector3(16, 0, 0), "prop": Vector3(-0.04, 1.02, 0.36), "pr": Vector3(0, -20, 0), "rfr": Vector2(26, -36)}),
			_with(_behind(-22, 32, -12, 16), {"t": 0.28, "hips": Vector3(0.0, 0.7, 0.04), "prop": Vector3(-0.03, 1.06, 0.58), "pr": Vector3(10, -14, 0)}),
			_with(_behind(-20, 32, -12, 16), {"t": 0.42, "hips": Vector3(0.02, 0.7, 0.06), "prop": Vector3(-0.03, 1.08, 0.58), "pr": Vector3(8, -12, 0), "rfr": Vector2(34, -20)}),
			_with(_behind(12, 26, 6, 12), {"t": 0.5, "e": "in", "hips": Vector3(0.07, 0.76, 0.24), "hd": Vector3(6, 0, 0), "prop": Vector3(0.0, 1.26, 0.8), "pr": Vector3(-6, 4, 0), "rfr": Vector2(42, -8)}),
			_with(_behind(20, 22, 10, 8), {"t": 0.62, "e": "out", "hips": Vector3(0.08, 0.8, 0.3), "hd": Vector3(0, 0, 0), "prop": Vector3(0.0, 1.42, 0.86), "pr": Vector3(-16, 6, 0)}),
			_with(_behind(2, 6, 4, 0), {"t": 0.82, "hips": Vector3(0.03, 0.78, 0.1), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.18, 0.52), "pr": Vector3(-14, 0, 0), "rfr": Vector2(6, -25)}),
			_rest(1.0, shield),
		],
		"shield_charge_down": _shield_down(shield, 0.2, 0.5, 1.0),
		"shield_charge_edge_down": _shield_down(shield, 0.2, 0.5, 1.0, true),

		# gives way at 0.80 — against something taller than he is: gathered on bent arms, heaving once, then all the way
		# down behind straight arms on the back leg; it goes, the hips come through under him and the back foot follows
		"push_over": [
			{"t": 0.0, "hips": Vector3(0.0, 0.8, 0.0), "hr": Vector3(10, -14, 0), "cr": Vector3(10, 8, 0), "hd": Vector3(6, 0, 0), "lf": Vector3(0.14, 0.1, 0.18), "lfr": Vector2(0, 8),
				"rf": Vector3(-0.15, 0.1, -0.34), "rfr": Vector2(6, -20), "lh": Vector3(0.24, 1.18, 0.56), "rh": Vector3(-0.24, 1.18, 0.56), "lp": Vector3(0.8, -1, -0.2), "rp": Vector3(-0.8, -1, -0.2)},
			{"t": 0.20, "e": "out", "hips": Vector3(0.0, 0.77, 0.06), "hr": Vector3(18, -10, 0), "cr": Vector3(14, 8, 0), "hd": Vector3(16, 0, 0)},
			{"t": 0.34, "hips": Vector3(0.0, 0.79, 0.0), "hr": Vector3(13, -12, 0), "cr": Vector3(10, 8, 0), "hd": Vector3(8, 0, 0)},
			{"t": 0.50, "hips": Vector3(0.0, 0.72, -0.18), "hr": Vector3(28, -8, 0), "cr": Vector3(12, 6, 0), "hd": Vector3(20, 0, 0), "rf": Vector3(-0.16, 0.15, -0.74), "rfr": Vector2(28, -12)},
			{"t": 0.80, "e": "out", "hips": Vector3(0.0, 0.67, -0.24), "hr": Vector3(38, -4, 0), "cr": Vector3(12, 4, 0), "hd": Vector3(36, 0, 0), "rfr": Vector2(38, -10)},
			{"t": 0.92, "e": "lin", "hips": Vector3(0.0, 0.76, -0.09), "hr": Vector3(36, 4, 0), "cr": Vector3(12, 0, 0), "hd": Vector3(24, 0, 0), "lf": Vector3(0.14, 0.1, 0.08), "rf": Vector3(-0.16, 0.3, -0.66), "rfr": Vector2(56, -8),
				"lh": Vector3(0.24, 1.18, 0.7), "rh": Vector3(-0.24, 1.18, 0.7)},
			{"t": 1.08, "e": "lin", "hips": Vector3(0.0, 0.8, 0.03), "hr": Vector3(32, 6, 0), "cr": Vector3(12, 0, 0), "hd": Vector3(10, 0, 0), "lf": Vector3(0.14, 0.1, -0.02), "rf": Vector3(-0.15, 0.16, -0.4), "rfr": Vector2(28, -10),
				"lh": Vector3(0.23, 1.12, 0.92), "rh": Vector3(-0.23, 1.12, 0.92)},
			{"t": 1.22, "e": "out", "hips": Vector3(0.0, 0.77, 0.1), "hr": Vector3(24, 0, 0), "rf": Vector3(-0.15, 0.1, -0.24), "rfr": Vector2(0, -20), "lh": Vector3(0.22, 1.02, 0.84), "rh": Vector3(-0.22, 1.02, 0.84)},
			_rest(1.5, fists),
		],

		# 0.14 / 0.21 / 0.50 — over the shoulder with one hand
		"throw_one": [
			_rest(0.0, one),
			{"t": 0.05, "e": "in", "hips": Vector3(-0.02, 0.83, -0.06), "hr": Vector3(2, -40, 0), "cr": Vector3(-2, -14, -2), "prop": Vector3(-0.52, 1.24, 0.4), "tip": Vector3(-0.3, 0.9, 0.2)},
			{"t": 0.14, "e": "out", "hips": Vector3(-0.05, 0.83, -0.12), "hr": Vector3(-6, -56, 0), "cr": Vector3(-10, -28, -6), "lf": Vector3(0.16, 0.1, 0.36), "prop": Vector3(-0.42, 1.6, -0.3), "tip": Vector3(-0.1, 0.9, -0.5), "lh": Vector3(0.16, 1.4, 0.46)},
			{"t": 0.21, "e": "in", "hips": Vector3(0.04, 0.82, 0.13), "hr": Vector3(12, 16, 0), "cr": Vector3(12, 14, 0), "prop": Vector3(-0.16, 1.52, 0.63), "tip": Vector3(0.0, 0.7, 0.8), "lh": Vector3(0.4, 1.1, 0.0)},
			{"t": 0.30, "e": "out", "hr": Vector3(14, 34, 0), "cr": Vector3(16, 26, 0), "prop": Vector3(0.0, 1.1, 0.6), "tip": Vector3(0.2, 0.0, 1.0)},
			{"t": 0.40, "hips": Vector3(0.02, 0.83, 0.05), "hr": Vector3(8, 4, 0), "cr": Vector3(8, 10, 0), "prop": Vector3(-0.14, 1.12, 0.56), "tip": Vector3(0.1, 0.8, 0.6)},
			_rest(0.5, one),
		],
		# 0.16 / 0.23 / 0.55 — something long, slung off flat from low behind him: it whirls away level with the floor
		"throw_long": [
			_rest(0.0, long),
			{"t": 0.07, "e": "in", "hips": Vector3(-0.05, 0.79, -0.07), "hr": Vector3(7, -46, 0), "cr": Vector3(6, -16, 0), "prop": Vector3(-0.4, 1.2, 0.44), "tip": Vector3(-0.7, 0.7, 0.05)},
			{"t": 0.115, "e": "lin", "hips": Vector3(-0.07, 0.76, -0.12), "hr": Vector3(8, -66, 0), "cr": Vector3(6, -30, 0), "prop": Vector3(-0.5, 1.12, 0.24), "tip": Vector3(-0.9, 0.35, -0.15)},
			{"t": 0.16, "e": "out", "hips": Vector3(-0.08, 0.74, -0.13), "hr": Vector3(8, -76, 0), "cr": Vector3(6, -38, 0), "hd": Vector3(4, -14, 0), "lf": Vector3(0.18, 0.1, 0.4), "prop": Vector3(-0.46, 1.0, -0.1), "tip": Vector3(-0.6, 0.12, -0.8), "rfr": Vector2(0, -50)},
			{"t": 0.195, "e": "in", "hips": Vector3(0.0, 0.73, 0.02), "hr": Vector3(12, -30, 0), "cr": Vector3(10, -18, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.44, 1.02, 0.36), "tip": Vector3(-1.0, 0.06, -0.15)},
			{"t": 0.23, "e": "lin", "hips": Vector3(0.07, 0.74, 0.12), "hr": Vector3(12, 22, 0), "cr": Vector3(10, 18, 0), "prop": Vector3(0.0, 1.1, 0.64), "tip": Vector3(-0.85, 0.04, 0.5), "rfr": Vector2(24, -20)},
			{"t": 0.32, "e": "out", "hr": Vector3(10, 54, 0), "cr": Vector3(8, 38, 0), "prop": Vector3(0.46, 1.16, 0.36), "tip": Vector3(0.9, 0.1, 0.3)},
			_rest(0.55, long),
		],
		# 0.20 / 0.27 / 0.62 — something heavy with a handle, heaved underhand: down beside his right leg with his back
		# over it, then legs and back straighten and it goes up and away from two straight arms, bottom first
		"throw_under": [
			_rest(0.0, long),
			{"t": 0.07, "e": "in", "hips": Vector3(-0.02, 0.78, -0.04), "hr": Vector3(10, -34, 0), "cr": Vector3(8, -12, 0), "lf": Vector3(0.17, 0.1, 0.38), "prop": Vector3(-0.34, 1.0, 0.34), "tip": Vector3(-0.3, -0.1, 1.0)},
			{"t": 0.13, "e": "lin", "hips": Vector3(-0.03, 0.72, -0.08), "hr": Vector3(20, -44, 0), "cr": Vector3(16, -20, 0), "prop": Vector3(-0.44, 0.84, 0.12), "tip": Vector3(-0.25, -0.95, 0.1)},
			{"t": 0.20, "e": "out", "hips": Vector3(-0.03, 0.68, -0.12), "hr": Vector3(28, -52, 0), "cr": Vector3(24, -24, 0), "hd": Vector3(6, -8, 0), "prop": Vector3(-0.44, 0.82, -0.16), "tip": Vector3(-0.25, -0.4, -0.85)},
			{"t": 0.235, "e": "in", "hips": Vector3(0.0, 0.72, 0.0), "hr": Vector3(20, -26, 0), "cr": Vector3(16, -12, 0), "prop": Vector3(-0.32, 0.72, 0.28), "tip": Vector3(-0.1, -0.95, 0.1)},
			{"t": 0.27, "e": "lin", "hips": Vector3(0.03, 0.82, 0.1), "hr": Vector3(0, 6, 0), "cr": Vector3(-6, 4, 0), "hd": Vector3(0, 0, 0), "prop": Vector3(-0.08, 1.08, 0.62), "tip": Vector3(0.0, 0.0, 1.0), "rfr": Vector2(26, -20)},
			{"t": 0.38, "e": "out", "hips": Vector3(0.04, 0.86, 0.12), "hr": Vector3(-8, 12, 0), "cr": Vector3(-14, 6, 0), "hd": Vector3(-6, 0, 0), "prop": Vector3(0.0, 1.62, 0.46), "tip": Vector3(0.0, 0.9, 0.4)},
			_rest(0.62, long),
		],
		# 0.20 / 0.27 / 0.62 — a loaded bar: down in the knees with it, and legs and arms heave it off flat across the front
		"throw_bar": [
			_rest(0.0, bar),
			_with(_with(_behind(-8, 16, 0, 4), _bar(Vector3(0.0, 0.62, -0.1), -4, 0.42, 0.88)), {"t": 0.20, "e": "out", "lf": Vector3(0.18, 0.1, 0.24), "hd": Vector3(-4, 0, 0)}),
			_with(_with(_behind(2, 6, 0, 0), _bar(Vector3(0.0, 0.86, 0.14), 0, 0.6, 1.3)), {"t": 0.27, "e": "in", "rfr": Vector2(30, -18)}),
			_with(_with(_behind(4, 0, 0, -8), _bar(Vector3(0.0, 0.87, 0.16), 0, 0.5, 1.62)), {"t": 0.38, "e": "out"}),
			_rest(0.62, bar),
		],
		# 0.20 / 0.27 / 0.60 — two hands from the hip, turning
		"throw_two": [
			_rest(0.0, wide),
			_with(_slung(Vector3(-0.08, 0.77, -0.12), -80, -44, 1.06, 0.44), {"t": 0.20, "e": "out", "hr": Vector3(2, -54, 0), "cr": Vector3(-2, -22, 0), "lf": Vector3(0.16, 0.1, 0.38)}),
			_with(_slung(Vector3(0.04, 0.82, 0.06), 0, -74, 1.32, 0.42), {"t": 0.27, "e": "in", "hr": Vector3(8, 10, 0), "cr": Vector3(6, 0, 0)}),
			_with(_slung(Vector3(0.05, 0.82, 0.12), 14, -60, 1.36, 0.48), {"t": 0.36, "e": "out", "hr": Vector3(12, 22, 0), "cr": Vector3(10, 4, 0)}),
			_rest(0.6, wide),
		],

		# 0.20 / 0.27 / 0.62 — over his head with both hands like a throw-in: down behind his neck with the hips pushed out under a
		# hollow back, then the whole bow snaps shut and it leaves from high up ahead of him
		"throw_over": [
			_rest(0.0, over),
			_with(_behind(-12, -2, -4, -8), {"t": 0.1, "e": "out", "hips": Vector3(-0.02, 0.76, -0.06), "lf": Vector3(0.16, 0.1, 0.34), "prop": Vector3(0.0, 1.9, -0.1), "pr": Vector3(-102, 0, 0)}),
			_with(_behind(-18, -10, -6, -14), {"t": 0.2, "hips": Vector3(-0.01, 0.8, 0.0), "hd": Vector3(-8, 0, 0), "prop": Vector3(0.0, 1.94, -0.28), "pr": Vector3(-124, 0, 0), "rfr": Vector2(18, -36)}),
			_with(_behind(-4, 6, -2, -2), {"t": 0.235, "e": "in", "hips": Vector3(0.03, 0.83, 0.14), "hd": Vector3(0, 0, 0), "prop": Vector3(0.0, 2.0, 0.12), "pr": Vector3(-92, 0, 0), "rfr": Vector2(28, -22)}),
			_with(_behind(4, 18, 0, 16), {"t": 0.27, "e": "lin", "hips": Vector3(0.05, 0.82, 0.2), "prop": Vector3(0.0, 1.76, 0.62), "pr": Vector3(-46, 0, 0), "rfr": Vector2(36, -12)}),
			_with(_behind(10, 32, 2, 26), {"t": 0.37, "e": "out", "hips": Vector3(0.07, 0.74, 0.24), "hd": Vector3(10, 0, 0), "prop": Vector3(0.0, 1.14, 0.86), "pr": Vector3(10, 0, 0)}),
			_rest(0.62, over),
		],
		# 0.18 / 0.26 / 0.60 — something flat and light, spun off like a tray: laid flat and drawn back round his strong hip, then the
		# hips turn, the shoulders after them, and it is slung off level across in front of him
		"throw_flat": [
			_rest(0.0, shield),
			_with(_behind(-40, 6, -14, 6), {"t": 0.09, "e": "io", "hips": Vector3(-0.05, 0.78, -0.08), "lf": Vector3(0.17, 0.1, 0.36), "prop": Vector3(-0.36, 1.12, 0.38), "pr": Vector3(40, -46, 0)}),
			_with(_behind(-66, 8, -28, 6), {"t": 0.18, "e": "out", "hips": Vector3(-0.08, 0.74, -0.13), "hd": Vector3(4, -16, 0), "prop": Vector3(-0.64, 1.1, 0.12), "pr": Vector3(58, -84, 0), "rfr": Vector2(0, -50)}),
			_with(_behind(-26, 2, -14, 10), {"t": 0.22, "e": "in", "hips": Vector3(0.01, 0.74, -0.01), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.42, 1.18, 0.42), "pr": Vector3(70, -46, 0), "rfr": Vector2(12, -35)}),
			_with(_behind(4, 4, 2, 14), {"t": 0.26, "e": "lin", "hips": Vector3(0.05, 0.76, 0.05), "prop": Vector3(0.0, 1.18, 0.67), "pr": Vector3(76, 0, 0), "rfr": Vector2(26, -18)}),
			_with(_behind(52, 12, 26, 10), {"t": 0.35, "e": "out", "hips": Vector3(0.07, 0.77, 0.14), "prop": Vector3(0.36, 1.2, 0.46), "pr": Vector3(70, 40, 0)}),
			_rest(0.6, shield),
		],
		# 0.22 / 0.30 / 0.70 — and one he can hardly lift: swung back low past his strong hip with the whole of him going down and
		# round after it, then legs, back and arms heave it up and out from him, standing on its edge, and it drags him a step on
		"throw_heave": [
			_rest(0.0, shield),
			_with(_behind(-30, 8, -10, 6), {"t": 0.09, "e": "io", "hips": Vector3(-0.04, 0.74, -0.08), "hd": Vector3(6, 0, 0), "lf": Vector3(0.18, 0.1, 0.36), "prop": Vector3(-0.2, 1.0, 0.36), "pr": Vector3(-6, -34, 0), "rfr": Vector2(0, -45)}),
			_with(_behind(-58, 18, -26, 10), {"t": 0.19, "hips": Vector3(-0.08, 0.65, -0.17), "hd": Vector3(8, -24, 0), "prop": Vector3(-0.5, 0.84, 0.12), "pr": Vector3(8, -72, 0), "rfr": Vector2(0, -60)}),
			_with(_behind(-54, 20, -26, 12), {"t": 0.22, "hips": Vector3(-0.06, 0.63, -0.14), "prop": Vector3(-0.5, 0.82, 0.12), "pr": Vector3(10, -72, 0)}),
			_with(_behind(-14, 18, -20, 8), {"t": 0.26, "e": "in", "hips": Vector3(0.0, 0.7, 0.05), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.3, 1.0, 0.46), "pr": Vector3(0, -36, 0), "rfr": Vector2(20, -30)}),
			_with(_behind(20, 12, 8, 2), {"t": 0.3, "e": "lin", "hips": Vector3(0.06, 0.82, 0.2), "prop": Vector3(0.0, 1.36, 0.66), "pr": Vector3(-20, 4, 0), "rfr": Vector2(38, -10)}),
			_with(_behind(38, 26, 16, 22), {"t": 0.42, "e": "out", "hips": Vector3(0.09, 0.72, 0.3), "hd": Vector3(10, 0, 0), "rf": Vector3(-0.16, 0.1, 0.2), "rfr": Vector2(16, 0), "prop": Vector3(0.16, 1.2, 0.8), "pr": Vector3(0, 20, 0)}),
			_with(_behind(30, 28, 12, 22), {"t": 0.52, "e": "io", "hips": Vector3(0.06, 0.68, 0.26), "rfr": Vector2(0, -8), "prop": Vector3(0.16, 0.9, 0.7)}),
			_rest(0.7, shield),
		],

		# upper body only; the horn and the arm that has it are placed by ActorBody. Side on behind the horn with the tank
		# hanging at his strong hip: up to the horn, down again with the tank (0.133); then the jet knocks him back, then he leans into it and shakes (0.35 to 0.51 goes round)
		"spray": [
			_rest(0.0, _with(aim.duplicate(), {"prop": Vector3(-0.22, 0.98, 0.26)})),
			_rest(0.067, _with(aim.duplicate(), {"prop": Vector3(-0.22, 0.98, 0.26)})),
			_rest(0.133, aim),
			{"t": 0.183, "e": "out", "cr": Vector3(-16, -28, -3), "hd": Vector3(-6, 0, 0), "prop": Vector3(-0.42, 0.86, 0.0)},
			_rest(0.35, _with(aim.duplicate(), braced)),
			{"t": 0.43, "cr": Vector3(22, -19, 1), "prop": Vector3(-0.41, 0.835, 0.08)},
			_rest(0.51, _with(aim.duplicate(), braced)),
		],

		# 0.36 / 0.46 / 1.03 — the opponent's big one, readable from above: the front foot goes out while his weight sinks back over
		# the other one and the fist is cocked far out behind. Then the back foot drives the hips round and on to the front leg with
		# the shoulders and the arm trailing them, until that leg is stretched out behind him, and comes up under him afterwards.
		# The hips come up into the blow: from down there the arm is used up on reaching as high as a head
		"haymaker": [
			_rest(0.0, fists),
			_with(_behind(-68, 2, -34, -4), {"t": 0.2, "e": "out", "hips": Vector3(-0.1, 0.74, -0.2), "hd": Vector3(4, 0, 0), "lf": Vector3(0.18, 0.1, 0.42), "rf": Vector3(-0.16, 0.1, -0.23), "rfr": Vector2(0, -50), "lh": Vector3(0.1, 1.4, 0.44), "lp": Vector3(0.3, -1, 0.0), "rh": Vector3(-0.62, 1.46, -0.42), "rp": Vector3(-1, -0.3, -0.4)}),
			_with(_behind(-76, 2, -40, -6), {"t": 0.33, "hips": Vector3(-0.12, 0.7, -0.24), "rh": Vector3(-0.62, 1.5, -0.5)}),
			_with(_behind(-58, 8, -46, 0), {"t": 0.36, "e": "in", "hips": Vector3(-0.06, 0.69, -0.12), "rfr": Vector2(0, -45)}),
			_with(_behind(-6, 18, -34, 10), {"t": 0.41, "e": "lin", "hips": Vector3(0.02, 0.67, 0.1), "rf": Vector3(-0.16, 0.1, -0.22), "rfr": Vector2(6, -42), "rh": Vector3(-0.7, 1.42, 0.2), "lh": Vector3(0.3, 1.25, 0.3)}),
			_with(_behind(46, 25, 32, 17), {"t": 0.46, "e": "lin", "hips": Vector3(0.06, 0.77, 0.34), "hd": Vector3(8, 0, 0), "rf": Vector3(-0.17, 0.135, -0.18), "rfr": Vector2(30, -34), "rh": Vector3(-0.04, 1.42, 0.92), "lh": Vector3(0.44, 1.12, 0.1)}),
			# the blow has him past his front foot: the back one comes through and is put down ahead of it, eight ticks after his fist has dragged through
			_with(_behind(58, 26, 36, 16), {"t": 0.56, "e": "lin", "hips": Vector3(0.02, 0.71, 0.36), "rf": Vector3(-0.22, 0.1, 0.52), "rfr": Vector2(0, -8), "rh": Vector3(0.44, 1.16, 0.72), "lh": Vector3(0.44, 1.05, 0.1)}),
			# and he sinks over it before he comes up again
			_with(_behind(46, 24, 28, 14), {"t": 0.66, "e": "out", "hips": Vector3(-0.03, 0.68, 0.39), "rh": Vector3(0.36, 1.1, 0.8), "lh": Vector3(0.42, 1.08, 0.26)}),
			_with(_behind(0, 12, 6, 10), {"t": 0.84, "hips": Vector3(-0.03, 0.74, 0.37), "hd": Vector3(4, 0, 0), "rh": Vector3(-0.1, 1.24, 0.7), "lh": Vector3(0.24, 1.3, 0.62)}),
			_with(_behind(-10, 8, 4, 8), {"t": 1.03, "hips": Vector3(0.0, 0.82, 0.34)}),
		],

		# the same times for a thing that sprays out of itself: held out and pointed (ActorBody turns the nozzle at him), it
		# comes, and it jumps back in his hands before he leans in behind it. Up at arm's length with the free hand under it
		"spray_one": _spray(one, {"hr": Vector3(0, -18, 0), "cr": Vector3(8, -14, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.12, 1.34, 0.52), "tip": Vector3(0.0, 1.0, 0.1), "lh": Vector3(0.02, 1.16, 0.46)}, Vector3(0.0, 0.05, -0.14)),
		# low along the hip on two all but straight arms
		"spray_long": _spray(long, {"hr": Vector3(0, -24, 0), "cr": Vector3(10, -12, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.24, 1.07, 0.32), "tip": Vector3(0.1, 0.0, 1.0)}, Vector3(-0.02, 0.05, -0.12)),
		# a gun, as long as it is loaded: straight out before him with the other hand under it, and a long one at the shoulder
		"aim_one": _aim(one, {"hr": Vector3(0, -10, 0), "cr": Vector3(8, -10, 0), "hd": Vector3(6, 0, 0), "prop": Vector3(-0.08, 1.33, 0.56), "tip": Vector3(0.0, 1.0, 0.1), "lh": Vector3(0.0, 1.26, 0.5)}, Vector3(0.0, 0.07, -0.14), 14.0),
		"aim_long": _aim(long, {"hr": Vector3(0, -28, 0), "cr": Vector3(10, -14, 0), "hd": Vector3(8, 8, 0), "prop": Vector3(-0.15, 1.2, 0.3), "tip": Vector3(0.05, 0.0, 1.0)}, Vector3(-0.02, 0.06, -0.14), 24.0),
		# out from the chest with a hand on either side
		"spray_wide": _spray(wide, {"hr": Vector3(0, -12, 0), "cr": Vector3(6, 4, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(0.0, 1.2, 0.44), "pr": Vector3(-20, 0, 0)}, Vector3(0.0, 0.05, -0.12)),

		# loops, upper body only: both arms beating the air over his head
		"burning": [
			_rest(0.0, on_fire),
			{"t": 0.13, "lh": Vector3(0.5, 1.4, 0.3), "rh": Vector3(-0.28, 1.9, 0.05), "cr": Vector3(-10, 14, 7)},
			_rest(0.26, on_fire),
			{"t": 0.39, "lh": Vector3(0.2, 1.75, 0.35), "rh": Vector3(-0.55, 1.55, 0.1), "cr": Vector3(12, -10, -6)},
			_rest(0.52, on_fire),
		],
		# loops, upper body only: turned away with the forearm over the eyes, the other hand up against the jet
		"sprayed": [
			_rest(0.0, away),
			{"t": 0.2, "rh": Vector3(-0.3, 1.5, 0.5), "cr": Vector3(-2, 38, 6)},
			{"t": 0.4, "rh": Vector3(-0.08, 1.3, 0.56), "cr": Vector3(-10, 28, 2)},
			_rest(0.55, away),
		],
		# two coughs that fold him up, then the free hand feels its way round
		"blinded": [
			_rest(0.0, grope),
			{"t": 0.22, "e": "in", "cr": Vector3(56, 14, 0), "hd": Vector3(62, 6, 0), "lh": Vector3(0.0, 1.2, 0.56), "rh": Vector3(-0.26, 0.95, 0.3)},
			{"t": 0.34, "e": "out", "cr": Vector3(50, 14, 0)},
			{"t": 0.50, "cr": Vector3(28, 14, 0), "hd": Vector3(28, 6, 0), "lh": Vector3(-0.04, 1.46, 0.42)},
			{"t": 0.68, "e": "in", "cr": Vector3(66, 12, 0), "hd": Vector3(72, 4, 0), "lh": Vector3(0.02, 1.08, 0.62), "rh": Vector3(-0.26, 0.85, 0.34)},
			{"t": 0.84, "e": "out", "cr": Vector3(58, 12, 0)},
			{"t": 1.2, "cr": Vector3(8, 26, 0), "hd": Vector3(4, 20, 0), "lh": Vector3(-0.06, 1.6, 0.2), "rh": Vector3(-0.7, 1.35, 0.2)},
			{"t": 1.6, "cr": Vector3(4, 10, 0), "hd": Vector3(0, -10, 0), "rh": Vector3(0.02, 1.4, 0.62)},
			_rest(1.9, grope),
		],
		# something is down over his head: he wrings it one way and hauls at it with his back hollow, the other way, and bends over to
		# shake it off. ActorBody has his hands on it, see tug
		"hooded": [
			_rest(0.0, hooded),
			{"t": 0.27, "cr": Vector3(-10, 26, 10), "hd": Vector3(-8, 14, 0)},
			{"t": 0.55, "e": "out", "cr": Vector3(-16, 0, 0), "hd": Vector3(-14, 0, 0)},
			{"t": 0.83, "cr": Vector3(8, -26, -10), "hd": Vector3(4, -14, 0)},
			{"t": 1.0, "e": "in", "cr": Vector3(40, -6, 0), "hd": Vector3(36, 0, 0)},
			_rest(1.2, hooded),
		],
		# everything goes round: the head rolls and drags the chest after it, one hand holds on to it and the other to nothing
		"dizzy": [
			_rest(0.0, dizzy),
			{"t": 0.4, "e": "lin", "cr": Vector3(18, 14, -34), "hd": Vector3(10, 0, -30), "rh": Vector3(0.14, 1.5, 0.3), "lh": Vector3(0.74, 1.1, 0.12)},
			{"t": 0.8, "e": "lin", "cr": Vector3(-14, 4, 0), "hd": Vector3(-22, 0, 0), "rh": Vector3(-0.1, 1.66, 0.04), "lh": Vector3(0.6, 1.42, -0.1)},
			{"t": 1.2, "e": "lin", "cr": Vector3(18, -10, 34), "hd": Vector3(10, 0, 30), "rh": Vector3(-0.36, 1.42, 0.26), "lh": Vector3(0.44, 0.96, 0.4)},
			_rest(1.6, dizzy),
		],
		# what was that? Out towards it with his neck, a hand behind his ear, and the head goes from side to side
		"listening": [
			_rest(0.0, hark),
			{"t": 0.5, "cr": Vector3(18, 30, 8), "hd": Vector3(4, 34, 10)},
			{"t": 0.8},
			{"t": 1.3, "cr": Vector3(22, 14, 8), "hd": Vector3(8, -4, 10)},
			{"t": 1.6},
			_rest(1.8, hark),
		],
		# loops with the whole body, for one who stays where he is. His legs are tied: bent double with his knees together he hauls
		# at it with both hands, heaves himself up with it so the feet leave the floor, and all but goes over
		"tangled": [
			_rest(0.0, tied),
			{"t": 0.16, "e": "out", "hips": Vector3(0.03, 0.72, -0.16), "hr": Vector3(34, 10, 0), "cr": Vector3(34, 8, 0), "hd": Vector3(30, 0, 0), "lh": Vector3(0.14, 0.62, 0.36), "rh": Vector3(-0.1, 0.5, 0.36)},
			{"t": 0.3, "e": "in", "hips": Vector3(0.0, 0.62, -0.2), "hr": Vector3(48, -4, 0), "cr": Vector3(40, -4, 0), "lh": Vector3(0.12, 0.34, 0.24), "rh": Vector3(-0.12, 0.34, 0.24)},
			{"t": 0.46, "e": "out", "hips": Vector3(-0.03, 0.74, -0.16), "hr": Vector3(32, -12, 0), "cr": Vector3(32, -10, 0), "lh": Vector3(0.1, 0.5, 0.36), "rh": Vector3(-0.16, 0.66, 0.36)},
			{"t": 0.6, "e": "in", "hips": Vector3(0.0, 0.7, -0.12), "hr": Vector3(28, 0, 0), "cr": Vector3(28, 0, 0), "lh": Vector3(0.24, 0.66, 0.3), "rh": Vector3(-0.24, 0.66, 0.3)},
			{"t": 0.72, "e": "out", "hips": Vector3(0.08, 0.9, -0.02), "hr": Vector3(4, 0, 16), "cr": Vector3(-6, 0, -30), "hd": Vector3(8, 0, 0), "lf": Vector3(0.07, 0.2, 0.06), "rf": Vector3(-0.03, 0.2, 0.02), "lfr": Vector2(26, 3), "rfr": Vector2(26, -3),
				"lh": Vector3(0.44, 1.0, 0.36), "rh": Vector3(-0.5, 1.66, 0.12)},
			{"t": 0.84, "e": "in", "hips": Vector3(0.09, 0.8, 0.0), "hr": Vector3(12, 0, 14), "cr": Vector3(18, 0, -26), "lf": Vector3(0.07, 0.1, 0.04), "rf": Vector3(-0.03, 0.1, 0.0), "lfr": Vector2(0, 3), "rfr": Vector2(0, -3)},
			{"t": 1.0, "e": "out", "hips": Vector3(-0.07, 0.8, -0.04), "hr": Vector3(10, 0, -12), "cr": Vector3(14, 0, 26), "lh": Vector3(0.5, 1.6, 0.16), "rh": Vector3(-0.44, 1.0, 0.34)},
			_rest(1.24, tied),
		],
		# loops, upper body: he has had it. Hanging over he rolls from one side to the other, lifts his face for air and lets it hang again
		"weak": [
			_rest(0.0, spent),
			{"t": 0.55, "cr": Vector3(56, 12, 26), "hd": Vector3(46, 0, 18), "lh": Vector3(0.36, 0.74, 0.24), "rh": Vector3(-0.08, 0.68, 0.38)},
			{"t": 1.1, "cr": Vector3(48, 0, 0), "hd": Vector3(26, 0, 0), "rh": Vector3(-0.14, 0.82, 0.34)},
			{"t": 1.65, "cr": Vector3(54, -12, -26), "hd": Vector3(50, 0, -20), "lh": Vector3(0.1, 0.68, 0.38), "rh": Vector3(-0.38, 0.74, 0.22)},
			_rest(2.2, spent),
		],
		# loops, upper body: that one went in. Folded up over both arms he gets his breath, and folds up again
		"winded": [
			_rest(0.0, folded),
			{"t": 0.3, "e": "out", "cr": Vector3(46, 8, 8), "hd": Vector3(26, 0, 6)},
			{"t": 0.55, "e": "in", "cr": Vector3(64, -4, -4), "hd": Vector3(58, 0, 0)},
			_rest(0.9, folded),
		],
		# and that one on the head: a hand on it, the other hangs, and he shakes it
		"clutching": [
			_rest(0.0, sore),
			{"t": 0.2, "hd": Vector3(36, 16, -14)},
			{"t": 0.4, "cr": Vector3(38, 4, -14), "hd": Vector3(40, -16, -14)},
			{"t": 0.6, "hd": Vector3(36, 14, -14)},
			_rest(0.85, sore),
		],
		# with his whole body, for one who stands still: at his ear; he waves them in with his free arm, and then he ducks and makes himself small round it
		"calling": [
			_rest(0.0, phones),
			{"t": 0.3, "e": "io", "hips": Vector3(0.0, 0.74, -0.05), "cr": Vector3(9, 12, 0), "hd": Vector3(6, 24, 14), "lh": Vector3(0.56, 1.24, 0.12), "lp": Vector3(0.2, -1.0, -0.2)},
			{"t": 0.55, "e": "io", "cr": Vector3(12, 6, 0), "lh": Vector3(0.16, 1.1, 0.42), "lp": Vector3(1.0, -0.4, 0.0)},
			{"t": 0.85, "e": "io", "cr": Vector3(9, 12, 0), "lh": Vector3(0.56, 1.24, 0.12), "lp": Vector3(0.2, -1.0, -0.2)},
			{"t": 1.1, "e": "io", "cr": Vector3(12, 6, 0), "lh": Vector3(0.16, 1.1, 0.42), "lp": Vector3(1.0, -0.4, 0.0)},
			{"t": 1.5, "hips": Vector3(0.0, 0.66, -0.08), "cr": Vector3(20, -14, 0), "hd": Vector3(12, -20, 14), "lh": Vector3(-0.02, 1.0, 0.26), "lp": Vector3(1.0, -0.6, -0.2)},
			{"t": 1.9, "hips": Vector3(0.0, 0.66, -0.08), "cr": Vector3(18, -10, 0), "hd": Vector3(14, 10, 16)},
			_rest(2.2, phones),
		],
		# come on, then: arms wide, and twice he waves him in with both hands
		"taunt": [
			_rest(0.0, fists),
			{"t": 0.2, "e": "out", "cr": Vector3(-14, 0, 0), "hd": Vector3(-10, 0, 0), "lh": Vector3(0.62, 1.3, 0.24), "rh": Vector3(-0.62, 1.3, 0.24), "lp": Vector3(0.4, -1, -0.4), "rp": Vector3(-0.4, -1, -0.4)},
			{"t": 0.38, "lh": Vector3(0.34, 1.46, 0.24), "rh": Vector3(-0.34, 1.46, 0.24), "cr": Vector3(-4, 0, 0)},
			{"t": 0.54, "lh": Vector3(0.62, 1.24, 0.3), "rh": Vector3(-0.62, 1.24, 0.3), "cr": Vector3(-14, 0, 0)},
			{"t": 0.72, "lh": Vector3(0.34, 1.46, 0.24), "rh": Vector3(-0.34, 1.46, 0.24), "cr": Vector3(-4, 0, 0)},
			_rest(1.07, fists),
		],
		# down on one knee at something on the floor, tugging at it; ActorBody puts his hand on it
		"stooping": [
			_rest(0.0, picks),
			{"t": 0.25, "cr": Vector3(40, 4, 0)},
			{"t": 0.45, "e": "out", "hips": Vector3(0.0, 0.54, -0.16), "cr": Vector3(28, -10, 0), "hd": Vector3(34, -8, 0)},
			{"t": 0.75, "hips": Vector3(0.0, 0.5, -0.12), "cr": Vector3(38, 0, 0)},
			_rest(1.1, picks),
		],
		# up with it before his face, over on the other side, and at arm's length against the light: he has no eyes for anything else
		"beholding": [
			_rest(0.0, beholds),
			{"t": 0.35, "rh": Vector3(-0.14, 1.3, 0.38), "hd": Vector3(26, -14, 10)},
			{"t": 0.7, "rh": Vector3(0.02, 1.34, 0.4), "hd": Vector3(24, 12, -10)},
			{"t": 1.0, "cr": Vector3(-8, -6, 0), "rh": Vector3(-0.16, 1.68, 0.42), "hd": Vector3(-22, -6, 0), "lh": Vector3(0.14, 1.3, 0.34)},
			{"t": 1.35},
			_rest(1.7, beholds),
		],
		# current: stiff all over, up on his toes with his back hollow and his arms drawn up
		"shocked": [
			_rest(0.0, stiff),
			{"t": 0.033, "e": "lin", "hips": Vector3(0.02, 0.87, -0.01), "cr": Vector3(-20, 6, 4), "hd": Vector3(-26, 8, 0), "lh": Vector3(0.46, 1.5, 0.12), "rh": Vector3(-0.42, 1.4, 0.18)},
			{"t": 0.067, "e": "lin", "hips": Vector3(-0.02, 0.85, 0.0), "cr": Vector3(-12, -6, -4), "hd": Vector3(-16, -8, 0), "lh": Vector3(0.42, 1.38, 0.18), "rh": Vector3(-0.46, 1.5, 0.12)},
			_rest(0.1, stiff),
		],
		# his feet go: the front one shoots up ahead, he sits down after it with his arms going round, and gets them in under him
		"slipping": [
			_rest(0.0, {"lh": Vector3(0.3, 1.2, 0.2), "rh": Vector3(-0.3, 1.2, 0.2)}),
			{"t": 0.09, "e": "out", "hips": Vector3(0.0, 0.74, -0.12), "hr": Vector3(-20, 14, 0), "cr": Vector3(-24, -6, 8), "hd": Vector3(14, 0, 0), "rf": Vector3(-0.12, 0.4, 0.62), "rfr": Vector2(-40, 0), "lf": Vector3(0.18, 0.1, 0.16), "lh": Vector3(0.6, 1.56, 0.06), "rh": Vector3(-0.62, 1.4, -0.3)},
			{"t": 0.2, "hips": Vector3(0.02, 0.6, -0.14), "hr": Vector3(-14, 6, 0), "cr": Vector3(-14, 16, -10), "rf": Vector3(-0.2, 0.14, 0.6), "rfr": Vector2(-14, -10), "lf": Vector3(0.2, 0.1, 0.02), "lfr": Vector2(20, 20), "lh": Vector3(0.62, 1.0, -0.2), "rh": Vector3(-0.46, 1.62, 0.12)},
			{"t": 0.33, "hips": Vector3(0.0, 0.62, 0.02), "hr": Vector3(18, -10, 0), "cr": Vector3(26, -10, 8), "hd": Vector3(-6, 0, 0), "rf": Vector3(-0.2, 0.1, 0.3), "rfr": Vector2(0, -20), "lf": Vector3(0.2, 0.1, -0.06), "lh": Vector3(0.56, 1.3, 0.3), "rh": Vector3(-0.6, 1.02, 0.24)},
			_rest(0.5, {"hd": Vector3(4, 0, 0), "lh": Vector3(0.34, 1.2, 0.24), "rh": Vector3(-0.44, 1.14, 0.34)}),
		],
		# a foot is held back and the rest of him goes on over it: arms flung out, the trunk all but level and a hand to the floor
		# before the other foot gets there. He pushes off with that hand, and over three steps, each less bent than the last, he has
		# himself again. The feet that stand go back under him as fast as Player lets him go on
		"tripping": [
			_rest(0.0, {"lh": Vector3(0.3, 1.2, 0.2), "rh": Vector3(-0.3, 1.2, 0.2)}),
			{"t": 0.05, "e": "out", "hips": Vector3(0.0, 0.8, 0.12), "hr": Vector3(24, -10, 4), "cr": Vector3(8, 0, 0), "hd": Vector3(-14, 0, 0), "rf": Vector3(-0.1, 0.16, -0.44), "rfr": Vector2(58, 0), "lf": Vector3(0.12, 0.18, 0.1), "lfr": Vector2(20, 0), "lh": Vector3(0.62, 1.36, 0.3), "rh": Vector3(-0.62, 1.5, 0.1)},
			{"t": 0.13, "e": "lin", "hips": Vector3(0.0, 0.7, 0.26), "hr": Vector3(50, -8, 8), "cr": Vector3(24, 0, 0), "hd": Vector3(-6, 0, 0), "rf": Vector3(-0.1, 0.2, -0.52), "rfr": Vector2(76, 0), "lf": Vector3(0.12, 0.22, 0.26), "lfr": Vector2(0, 0), "lh": Vector3(0.56, 0.96, 0.86), "rh": Vector3(-0.6, 1.26, 0.7)},
			{"t": 0.22, "e": "out", "hips": Vector3(0.03, 0.57, 0.26), "hr": Vector3(58, 8, 10), "cr": Vector3(28, 0, 6), "hd": Vector3(10, 0, 0), "rf": Vector3(-0.14, 0.34, -0.44), "lf": Vector3(0.18, 0.1, 0.55), "lfr": Vector2(0, 8), "lh": Vector3(0.34, 0.2, 0.86), "rh": Vector3(-0.46, 0.66, 0.9)},
			{"t": 0.30, "e": "lin", "hips": Vector3(0.03, 0.58, 0.26), "hr": Vector3(50, 4, 6), "cr": Vector3(28, 6, 4), "rf": Vector3(-0.14, 0.32, -0.1), "rfr": Vector2(56, 0), "lf": Vector3(0.18, 0.1, 0.38), "lh": Vector3(0.36, 0.4, 0.8), "rh": Vector3(-0.44, 0.66, 0.7)},
			{"t": 0.40, "e": "lin", "hips": Vector3(0.0, 0.62, 0.22), "hr": Vector3(38, -6, -4), "cr": Vector3(24, 0, -6), "hd": Vector3(4, 0, 0), "rf": Vector3(-0.17, 0.1, 0.34), "rfr": Vector2(0, -6), "lf": Vector3(0.17, 0.16, 0.14), "lfr": Vector2(38, 4), "lh": Vector3(0.52, 0.8, 0.6), "rh": Vector3(-0.44, 0.8, 0.42)},
			{"t": 0.55, "e": "lin", "hips": Vector3(0.02, 0.72, 0.16), "hr": Vector3(24, 4, 4), "cr": Vector3(16, 0, 4), "rf": Vector3(-0.15, 0.1, 0.12), "lf": Vector3(0.18, 0.1, 0.34), "lfr": Vector2(0, 8), "lh": Vector3(0.48, 1.04, 0.36), "rh": Vector3(-0.4, 0.98, 0.4)},
			_rest(0.733, {"hips": Vector3(0.0, 0.82, 0.05), "hd": Vector3(4, 0, 0), "lf": Vector3(0.14, 0.1, 0.2), "rf": Vector3(-0.14, 0.1, -0.06), "lh": Vector3(0.3, 1.15, 0.22), "rh": Vector3(-0.3, 1.15, 0.22)}),
		],
	}
