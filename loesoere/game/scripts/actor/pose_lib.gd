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
		{"t": lerpf(contact, end, 0.45), "hips": Vector3(0.0, 0.72, 0.04), "hr": Vector3(16, 6, 0), "cr": Vector3(12, 8, 0), "hd": Vector3(16, 0, 0), "rfr": Vector2(0, -25), "prop": Vector3(0.1, 0.92, 0.6), "tip": Vector3(0.1, 0.3, 0.9)},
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


static func _with(p: Dictionary, more: Dictionary) -> Dictionary:
	p.merge(more, true)
	return p


## The trunk behind a blow: how far round the hips are and how much further the chest, and how far each of them leans
## ahead (degrees). Ahead is at the other one and not the way they are turned: with pitch alone he would bow to the side.
static func _behind(hips_yaw: float, hips_lean: float, chest_yaw: float, chest_lean: float) -> Dictionary:
	var a := deg_to_rad(hips_yaw)
	var b := a + deg_to_rad(chest_yaw)
	return {"hr": Vector3(hips_lean * cos(a), hips_yaw, hips_lean * sin(a)), "cr": Vector3(chest_lean * cos(b), chest_yaw, chest_lean * sin(b))}


## The chair at somebody on the floor: slung up behind the strong shoulder, round and down on him, castors first, with
## the back and the knees going after it.
static func _wide_down(rest: Dictionary, swing: float, contact: float, end: float) -> Array:
	return [
		_rest(0.0, rest),
		_with(_slung(Vector3(-0.02, 0.78, -0.02), -56, -20, 1.2, 0.44), {"t": swing * 0.45, "e": "in", "hr": Vector3(2, -36, 0), "cr": Vector3(-4, -14, 0), "lf": Vector3(0.18, 0.1, 0.34)}),
		_with(_slung(Vector3(-0.06, 0.8, -0.1), -112, 32, 1.4, 0.4), {"t": swing, "e": "out", "hr": Vector3(-4, -70, 0), "cr": Vector3(-6, -34, 0), "hd": Vector3(16, -20, 0)}),
		_with(_slung(Vector3(0.0, 0.76, 0.04), -62, 12, 1.32, 0.46), {"t": lerpf(swing, contact, 0.5), "e": "in", "hr": Vector3(10, -36, 0), "cr": Vector3(8, -20, 0)}),
		_with(_slung(Vector3(0.02, 0.56, 0.12), -8, -38, 0.8, 0.6), {"t": contact, "e": "lin", "hr": Vector3(26, 0, 0), "cr": Vector3(22, -4, 0), "hd": Vector3(30, 0, 0), "rfr": Vector2(24, -20)}),
		_with(_slung(Vector3(0.01, 0.68, 0.06), 4, -40, 0.98, 0.52), {"t": lerpf(contact, end, 0.4), "hr": Vector3(18, 0, 0), "cr": Vector3(12, 2, 0), "hd": Vector3(20, 0, 0)}),
		_with(_slung(Vector3(0.0, 0.77, 0.04), 2, -58, 1.1, 0.42), {"t": lerpf(contact, end, 0.72), "hr": Vector3(4, -6, 0), "cr": Vector3(-6, 3, 0), "hd": Vector3(6, 0, 0), "rfr": Vector2(0, -25)}),
		_rest(end, rest),
	]


