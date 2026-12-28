extends RefCounted
const BITE := 1.5
const Torn := preload("res://props/desk_phone/build.gd")
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"baseball_bat_handle"]
const WOOD := Color(0.84, 0.58, 0.3)
const RAW := Color(0.96, 0.86, 0.66)
const TAPE := Color(0.1, 0.1, 0.12)
const RED := Color(0.82, 0.1, 0.08)
const SPLIT := Color(0.2, 0.1, 0.04)
const MARK := -0.65
const WALL := -0.07                              ## the face of the wall it hangs on

## The knob down, as it hangs. A thin taped handle that swells into a barrel twice and a half as thick.
static func build(k: PropKit) -> void:
	handle(k, 0.0)
	k.cyl(0.0185, 0.16, Vector3(0, -0.02, 0), WOOD, {"top": 0.026, "rough": 0.45})
	k.cyl(0.026, 0.14, Vector3(0, 0.13, 0), WOOD, {"top": 0.039, "rough": 0.45})
	barrel(k)
	k.wear()
	# split along the grain: dark and crooked, raw wood along its lip, and splinters that stand out from it
	for c: Array in [[MARK, 0.0, 1.0], [MARK + 1.3, 0.05, 0.8], [MARK - 1.6, 0.03, 0.9]]:
		var long: float = c[2]
		var on := func(p: Vector2) -> Vector3: return skin(p.x, p.y * long + float(c[1]), c[0])
		Torn.crack(k, on, [Vector2(0.006, -0.08), Vector2(0.0, -0.03), Vector2(0.008, 0.0), Vector2(0.002, 0.05), Vector2(0.012, 0.09), Vector2(0.004, 0.14), Vector2(0.01, 0.19)], 0.026, RAW, true)
		Torn.crack(k, func(p: Vector2) -> Vector3: return (on.call(p) as Vector3) * Vector3(1.03, 1, 1.03), [Vector2(0.004, -0.075), Vector2(-0.002, -0.03), Vector2(0.006, 0.0), Vector2(-0.001, 0.05), Vector2(0.009, 0.09), Vector2(0.001, 0.14), Vector2(0.008, 0.18)], 0.014, SPLIT, true)
		for y: float in [-0.02, 0.07]:
			k.rod(on.call(Vector2(0.006, y)), (on.call(Vector2(0.012, y + 0.07)) as Vector3) * Vector3(1.75, 1, 1.75), 0.007, RAW, {"top": 0.001})
	for c: Array in [[MARK + 0.9, 0.38], [MARK - 0.7, 0.29], [MARK + 2.2, 0.33]]:      # and dents in the barrel
		Torn.crack(k, func(p: Vector2) -> Vector3: return skin(p.x, p.y + float(c[1]), c[0]), [Vector2(-0.024, 0.01), Vector2(-0.01, 0.0), Vector2(0.01, 0.0), Vector2(0.024, 0.008)], 0.04, WOOD.darkened(0.4), true)
	k.mount()
	k.box(Vector3(0.15, 0.62, 0.02), Vector3(0, 0, WALL + 0.01), RED.darkened(0.35), {"bevel": 0.008})
	for y: float in [0.1, -0.22]:
		k.box(Vector3(0.11, 0.03, 0.03), Vector3(0, y, WALL + 0.025), TAPE, {"rough": 0.7})
		for s: float in [1.0, -1.0]:
			k.rod(Vector3(0.045 * s, y, WALL + 0.04), Vector3(0.045 * s, y, 0.03), 0.011, TAPE)
			k.ball(0.014, Vector3(0.045 * s, y, 0.03), Color(0.75, 0.76, 0.78))
	k.torn()
	k.hole(0.1, Vector3(0.02, 0.22, WALL + 0.002), 5)
	k.hole(0.12, Vector3(-0.01, -0.2, WALL + 0.002), 9)
	k.box(Vector3(0.15, 0.62, 0.02), Vector3(-0.07, 0.0, WALL + 0.02), RED.darkened(0.35), {"rot": Vector3(0, 0, 24), "bevel": 0.008})
	k.box(Vector3(0.11, 0.03, 0.03), Vector3(-0.11, 0.1, WALL + 0.045), TAPE, {"rot": Vector3(0, 0, 24)})
	k.solid_cyl(0.044, 0.32, Vector3(0, 0.29, 0))
	k.solid_cyl(0.024, 0.58, Vector3(0, -0.16, 0))
	k.center_of_mass(Vector3(0, 0.12, 0))
	k.grip_a(Vector3(0, -0.13, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.38, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, -0.25, 0))

