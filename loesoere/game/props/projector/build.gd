extends RefCounted
const BITE := 1.0
const SHOVE := 1.1
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"plastic_shell"]
const SHELL := Color(0.76, 0.76, 0.74)
const DARK := Color(0.07, 0.07, 0.08)
const GREY := Color(0.4, 0.42, 0.45)
const LIGHT := Color(0.75, 0.92, 1.0)
const WALL := -0.2                     ## the face of the wall it is screwed to
const EYE := Vector3(0.085, 0.0, 0.0)  ## the lens sits to one side, as they do
const HOLD := Vector3(-0.25, 0.0, 0.02)

## The lens to +Z. It shines in the room only while it hangs there and has power.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.4, 0.12, 0.28), Vector3(0, 0, -0.02), SHELL, {"bevel": 0.026, "rough": 0.35})
	k.box(Vector3(0.38, 0.02, 0.26), Vector3(0, -0.062, -0.02), DARK, {"bevel": 0.006})
	k.box(Vector3(0.16, 0.11, 0.03), EYE + Vector3(0, 0.0, 0.118), DARK, {"bevel": 0.012})
	lens(k)
	k.ball(0.044, EYE + Vector3(0, 0, 0.16), LIGHT, {"squash": Vector3(1, 1, 0.5), "rough": 0.05, "glow": 0.7})
	for i in 4:
		k.box(Vector3(0.14, 0.012, 0.012), Vector3(-0.105, 0.028 - 0.022 * i, 0.119), DARK, {"bevel": 0.002})
	# on top: the wheels that make it sharp, a cross of keys, the slots the heat goes out of
	wheels(k)
	keys(k)
	for i in 8:
		k.box(Vector3(0.016, 0.006, 0.1), Vector3(-0.105 + 0.03 * i, 0.06, -0.085), DARK, {"bevel": 0.002})
	handle(k)
	k.wear()
	k.box(Vector3(0.16, 0.012, 0.018), Vector3(-0.02, 0.063, 0.02), DARK, {"rot": Vector3(0, 40, 0)})
	k.box(Vector3(0.11, 0.012, 0.016), Vector3(0.0, 0.063, 0.04), DARK, {"rot": Vector3(0, -25, 0)})
	k.box(Vector3(0.09, 0.05, 0.08), Vector3(-0.16, 0.045, -0.13), DARK, {"rot": Vector3(10, 32, 12)})
	k.box(Vector3(0.085, 0.01, 0.008), EYE + Vector3(0, 0.0, 0.186), DARK, {"rot": Vector3(0, 0, 40)})
	k.mount()
	bracket(k)
	for i in 12:
		beam(k, 0.09 * (i + 1), 0.035)
	k.torn()
	bracket(k)
	k.solid_box(Vector3(0.4, 0.13, 0.28), Vector3(0, 0, -0.02))
	k.solid_cyl(0.058, 0.08, EYE + Vector3(0, 0, 0.14), Vector3(90, 0, 0))
	k.solid_box(Vector3(0.05, 0.17, 0.05), Vector3(-0.235, 0, 0.02))
	# the lens to whoever is in front of him, a little down
	k.grip_a(HOLD, Vector3(0, 1, 0.12), Vector3(1, 0, 0))

static func wheels(k: PropKit) -> void:
	k.box(Vector3(0.1, 0.012, 0.075), Vector3(0.085, 0.058, 0.07), DARK, {"bevel": 0.004})
	for x: float in [0.06, 0.11]:
		k.cyl(0.024, 0.03, Vector3(x, 0.06, 0.07), GREY, {"rot": Vector3(0, 0, 90), "rough": 0.5})

static func keys(k: PropKit) -> void:
	for d: Vector3 in [Vector3.LEFT, Vector3.RIGHT, Vector3.FORWARD, Vector3.BACK]:
		k.box(Vector3(0.022, 0.012, 0.022), Vector3(-0.11, 0.061, 0.05) + d * 0.028, GREY, {"bevel": 0.003})
	k.box(Vector3(0.022, 0.012, 0.022), Vector3(-0.11, 0.061, 0.05), Color(0.9, 0.12, 0.08), {"bevel": 0.003, "glow": 0.5})

## Upright on the side of it, as on a big camera: held there, the lens looks ahead.
static func handle(k: PropKit) -> void:
	k.rod(HOLD - Vector3(0, 0.075, 0), HOLD + Vector3(0, 0.075, 0), 0.017, GREY, {"rough": 0.6})
	for y: float in [-0.07, 0.07]:
		k.ball(0.017, HOLD + Vector3(0, y * 1.07, 0), GREY, {"rough": 0.6})
		k.rod(Vector3(-0.17, y * 0.6, HOLD.z), HOLD + Vector3(0, y, 0), 0.016, GREY, {"rough": 0.6})

static func lens(k: PropKit) -> void:
	var ahead := {"rot": Vector3(90, 0, 0), "rough": 0.6}
	k.cyl(0.05, 0.05, EYE + Vector3(0, 0, 0.145), DARK, ahead.merged({"top": 0.056}))
	k.ring(0.06, 0.016, EYE + Vector3(0, 0, 0.17), GREY, ahead.merged({"metal": 0.5}))

