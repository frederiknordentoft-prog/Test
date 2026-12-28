extends RefCounted
const BITE := 0.65
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"mannequin_doll_torso", &"mannequin_doll_legs"]
const Pot := preload("res://props/stock_pot/build.gd")
const SKIN := Color(0.95, 0.93, 0.88)
const JOINT := Color(0.24, 0.24, 0.26)
const STEEL := Color(0.72, 0.74, 0.77)
const TAG := Color(0.88, 0.1, 0.08)
const GLOSS := {"rough": 0.22}
const WAIST := 0.14                    ## where the two halves meet

## 1.78 m on its plate. The leg it stands on is under the middle: that is the handle.
static func build(k: PropKit) -> void:
	lower(k, Vector3.ZERO)
	k.stack(1)
	k.cyl(0.08, 0.03, Vector3(0, WAIST, 0), JOINT)
	k.stack(2)
	upper(k, Vector3.ZERO)
	k.wear()
	upper(k, Vector3.ZERO, true)
	k.solid_box(Vector3(0.36, 0.5, 0.2), Vector3(0, 0.33, 0))
	k.solid_ball(0.11, Vector3(0, 0.76, 0.01))
	k.solid_box(Vector3(0.26, 0.55, 0.18), Vector3(0.02, -0.15, 0))
	k.solid_cyl(0.05, 0.45, Vector3(0, -0.64, 0))
	k.solid_cyl(0.145, 0.03, Vector3(0.06, -0.875, 0.02))
	k.center_of_mass(Vector3(0, 0.1, 0))
	k.grip_a(Vector3(-0.011, -0.54, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.002, -0.8, -0.01), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.45, 0))
	k.part(2, Vector3(0, -0.4, 0))

## From the waist up: no face, one hand on the hip and one held out. `hurt`: the crown knocked in, so it is seen to be hollow, and the arm hangs broken at the elbow.
static func upper(k: PropKit, at: Vector3, hurt := false) -> void:
	if hurt:
		k.ball(0.07, at + Vector3(0, 0.755, 0.0), JOINT, {"rough": 1.0})
		_skull(k, Transform3D(Basis(Vector3.BACK, 0.35) * Basis(Vector3.RIGHT, 0.45), at + Vector3(0, 0.775, 0)), Vector2(0, 360), 0.7)
	else:
		k.ball(0.092, at + Vector3(0, 0.775, 0.0), SKIN, {"squash": Vector3(0.92, 1.24, 1.08), "rough": 0.22})
	k.cyl(0.047, 0.12, at + Vector3(0, 0.625, -0.01), SKIN, GLOSS)
	k.cyl(0.053, 0.02, at + Vector3(0, 0.605, -0.008), JOINT)
	k.ball(0.15, at + Vector3(0, 0.43, 0), SKIN, {"squash": Vector3(1.1, 1.1, 0.78), "rough": 0.22})
	k.rod(at + Vector3(-0.17, 0.53, 0), at + Vector3(0.17, 0.53, 0), 0.056, SKIN, GLOSS)
	k.cyl(0.1, 0.2, at + Vector3(0, 0.255, 0), SKIN, {"top": 0.135, "rough": 0.22})
	for s: float in [1.0, -1.0]:
		k.ball(0.062, at + Vector3(s * 0.07, 0.455, 0.085), SKIN, {"squash": Vector3(1, 1, 0.75), "rough": 0.22})
		k.ball(0.062, at + Vector3(s * 0.195, 0.53, 0), JOINT)
	# hand on the hip
	limb(k, at, Vector3(-0.215, 0.525, 0), Vector3(-0.36, 0.29, -0.05), 0.045, 0.036)
	limb(k, at, Vector3(-0.36, 0.29, -0.05), Vector3(-0.19, 0.13, 0.035), 0.036, 0.026)
	k.ball(0.04, at + Vector3(-0.155, 0.11, 0.055), SKIN, {"squash": Vector3(0.9, 1.2, 0.55), "rough": 0.22})
	# and the one held out
	limb(k, at, Vector3(0.215, 0.525, 0), Vector3(0.31, 0.27, -0.02), 0.045, 0.036)
	var fore := func(p: PropKit) -> void:
		limb(p, at, Vector3(0.31, 0.27, -0.02), Vector3(0.41, 0.2, 0.2), 0.036, 0.026)
		p.ball(0.045, at + Vector3(0.43, 0.19, 0.25), SKIN, {"squash": Vector3(0.8, 0.45, 1.3), "rough": 0.22})
		p.ball(0.03, at + Vector3(0.405, 0.195, 0.19), JOINT)
	if hurt:
		k.ball(0.044, at + Vector3(0.315, 0.255, -0.02), JOINT)
		k.rod(at + Vector3(0.31, 0.27, -0.02), at + Vector3(0.335, 0.2, -0.02), 0.014, STEEL)
		Pot.moved(k, Transform3D(Basis.IDENTITY, at + Vector3(0.34, 0.2, -0.02)) * Transform3D(Basis(Vector3(1, 0, -0.45).normalized(), 1.25)) * Transform3D(Basis.IDENTITY, -at - Vector3(0.31, 0.27, -0.02)), fore)
	else:
		fore.call(k)
	# the price hangs round its neck
	k.rod(at + Vector3(-0.045, 0.61, 0.035), at + Vector3(0.0, 0.5, 0.125), 0.008, TAG)
	k.rod(at + Vector3(0.045, 0.61, 0.035), at + Vector3(0.0, 0.5, 0.125), 0.008, TAG)
	k.box(Vector3(0.1, 0.14, 0.012), at + Vector3(0, 0.43, 0.15), TAG, {"rot": Vector3(-6, 0, 8), "rough": 0.74})
	k.box(Vector3(0.06, 0.025, 0.004), at + Vector3(0, 0.43, 0.159), Color.WHITE, {"rot": Vector3(-6, 0, 8), "rough": 0.74})