## Knob, tape and the thin end, `up` higher.
static func handle(k: PropKit, up: float) -> void:
	k.ball(0.034, Vector3(0, -0.438 + up, 0), WOOD, {"squash": Vector3(1, 0.5, 1), "rough": 0.45})
	k.cyl(0.027, 0.025, Vector3(0, -0.42 + up, 0), WOOD, {"top": 0.018})
	k.cyl(0.019, 0.32, Vector3(0, -0.25 + up, 0), TAPE, {"rough": 0.95})
	for i in 4:
		k.cyl(0.0215, 0.022, Vector3(0, -0.37 + 0.075 * i + up, 0), TAPE.lightened(0.18), {"rot": Vector3(0, 0, 14), "rough": 0.95})
	k.cyl(0.021, 0.022, Vector3(0, -0.095 + up, 0), RED)

static func barrel(k: PropKit) -> void:
	k.cyl(0.039, 0.22, Vector3(0, 0.31, 0), WOOD, {"top": 0.044, "rough": 0.45})
	k.ball(0.044, Vector3(0, 0.42, 0), WOOD, {"squash": Vector3(1, 0.75, 1), "rough": 0.45})
	k.cyl(0.0415, 0.03, Vector3(0, 0.22, 0), RED)
	k.cyl(0.0425, 0.012, Vector3(0, 0.255, 0), RED)
	# the maker's mark, turned so it is seen both as it hangs and as it lies
	k.ball(0.032, Vector3(0, 0.33, 0.026).rotated(Vector3.UP, MARK), TAPE, {"squash": Vector3(0.8, 1.8, 0.62), "rot": Vector3(0, rad_to_deg(MARK), 0)})
	k.box(Vector3(0.022, 0.06, 0.012), Vector3(0, 0.33, 0.045).rotated(Vector3.UP, MARK), RED, {"rough": 0.6, "rot": Vector3(0, rad_to_deg(MARK), 0), "bevel": 0.003})

## A place on the wood above the tape: `x` round it from the angle `a`, `y` up.
static func skin(x: float, y: float, a: float) -> Vector3:
	var r := 0.0015
	if y < 0.06:
		r += lerpf(0.0185, 0.026, (y + 0.1) / 0.16)
	elif y < 0.2:
		r += lerpf(0.026, 0.039, (y - 0.06) / 0.14)
	else:
		r += lerpf(0.039, 0.044, (y - 0.2) / 0.22)
	return Vector3(sin(a + x / r) * r, y, cos(a + x / r) * r)

## Off at the thin end. The taped half stays in his hand.
static func build_broken(k: PropKit) -> void:
	Torn.lump(k, Vector3(0.088, 0.28, 0.088), Vector3(0, 0.31, 0), Vector3(0.03, 0.0, -0.05), Vector3(0, 12, -86), func(o: PropKit) -> void:
		barrel(o)
		o.cyl(0.034, 0.05, Vector3(0, 0.177, 0), WOOD, {"top": 0.039, "rough": 0.45})
		for e: Array in [[0.016, 0.01, 0.11, 0.02], [-0.018, 0.008, 0.07, 0.018], [0.0, -0.018, 0.09, 0.019], [0.004, 0.022, 0.05, 0.014]]:
			o.rod(Vector3(e[0], 0.165, e[1]), Vector3(float(e[0]) * 1.3, 0.155 - float(e[2]), float(e[1]) * 1.3), e[3], RAW, {"top": 0.001}))
	Torn.lump(k, Vector3(0.05, 0.16, 0.05), Vector3.ZERO, Vector3(-0.07, -0.02, 0.07), Vector3(0, -28, 88), func(o: PropKit) -> void:
		o.cyl(0.024, 0.07, Vector3.ZERO, WOOD, {"top": 0.029, "rough": 0.45})
		for s: float in [1.0, -1.0]:
			for e: Array in [[0.011, 0.006, 0.07], [-0.011, 0.008, 0.045], [0.0, -0.013, 0.055]]:
				o.rod(Vector3(e[0], 0.03 * s, e[1]), Vector3(float(e[0]) * 1.5, (0.035 + float(e[2])) * s, float(e[1]) * 1.4), 0.014, RAW, {"top": 0.001}))
	for i in 5:
		Torn.lump(k, Vector3(0.022, 0.12, 0.022), Vector3.ZERO, [Vector3(0.06, -0.03, 0.07), Vector3(-0.1, -0.03, -0.03), Vector3(0.13, -0.03, 0.04), Vector3(0.02, -0.03, 0.13), Vector3(-0.15, -0.03, 0.05)][i], Vector3(0, 47 * i, 90), func(o: PropKit) -> void:
			o.rod(Vector3(0, -0.02, 0), Vector3(0.004, 0.07 + 0.012 * (i % 3), 0), 0.012, WOOD if i % 2 else RAW, {"top": 0.001})
			o.rod(Vector3(0, -0.02, 0), Vector3(-0.004, -0.07, 0), 0.012, WOOD if i % 2 else RAW, {"top": 0.001}))