## What it hangs in, screwed to the wall.
static func bracket(k: PropKit) -> void:
	k.box(Vector3(0.2, 0.2, 0.02), Vector3(0, 0.1, WALL + 0.01), GREY, {"bevel": 0.006, "metal": 0.4})
	for s: float in [1.0, -1.0]:
		for y: float in [0.03, 0.17]:
			k.cyl(0.012, 0.012, Vector3(0.075 * s, y, WALL + 0.022), DARK, {"rot": Vector3(90, 0, 0), "rough": 0.6})
	k.rod(Vector3(0, 0.14, WALL + 0.01), Vector3(0, 0.14, -0.02), 0.022, GREY, {"metal": 0.4, "rough": 0.5})
	k.rod(Vector3(0, 0.15, -0.02), Vector3(0, 0.075, -0.02), 0.022, GREY, {"metal": 0.4, "rough": 0.5})
	k.box(Vector3(0.16, 0.016, 0.1), Vector3(0, 0.074, -0.02), GREY, {"bevel": 0.004, "metal": 0.4})

## Open at both ends, so it has no lid of light: many in each other, so it thins out ahead without a step.
static func beam(k: PropKit, long: float, alpha: float) -> void:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 20:
		var a := Vector3.UP.rotated(Vector3.BACK, TAU * i / 20.0)
		var b := Vector3.UP.rotated(Vector3.BACK, TAU * (i + 1) / 20.0)
		var far := 0.036 + long * 0.22
		PropKit._quad(st, [a * 0.036, b * 0.036, b * far + Vector3.BACK * long, a * far + Vector3.BACK * long], (a + b).normalized())
	k._put(st.commit(), Transform3D(Basis.IDENTITY, EYE + Vector3(0, 0, 0.175)), LIGHT, {"alpha": alpha, "glow": 0.6})

static func build_broken(k: PropKit) -> void:
	var tear: Array[Vector2] = [Vector2(0.0, -0.13), Vector2(0.03, -0.06), Vector2(-0.02, -0.02), Vector2(0.025, 0.05), Vector2(-0.01, 0.13)]
	for s: float in [-1.0, 1.0]:
		var lid: Array[Vector2] = [Vector2(0.18 * s, 0.13), Vector2(0.195 * s, 0.1), Vector2(0.195 * s, -0.1), Vector2(0.18 * s, -0.13)]
		for p in tear:
			lid.append(p + Vector2(0.01 * s, 0))
		Torn.lump(k, Vector3(0.2, 0.03, 0.26), Vector3(0.1 * s, 0.048, 0), Vector3(0.11 * s, 0.0 + 0.012 * s, -0.09 - 0.02 * s), Vector3(4, -14 * s, 9 * s), func(o: PropKit) -> void:
			Torn.slab(o, Transform3D(Torn.UPWARD, Vector3(0, 0.046, 0)), lid, 0.026, SHELL, {"rough": 0.35})
			if s < 0.0:
				keys(o)
				handle(o)
			else:
				wheels(o)
			for i in 4:
				o.box(Vector3(0.016, 0.006, 0.09), Vector3((0.045 + 0.03 * i) * s, 0.061, -0.07), DARK, {"bevel": 0.002}))
	Torn.lump(k, Vector3(0.12, 0.12, 0.09), EYE + Vector3(0, 0, 0.14), Vector3(0.13, 0.0, 0.17), Vector3(-34, 24, 0), func(o: PropKit) -> void:
		lens(o)
		o.cyl(0.044, 0.05, EYE + Vector3(0, 0, 0.11), GREY, {"rot": Vector3(90, 0, 0), "metal": 0.4})
		o.ball(0.044, EYE + Vector3(0, 0, 0.16), LIGHT.darkened(0.25), {"squash": Vector3(1, 1, 0.5), "rough": 0.05})
		Torn.crack(o, Torn.flat(Transform3D(Basis.IDENTITY, EYE + Vector3(0, 0, 0.184))), [Vector2(0.035, 0.03), Vector2(0.01, 0.012), Vector2(0.0, -0.01), Vector2(-0.03, -0.025)], 0.014, DARK))
	Torn.lump(k, Vector3(0.24, 0.03, 0.17), Vector3.ZERO, Vector3(-0.07, -0.045, 0.1), Vector3(0, 9, 0), func(o: PropKit) -> void:
		o.box(Vector3(0.24, 0.012, 0.17), Vector3.ZERO, Color(0.08, 0.35, 0.16), {"bevel": 0.002})
		o.box(Vector3(0.05, 0.02, 0.05), Vector3(-0.05, 0.01, 0.03), DARK, {"bevel": 0.003})
		o.box(Vector3(0.03, 0.02, 0.06), Vector3(0.02, 0.01, 0.04), GREY, {"metal": 0.4, "bevel": 0.003})
		for i in 3:
			o.cyl(0.012, 0.035, Vector3(0.06 + 0.026 * i, 0.018, 0.05), Color(0.85, 0.55, 0.15)))
	Torn.lump(k, Vector3(0.18, 0.1, 0.02), Vector3.ZERO, Vector3(-0.12, -0.03, 0.21), Vector3(-62, -12, 3), func(o: PropKit) -> void:
		Torn.slab(o, Transform3D.IDENTITY, [Vector2(-0.09, -0.05), Vector2(0.06, -0.05), Vector2(0.09, -0.01), Vector2(0.07, 0.05), Vector2(-0.09, 0.05)], 0.02, SHELL, {"rough": 0.35})
		for i in 4:
			o.box(Vector3(0.13, 0.012, 0.012), Vector3(-0.012, 0.033 - 0.022 * i, 0.008), DARK, {"bevel": 0.002}))
	for i in 3:
		k.piece(Vector3(0.04, 0.012, 0.03), [Vector3(0.03, -0.04, 0.22), Vector3(0.21, -0.05, 0.08), Vector3(0.05, 0.02, 0.06)][i], [SHELL, SHELL, DARK][i], {"rot": Vector3(0, 50 * i, 0)})