## From the waist down with the plate it stands on.
static func lower(k: PropKit, at: Vector3) -> void:
	k.cyl(0.107, 0.022, at + Vector3(0, WAIST, 0), JOINT)
	k.cyl(0.14, 0.12, at + Vector3(0, 0.08, 0), SKIN, {"top": 0.105, "rough": 0.22})
	k.ball(0.15, at + Vector3(0, 0.0, 0), SKIN, {"squash": Vector3(1.08, 0.8, 0.85), "rough": 0.22})
	# this one carries it
	limb(k, at, Vector3(-0.075, -0.03, 0), Vector3(-0.02, -0.43, 0.015), 0.082, 0.052)
	limb(k, at, Vector3(-0.02, -0.43, 0.015), Vector3(0.0, -0.83, -0.015), 0.052, 0.032)
	k.box(Vector3(0.075, 0.05, 0.21), at + Vector3(0, -0.843, 0.04), SKIN, {"bevel": 0.02, "rough": 0.23})
	# this one only rests on its toes
	limb(k, at, Vector3(0.08, -0.03, 0), Vector3(0.13, -0.41, 0.09), 0.08, 0.052)
	limb(k, at, Vector3(0.13, -0.41, 0.09), Vector3(0.15, -0.79, -0.02), 0.052, 0.032)
	k.box(Vector3(0.072, 0.05, 0.19), at + Vector3(0.155, -0.825, 0.045), SKIN, {"rot": Vector3(14, 12, 0), "bevel": 0.02, "rough": 0.23})
	k.cyl(0.145, 0.024, at + Vector3(0.06, -0.879, 0.02), STEEL, {"metal": 0.7, "rough": 0.3, "sides": 28})
	k.ring(0.15, 0.02, at + Vector3(0.06, -0.879, 0.02), JOINT)

static func limb(k: PropKit, at: Vector3, from: Vector3, to: Vector3, thick: float, thin: float) -> void:
	k.rod(at + from, at + to, thick, SKIN, {"top": thin, "rough": 0.22})
	k.ball(thin * 1.04, at + to, SKIN, GLOSS)

## The shell of the head from the neck as far up as `high` of it (0 to 1), jagged above.
static func _skull(k: PropKit, xf: Transform3D, round: Vector2, high: float) -> void:
	var line: Array = []
	for i in 13:
		var a := (i / 12.0 * high - 0.5) * PI
		line.append(Vector2(cos(a), sin(a)) * 0.092)
	Pot.turned(k, line, round, 0.007, SKIN, {"rough": 0.3, "xf": xf * Transform3D(Basis.from_scale(Vector3(0.92, 1.24, 1.08)), Vector3.ZERO)}, Vector2(0.14, 0.0 if round.y - round.x > 359.0 else 0.12))