static func all() -> Dictionary:
	var fists := {"lh": Vector3(0.16, 1.34, 0.3), "rh": Vector3(-0.2, 1.3, 0.12)}
	var long := {"cr": Vector3(6, 4, 0), "prop": Vector3(-0.16, 1.0, 0.3), "tip": Vector3(0.3, 0.75, 0.6)}
	var one := {"cr": Vector3(4, -4, 0), "prop": Vector3(-0.3, 1.08, 0.3), "tip": Vector3(0.05, 1.0, 0.15), "lh": Vector3(0.26, 1.15, 0.24)}
	# by its back before him on all but straight arms, seat and castors out from his knees, hips under it and his back leaning away from it
	var wide := _with(_slung(Vector3(0.0, 0.8, 0.04), 0, -70, 1.12, 0.36), {"hr": Vector3(-2, -10, 0), "cr": Vector3(-14, 4, 0)})
	# the elbow stands out to the side, so the arm over the eyes also shows from above
	var away := {"cr": Vector3(-8, 34, 4), "hd": Vector3(14, 40, 0), "lh": Vector3(-0.1, 1.6, 0.16), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.16, 1.42, 0.58), "rp": Vector3(-1.0, -0.4, 0.0)}
	var grope := {"cr": Vector3(6, 14, 0), "hd": Vector3(6, 0, 0), "lh": Vector3(-0.06, 1.6, 0.2), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.45, 1.35, 0.5), "rp": Vector3(-1.0, -0.4, 0.0)}
	var aim := {"hr": Vector3(0, -13, 0), "cr": Vector3(12, -20, 0), "hd": Vector3(6, 0, 0), "prop": Vector3(-0.41, 0.82, 0.1), "tip": Vector3(0.0, 0.1, 1.0)}
	var braced := {"cr": Vector3(28, -16, 0)}
	# the guard of the captured punches, to leave from and come back to
	var guard := {"hips": Vector3(0.02, 0.83, -0.02), "hr": Vector3(4, -13, 0), "cr": Vector3(6, -10, 0), "lf": Vector3(0.2, 0.1, 0.13), "rf": Vector3(-0.16, 0.1, -0.27),
		"lh": Vector3(0.12, 1.42, 0.24), "rh": Vector3(-0.22, 1.32, 0.06)}
	return {
		"carry_one": [_rest(0.0, one), _rest(0.1)],
		"carry_long": [_rest(0.0, long), _rest(0.1)],
		"carry_wide": [_rest(0.0, wide), _rest(0.1)],
		"carry_overhead": [_rest(0.0, {"hr": Vector3(0, -8, 0), "cr": Vector3(-6, 0, 0), "prop": Vector3(0.0, 1.98, 0.08), "pr": Vector3.ZERO}), _rest(0.1)],
		"carry_shield": [_rest(0.0, {"prop": Vector3(0.0, 1.1, 0.4), "pr": Vector3.ZERO}), _rest(0.1)],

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

		# the same from 0.35 on, when it has landed: it does not go through him but takes him along, pressed on with the hips
		# and at last on straight arms, until he falls away from it and it comes free
		"long_swing_on": [
			_with(_behind(40, 28, 30, 18), {"t": 0.0, "hips": Vector3(0.1, 0.7, 0.28), "hd": Vector3(10, 0, 0), "lf": Vector3(0.18, 0.1, 0.48), "rfr": Vector2(38, -10), "prop": Vector3(0.28, 1.12, 0.84), "tip": Vector3(-0.5, 0.05, 0.88)}),
			_with(_behind(40, 28, 30, 18), {"t": 0.35}),
			_with(_behind(52, 31, 33, 20), {"t": 0.455, "e": "in", "hips": Vector3(0.12, 0.69, 0.34), "prop": Vector3(0.36, 1.1, 0.9), "tip": Vector3(-0.24, 0.02, 0.97)}),
			_with(_behind(62, 32, 36, 20), {"t": 0.534, "e": "lin", "hips": Vector3(0.13, 0.68, 0.37), "hd": Vector3(14, 12, 0), "prop": Vector3(0.46, 1.04, 0.88), "tip": Vector3(0.12, -0.02, 1.0)}),
			_with(_behind(80, 28, 42, 16), {"t": 0.65, "e": "out", "hips": Vector3(0.13, 0.7, 0.33), "hd": Vector3(14, 28, 0), "rfr": Vector2(34, 10), "prop": Vector3(0.74, 0.94, 0.62), "tip": Vector3(0.95, 0.05, 0.25)}),
			_with(_behind(38, 12, 26, 8), {"t": 0.76, "hips": Vector3(0.05, 0.78, 0.15), "hd": Vector3(4, 0, 0), "rfr": Vector2(12, 0), "prop": Vector3(0.36, 1.04, 0.54), "tip": Vector3(0.75, 0.5, 0.4)}),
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
			{"t": 0.14, "e": "out", "hips": Vector3(-0.05, 0.83, -0.12), "hr": Vector3(-6, -56, 0), "cr": Vector3(-10, -28, -6), "lf": Vector3(0.16, 0.1, 0.36), "prop": Vector3(-0.42, 1.6, -0.3), "tip": Vector3(-0.1, 0.9, -0.5), "lh": Vector3(0.16, 1.4, 0.46)},
			{"t": 0.21, "e": "in", "hips": Vector3(0.04, 0.82, 0.13), "hr": Vector3(12, 16, 0), "cr": Vector3(12, 14, 0), "prop": Vector3(-0.16, 1.52, 0.6), "tip": Vector3(0.0, 0.7, 0.8), "lh": Vector3(0.4, 1.1, 0.0)},
			{"t": 0.30, "e": "out", "hr": Vector3(14, 34, 0), "cr": Vector3(16, 26, 0), "prop": Vector3(0.12, 1.1, 0.52), "tip": Vector3(0.2, 0.0, 1.0)},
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
		# 0.20 / 0.27 / 0.60 — two hands from the hip, turning
		"throw_two": [
			_rest(0.0, wide),
			_with(_slung(Vector3(-0.08, 0.77, -0.12), -80, -44, 1.06, 0.44), {"t": 0.20, "e": "out", "hr": Vector3(2, -54, 0), "cr": Vector3(-2, -22, 0), "lf": Vector3(0.16, 0.1, 0.38)}),
			_with(_slung(Vector3(0.04, 0.82, 0.06), 0, -74, 1.32, 0.42), {"t": 0.27, "e": "in", "hr": Vector3(8, 10, 0), "cr": Vector3(6, 0, 0)}),
			_with(_slung(Vector3(0.05, 0.82, 0.12), 14, -60, 1.36, 0.48), {"t": 0.36, "e": "out", "hr": Vector3(12, 22, 0), "cr": Vector3(10, 4, 0)}),
			_rest(0.6, wide),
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
			# the blow has him past his front foot: the back one comes through and is put down ahead of it, eight ticks after the hit stop
			_with(_behind(58, 26, 36, 16), {"t": 0.56, "e": "lin", "hips": Vector3(0.02, 0.71, 0.36), "rf": Vector3(-0.22, 0.1, 0.52), "rfr": Vector2(0, -8), "rh": Vector3(0.44, 1.16, 0.72), "lh": Vector3(0.44, 1.05, 0.1)}),
			# and he sinks over it before he comes up again
			_with(_behind(46, 24, 28, 14), {"t": 0.66, "e": "out", "hips": Vector3(-0.03, 0.68, 0.39), "rh": Vector3(0.36, 1.1, 0.8), "lh": Vector3(0.42, 1.08, 0.26)}),
			_with(_behind(0, 12, 6, 10), {"t": 0.84, "hips": Vector3(-0.03, 0.74, 0.37), "hd": Vector3(4, 0, 0), "rh": Vector3(-0.1, 1.24, 0.7), "lh": Vector3(0.24, 1.3, 0.62)}),
			_with(_behind(-10, 8, 4, 8), {"t": 1.03, "hips": Vector3(0.0, 0.82, 0.34)}),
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
	}
