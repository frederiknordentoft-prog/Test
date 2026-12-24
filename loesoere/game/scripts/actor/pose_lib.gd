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


## The chair at somebody on the floor: heaved up over the strong shoulder with the castors in the air behind him, then
## over in an arc and down, castors first, on all but straight arms with the back and the knees going after it.
static func _wide_down(rest: Dictionary, swing: float, contact: float, end: float) -> Array:
	return [
		_rest(0.0, rest),
		{"t": swing * 0.4, "e": "in", "hips": Vector3(-0.01, 0.77, 0.0), "hr": Vector3(3, -27, -5), "cr": Vector3(-9, -20, -2), "lf": Vector3(0.18, 0.1, 0.34), "prop": Vector3(0.29, 1.49, 0.43), "pr": Vector3(-52, -22, -58)},
		{"t": swing, "e": "out", "hips": Vector3(0.04, 0.83, 0.0), "hr": Vector3(-5, -61, 3), "cr": Vector3(-13, -30, -1), "hd": Vector3(16, 0, 0), "prop": Vector3(0.03, 1.22, 0.3), "pr": Vector3(-36, -2, -151)},
		{"t": lerpf(swing, contact, 0.5), "e": "in", "hips": Vector3(0.01, 0.75, 0.04), "hr": Vector3(6, -17, 1), "cr": Vector3(8, -5, -5), "prop": Vector3(0.18, 1.15, 0.43), "pr": Vector3(-11, 24, -112)},
		{"t": contact, "e": "lin", "hips": Vector3(0.01, 0.48, 0.15), "hr": Vector3(26, -26, 12), "cr": Vector3(19, 11, 11), "hd": Vector3(30, 0, 0), "rfr": Vector2(24, -20), "prop": Vector3(0.05, 0.83, 0.68), "pr": Vector3(-31, 29, -27)},
		{"t": lerpf(contact, end, 0.35), "hips": Vector3(0.01, 0.65, 0.03), "hr": Vector3(22, 2, 2), "cr": Vector3(13, 8, 1), "hd": Vector3(20, 0, 0), "prop": Vector3(0.36, 1.1, 0.49), "pr": Vector3(-28, 39, -29)},
		{"t": lerpf(contact, end, 0.7), "hips": Vector3(0.0, 0.76, 0.0), "hr": Vector3(4, -9, 4), "cr": Vector3(-12, 2, -1), "hd": Vector3(4, 0, 0), "rfr": Vector2(0, -25), "prop": Vector3(0.27, 1.37, 0.31), "pr": Vector3(-29, 10, -5)},
		_rest(end, rest),
	]