static func build_broken(k: PropKit) -> void:
	# the two halves are things of their own. Here are an arm with its hand, half a face, a foot, shells of the hollow body, the pin and the price
	Pot.loose(k, Vector3(-0.2, 0.05, 0.12), Vector3(0, 24, 0), func(p: PropKit) -> void:
		limb(p, Vector3.ZERO, Vector3(-0.2, 0, 0.02), Vector3(0.0, 0, -0.05), 0.045, 0.036)
		p.ball(0.055, Vector3(-0.21, 0, 0.022), JOINT)
		p.ball(0.038, Vector3(0.0, 0, -0.05), JOINT)
		limb(p, Vector3.ZERO, Vector3(0.0, 0, -0.05), Vector3(0.2, 0, 0.03), 0.036, 0.026)
		p.ball(0.045, Vector3(0.245, 0, 0.05), SKIN, {"squash": Vector3(1.3, 0.5, 0.85), "rough": 0.22})
		p.rod(Vector3(0.24, 0, 0.03), Vector3(0.262, 0.004, -0.02), 0.012, SKIN, {"rough": 0.22}))
	Pot.loose(k, Vector3(0.0, 0.05, -0.14), Vector3(-70, 24, 0), func(p: PropKit) -> void: _skull(p, Transform3D(Basis.IDENTITY, Vector3(0, 0, -0.05)), Vector2(-88, 88), 0.93))
	for c: Array in [[Vector3(0.21, 0.05, -0.08), 0.12, 0.1, Vector3(-80, -30, 0)], [Vector3(-0.22, 0.05, -0.12), 0.1, 0.12, Vector3(-74, 50, 0)], [Vector3(0.12, 0.04, 0.09), 0.08, 0.09, Vector3(84, 10, 0)]]:
		Pot.loose(k, c[0], c[3], func(p: PropKit) -> void:
			var xf := {"xf": Transform3D(Basis.IDENTITY, Vector3(0, 0, -float(c[1]) * 0.8))}
			Pot.turned(p, [Vector2(c[1], -float(c[2])), Vector2(float(c[1]) * 1.12, c[2])], Vector2(-62, 62), 0.0, SKIN, {"rough": 0.22, "sub": 4}.merged(xf), Vector2(0.2, 0.16))
			Pot.turned(p, [Vector2(float(c[1]) * 1.12 - 0.007, c[2]), Vector2(float(c[1]) - 0.007, -float(c[2]))], Vector2(-62, 62), 0.0, JOINT, {"rough": 0.9, "sub": 4}.merged(xf), Vector2(0.2, 0.16)))
	Pot.loose(k, Vector3(0.26, 0.04, 0.12), Vector3(0, -40, 0), func(p: PropKit) -> void:
		p.box(Vector3(0.075, 0.05, 0.2), Vector3(0, 0, 0.04), SKIN, {"bevel": 0.02, "rough": 0.23})
		limb(p, Vector3.ZERO, Vector3(0, 0.09, -0.06), Vector3(0, 0.02, -0.02), 0.038, 0.034)
		p.ball(0.032, Vector3(0, 0.1, -0.066), JOINT))
	Pot.loose(k, Vector3(0.02, 0.03, 0.22), Vector3(0, 60, 0), func(p: PropKit) -> void: p.rod(Vector3(0, 0, -0.1), Vector3(0, 0, 0.1), 0.014, STEEL, {"metal": 0.6, "rough": 0.3}))
	Pot.loose(k, Vector3(-0.02, 0.03, 0.0), Vector3(-84, 20, 0), func(p: PropKit) -> void:
		p.box(Vector3(0.1, 0.14, 0.012), Vector3.ZERO, TAG)
		p.box(Vector3(0.06, 0.025, 0.004), Vector3(0, 0, 0.009), Color.WHITE)
		p.rod(Vector3(0, 0.07, 0), Vector3(0.05, 0.13, 0), 0.007, TAG)
		p.rod(Vector3(0, 0.07, 0), Vector3(-0.03, 0.14, 0), 0.007, TAG))
