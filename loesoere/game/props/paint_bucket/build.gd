extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const ATTACKS := ["pot_light", "pot_heavy"]
const SHELL := Color(0.95, 0.95, 0.94)
const PAINT := Color(0.86, 0.08, 0.5)
const DARK := Color(0.2, 0.21, 0.23)
const WOOD := Color(0.8, 0.5, 0.22)
const WET := {"rough": 0.15}
const WET_B := {"rough": 0.16}   ## boxes: a surface of their own, for in one with rods they are lost (PropKit)

## Five litres, open and full to the brim, run down the side, the brush across the top.
static func build(k: PropKit) -> void:
	k.cyl(0.1, 0.17, Vector3(0, -0.03, 0), SHELL, {"top": 0.111, "rough": 0.4})
	k.cyl(0.104, 0.014, Vector3(0, -0.11, 0), SHELL.darkened(0.25))
	for y: float in [0.055, 0.07, 0.085]:
		k.ring(0.119, 0.016, Vector3(0, y, 0), SHELL, {"rough": 0.4})
	k.ring(0.124, 0.018, Vector3(0, 0.094, 0), SHELL, {"rough": 0.4})
	k.cyl(0.107, 0.02, Vector3(0, 0.066, 0), PAINT, WET)
	k.ring(0.07, 0.022, Vector3(-0.012, 0.07, 0.012), PAINT.lightened(0.3), WET)
	for d: Array in [[-68.0, 0.05], [-52.0, 0.13], [-10.0, 0.075], [8.0, 0.155], [24.0, 0.06], [128.0, 0.1], [160.0, 0.05], [-120.0, 0.08]]:
		drip(k, deg_to_rad(d[0]), d[1])
	k.cyl(0.111, 0.055, Vector3(0, -0.055, 0), DARK, {"top": 0.1125})
	handle(k)
	brush(k, Vector3(-0.035, 0.112, 0.035), Vector3(0.15, 0.125, -0.075))
	k.wear()             # split down the front, and it runs out
	for c: Array in [[-34.0, 0.055, 22.0], [-28.0, 0.01, -26.0], [-35.0, -0.035, 24.0], [-29.0, -0.075, -22.0]]:
		var a := deg_to_rad(c[0])
		k.box(Vector3(0.026, 0.06, 0.016), Vector3(sin(a), 0, cos(a)) * (0.112 + float(c[1]) * 0.06) + Vector3(0, c[1], 0), DARK.darkened(0.4), {"rot": Vector3(-4, c[0], c[2])})
	k.box(Vector3(0.06, 0.05, 0.016), Vector3(-0.056, -0.085, 0.093), PAINT.darkened(0.25), {"rot": Vector3(-4, -31, 0), "bevel": 0.007}.merged(WET))
	k.box(Vector3(0.05, 0.03, 0.036), Vector3(-0.066, 0.092, 0.096), DARK.darkened(0.4), {"rot": Vector3(0, -34, 10)})
	k.solid_cyl(0.118, 0.21, Vector3(0, -0.01, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(-0.108, -0.04, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func drip(k: PropKit, a: float, long: float) -> void:
	var out := Vector3(sin(a), 0, cos(a))
	k.box(Vector3(0.032, 0.022, 0.034), out * 0.116 + Vector3(0, 0.096, 0), PAINT, {"rot": Vector3(0, rad_to_deg(a), 0), "bevel": 0.008}.merged(WET_B))
	k.rod(out * 0.124 + Vector3(0, 0.095, 0), out * (0.121 - long * 0.06) + Vector3(0, 0.095 - long, 0), 0.013, PAINT, {"top": 0.011}.merged(WET))
	k.ball(0.015, out * (0.12 - long * 0.06) + Vector3(0, 0.095 - long, 0), PAINT, {"squash": Vector3(1, 1.3, 1)}.merged(WET))

## The wire leans back, a dark roll in the middle of it.
static func handle(k: PropKit) -> void:
	var last := Vector3(0.125, 0.06, 0)
	for i in 9:
		var t := PI * (i + 1) / 9.0
		var next := Vector3(cos(t) * 0.125, 0.06 + sin(t) * 0.095, -sin(t) * 0.125)
		k.rod(last, next, 0.013 if i == 4 else 0.007, DARK)
		last = next
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(0.108 * s, 0.06, 0), Vector3(0.132 * s, 0.06, 0), 0.016, DARK)

## `from` the bristles to the end of the handle.
static func brush(k: PropKit, from: Vector3, to: Vector3) -> void:
	var turn := Vector3(0, rad_to_deg(atan2(-(to - from).z, (to - from).x)), 4)
	var at := func(f: float) -> Vector3: return from.lerp(to, f)
	k.box(Vector3(0.05, 0.022, 0.062), at.call(0.0), PAINT, {"rot": turn}.merged(WET_B))
	k.box(Vector3(0.032, 0.026, 0.064), at.call(0.19), Color(0.85, 0.86, 0.88), {"rot": turn, "metal": 0.2, "rough": 0.3})
	k.box(Vector3(0.03, 0.022, 0.044), at.call(0.33), WOOD, {"rot": turn, "bevel": 0.008, "rough": 0.76})
	k.rod(at.call(0.36), at.call(0.95), 0.011, WOOD, {"top": 0.015})
	k.ball(0.016, at.call(0.96), WOOD)

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0 + 0.3
		k.piece(Vector3(0.11, 0.12 + 0.03 * (i % 3), 0.012), Vector3(sin(a) * 0.12, -0.03 + 0.02 * (i % 3), cos(a) * 0.12), SHELL if i != 2 else DARK, {"rot": Vector3(-14, rad_to_deg(a), 10 * (i % 3 - 1)), "rough": 0.4})
	k.piece(Vector3(0.12, 0.03, 0.1), Vector3(0.01, -0.08, 0.01), PAINT, WET)
	k.piece(Vector3(0.08, 0.03, 0.06), Vector3(-0.05, 0.0, 0.03), PAINT, WET)
	k.piece(Vector3(0.05, 0.025, 0.05), Vector3(0.06, 0.03, -0.02), PAINT, WET)
	k.piece(Vector3(0.17, 0.024, 0.026), Vector3(0.04, 0.09, 0.0), WOOD, {"rot": Vector3(0, 28, 0)})