static func all() -> Dictionary:
	var fists := {"lh": Vector3(0.16, 1.34, 0.3), "rh": Vector3(-0.2, 1.3, 0.12)}
	var long := {"cr": Vector3(6, 4, 0), "prop": Vector3(-0.16, 1.0, 0.3), "tip": Vector3(0.3, 0.75, 0.6)}
	var one := {"cr": Vector3(4, -4, 0), "prop": Vector3(-0.3, 1.08, 0.3), "tip": Vector3(0.05, 1.0, 0.15), "lh": Vector3(0.26, 1.15, 0.24)}
	# upright before him on all but straight arms, hips under it and the back leaning away from it
	var wide := {"hips": Vector3(0.0, 0.8, 0.04), "hr": Vector3(-2, -10, 0), "cr": Vector3(-14, 4, 0), "prop": Vector3(0.0, 1.07, 0.41), "pr": Vector3(-14, 0, 0)}
	# the elbow stands out to the side, so the arm over the eyes also shows from above
	var away := {"cr": Vector3(-8, 34, 4), "hd": Vector3(14, 40, 0), "lh": Vector3(-0.1, 1.6, 0.16), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.16, 1.42, 0.58), "rp": Vector3(-1.0, -0.4, 0.0)}
	var grope := {"cr": Vector3(6, 14, 0), "hd": Vector3(6, 0, 0), "lh": Vector3(-0.06, 1.6, 0.2), "lp": Vector3(1.0, 0.1, 0.5), "rh": Vector3(-0.45, 1.35, 0.5), "rp": Vector3(-1.0, -0.4, 0.0)}
	return {
		"carry_one": [_rest(0.0, one), _rest(0.1)],
		"carry_long": [_rest(0.0, long), _rest(0.1)],
		"carry_wide": [_rest(0.0, wide), _rest(0.1)],
		"carry_overhead": [_rest(0.0, {"hr": Vector3(0, -8, 0), "cr": Vector3(-6, 0, 0), "prop": Vector3(0.0, 1.98, 0.08), "pr": Vector3.ZERO}), _rest(0.1)],
		"carry_shield": [_rest(0.0, {"prop": Vector3(0.0, 1.1, 0.4), "pr": Vector3.ZERO}), _rest(0.1)],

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

		# 0.16 / 0.24 / 0.60 — pole, flat cut from the right
		"long_quick": [
			_rest(0.0, long),
			{"t": 0.16, "e": "out", "hips": Vector3(-0.05, 0.81, -0.09), "hr": Vector3(4, -58, 0), "cr": Vector3(0, -30, -4), "lf": Vector3(0.16, 0.1, 0.28), "prop": Vector3(-0.36, 1.2, 0.02), "tip": Vector3(-0.6, 0.4, -0.7)},
			{"t": 0.20, "e": "in", "hips": Vector3(0.0, 0.79, 0.02), "hr": Vector3(8, -22, 0), "cr": Vector3(6, -8, 0), "prop": Vector3(-0.32, 1.14, 0.44), "tip": Vector3(-1.0, 0.1, 0.15)},
			{"t": 0.24, "e": "lin", "hips": Vector3(0.07, 0.79, 0.06), "hr": Vector3(6, 30, 0), "cr": Vector3(6, 32, 0), "prop": Vector3(0.27, 1.12, 0.56), "tip": Vector3(-0.48, 0.05, 0.88)},
			{"t": 0.32, "e": "out", "hr": Vector3(8, 34, 0), "cr": Vector3(6, 28, 0), "prop": Vector3(0.26, 1.08, 0.5), "tip": Vector3(1.0, 0.05, 0.1)},
			{"t": 0.40, "e": "out", "hr": Vector3(8, 36, 0), "cr": Vector3(6, 32, 0), "prop": Vector3(0.3, 1.08, 0.3), "tip": Vector3(0.85, 0.2, -0.5)},
			_rest(0.6, long),
		],
		# 0.25 / 0.35 / 0.85 — pole, everything behind it
		"long_swing": [
			_rest(0.0, long),
			{"t": 0.25, "e": "out", "hips": Vector3(-0.1, 0.78, -0.14), "hr": Vector3(4, -74, 0), "cr": Vector3(-4, -44, -6), "lf": Vector3(0.18, 0.1, 0.36), "hd": Vector3(4, -10, 0), "prop": Vector3(-0.4, 1.28, -0.12), "tip": Vector3(-0.25, 0.35, -0.95), "rfr": Vector2(0, -50)},
			{"t": 0.30, "e": "in", "hips": Vector3(0.0, 0.76, 0.02), "hr": Vector3(8, -26, 0), "cr": Vector3(6, -14, 0), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.38, 1.14, 0.44), "tip": Vector3(-1.0, 0.05, 0.1)},
			{"t": 0.35, "e": "lin", "hips": Vector3(0.1, 0.75, 0.1), "hr": Vector3(8, 36, 0), "cr": Vector3(8, 34, 0), "prop": Vector3(0.28, 1.1, 0.58), "tip": Vector3(-0.5, 0.03, 0.88)},
			{"t": 0.44, "e": "out", "hr": Vector3(8, 52, 0), "cr": Vector3(6, 40, 0), "prop": Vector3(0.34, 1.08, 0.44), "tip": Vector3(1.0, 0.1, -0.15), "rf": Vector3(-0.16, 0.1, -0.1), "rfr": Vector2(25, 10)},
			{"t": 0.56, "e": "out", "hr": Vector3(6, 60, 0), "cr": Vector3(4, 46, 0), "prop": Vector3(0.36, 1.14, 0.14), "tip": Vector3(0.5, 0.35, -0.9)},
			{"t": 0.70, "hips": Vector3(0.02, 0.8, 0.05), "hr": Vector3(6, 16, 0), "cr": Vector3(6, 20, 0), "prop": Vector3(0.18, 1.1, 0.44), "tip": Vector3(0.9, 0.6, 0.1)},
			_rest(0.85, long),
		],

		"long_quick_down": _long_down(long, 0.16, 0.24, 0.6, 0.0),
		"long_swing_down": _long_down(long, 0.25, 0.35, 0.85, 1.0),
		"wide_shove_down": _wide_down(wide, 0.17, 0.23, 0.6),
		"wide_swing_down": _wide_down(wide, 0.3, 0.4, 1.0),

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

		# 0.17 / 0.23 / 0.60 — the chair tipped on its side by the shoulder and rammed out, castors first
		"wide_shove": [
			_rest(0.0, wide),
			{"t": 0.07, "hips": Vector3(-0.02, 0.79, -0.04), "hr": Vector3(-4, -27, -1), "cr": Vector3(-10, -10, 0), "prop": Vector3(0.1, 1.24, 0.29), "pr": Vector3(-26, -3, -29)},
			{"t": 0.17, "e": "out", "hips": Vector3(-0.18, 0.61, -0.09), "hr": Vector3(-11, -88, 14), "cr": Vector3(26, 12, -12), "hd": Vector3(4, 0, 0), "lf": Vector3(0.16, 0.1, 0.34), "prop": Vector3(0.27, 1.29, 0.05), "pr": Vector3(-47, 3, -73)},
			{"t": 0.23, "e": "in", "hips": Vector3(0.02, 0.7, 0.06), "hr": Vector3(33, 3, 7), "cr": Vector3(20, -17, -9), "rfr": Vector2(24, -20), "prop": Vector3(-0.14, 1.18, 0.68), "pr": Vector3(-15, 112, -97)},
			{"t": 0.32, "e": "out", "hips": Vector3(0.08, 0.85, 0.18), "hr": Vector3(27, 30, -9), "cr": Vector3(14, 3, 7), "prop": Vector3(0.04, 1.23, 0.7), "pr": Vector3(-55, 90, -73)},
			{"t": 0.43, "hips": Vector3(0.03, 0.77, 0.06), "hr": Vector3(-4, 40, 1), "cr": Vector3(8, 22, 11), "prop": Vector3(-0.2, 1.24, 0.44), "pr": Vector3(-19, 46, -4)},
			{"t": 0.50, "hips": Vector3(0.0, 0.78, 0.0), "hr": Vector3(4, 4, -6), "cr": Vector3(-8, 11, -3), "rfr": Vector2(0, -25), "prop": Vector3(-0.02, 1.35, 0.43), "pr": Vector3(-19, 6, 15)},
			_rest(0.6, wide),
		],
		# 0.30 / 0.40 / 1.00 — the chair laid over and slung round flat like a hammer, castors outermost: the hips go against
		# it in the windup, the arms are all but straight at the hit, and then its weight drags him round and down after it
		"wide_swing": [
			_rest(0.0, wide),
			{"t": 0.13, "e": "io", "hips": Vector3(-0.01, 0.78, 0.02), "hr": Vector3(17, -39, -7), "cr": Vector3(-12, -20, 0), "lf": Vector3(0.18, 0.1, 0.36), "prop": Vector3(-0.07, 1.37, 0.63), "pr": Vector3(-18, -45, -24)},
			{"t": 0.30, "e": "out", "hips": Vector3(-0.03, 0.81, -0.15), "hr": Vector3(7, -86, -4), "cr": Vector3(-14, 4, -13), "hd": Vector3(4, -14, 0), "prop": Vector3(-0.37, 1.16, 0.17), "pr": Vector3(-2, -63, -85), "rfr": Vector2(0, -60)},
			{"t": 0.35, "e": "in", "hips": Vector3(0.18, 0.84, 0.05), "hr": Vector3(26, -49, 10), "cr": Vector3(25, -56, -13), "hd": Vector3(4, 0, 0), "prop": Vector3(-0.43, 1.14, 0.2), "pr": Vector3(1, 18, -72)},
			{"t": 0.40, "e": "lin", "hips": Vector3(0.01, 0.78, 0.03), "hr": Vector3(24, -4, 4), "cr": Vector3(33, 9, 6), "rfr": Vector2(24, -20), "prop": Vector3(-0.24, 1.08, 0.64), "pr": Vector3(-56, 87, -78)},
			{"t": 0.50, "e": "out", "hips": Vector3(0.1, 0.66, 0.11), "hr": Vector3(12, 44, 6), "cr": Vector3(22, 36, 2), "prop": Vector3(0.22, 0.96, 0.64), "pr": Vector3(-66, 89, -31), "rf": Vector3(-0.12, 0.1, 0.1), "rfr": Vector2(20, 15)},
			{"t": 0.64, "e": "out", "hips": Vector3(0.09, 0.75, 0.11), "hr": Vector3(29, 82, 4), "cr": Vector3(-12, 58, -2), "prop": Vector3(0.53, 1.05, 0.53), "pr": Vector3(-49, 135, -33)},
			{"t": 0.74, "hips": Vector3(0.09, 0.65, 0.15), "hr": Vector3(1, 89, 16), "cr": Vector3(-7, 45, 3), "prop": Vector3(0.37, 1.11, 0.61), "pr": Vector3(-12, 78, 67)},
			{"t": 0.82, "hips": Vector3(0.01, 0.76, 0.02), "hr": Vector3(11, 38, 5), "cr": Vector3(-6, 23, -3), "prop": Vector3(0.3, 1.36, 0.33), "pr": Vector3(-14, 47, 33), "rf": Vector3(-0.14, 0.1, -0.2), "rfr": Vector2(0, -25)},
			_rest(1.0, wide),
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
		# 0.20 / 0.27 / 0.60 — two hands from the hip, turning
		"throw_two": [
			_rest(0.0, wide),
			{"t": 0.06, "hips": Vector3(-0.02, 0.8, -0.04), "hr": Vector3(-1, -22, 0), "cr": Vector3(-12, -8, 0), "prop": Vector3(-0.2, 1.2, 0.42), "pr": Vector3(-28, -32, 0)},
			{"t": 0.20, "e": "out", "hips": Vector3(-0.08, 0.77, -0.14), "hr": Vector3(0, -60, 0), "cr": Vector3(-6, -30, -4), "lf": Vector3(0.16, 0.1, 0.38), "prop": Vector3(-0.42, 1.08, 0.12), "pr": Vector3(-12, -64, 0)},
			{"t": 0.27, "e": "in", "hips": Vector3(0.04, 0.82, 0.14), "hr": Vector3(8, 14, 0), "cr": Vector3(4, 12, 0), "prop": Vector3(0.02, 1.26, 0.64), "pr": Vector3(18, 4, 0)},
			{"t": 0.36, "e": "out", "hr": Vector3(12, 26, 0), "cr": Vector3(10, 18, 0), "prop": Vector3(0.08, 1.26, 0.56)},
			_rest(0.6, wide),
		],

		# 0.36 / 0.46 / 0.95 — the opponent's big one, readable from above
		"haymaker": [
			_rest(0.0, fists),
			{"t": 0.36, "e": "out", "hips": Vector3(-0.1, 0.8, -0.16), "hr": Vector3(-4, -70, 0), "cr": Vector3(-10, -40, -8), "lf": Vector3(0.18, 0.1, 0.34), "lh": Vector3(0.06, 1.35, 0.42), "rh": Vector3(-0.62, 1.5, -0.42), "rp": Vector3(-1, -0.3, -0.4)},
			{"t": 0.42, "e": "in", "hips": Vector3(0.0, 0.79, 0.04), "hr": Vector3(8, -18, 0), "cr": Vector3(8, -6, 0), "rh": Vector3(-0.62, 1.4, 0.36), "lh": Vector3(0.3, 1.2, 0.2)},
			{"t": 0.46, "e": "lin", "hips": Vector3(0.05, 0.78, 0.14), "hr": Vector3(12, 30, 0), "cr": Vector3(10, 24, 0), "rh": Vector3(-0.02, 1.42, 0.72), "lh": Vector3(0.44, 1.1, -0.02)},
			{"t": 0.58, "e": "out", "hr": Vector3(12, 52, 0), "cr": Vector3(10, 34, 0), "rh": Vector3(0.44, 1.2, 0.42), "lh": Vector3(0.4, 1.0, -0.2)},
			_rest(0.95, fists),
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
