extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.PAPER            ## white in his face, like cream
const ROUND := true
const BREAKS: Array[StringName] = [&"anniversary_cake_slice"]
const CREAM := Color(0.97, 0.93, 0.84)
const PINK := Color(0.9, 0.3, 0.45)
const BERRY := Color(0.75, 0.02, 0.04)
const SPONGE := Color(0.72, 0.45, 0.2)
const NUMBER := Color(0.2, 0.06, 0.03)
const GOLD := Color(0.85, 0.55, 0.08)
const FLAME := Color(1.0, 0.6, 0.1)

## Two tiers, strawberries round the lower one, and on the top a 25 with a candle on each side.
static func build(k: PropKit) -> void:
	k.cyl(0.175, 0.014, Vector3(0, -0.143, 0), Color(0.3, 0.12, 0.2))
	k.ring(0.18, 0.02, Vector3(0, -0.138, 0), GOLD, {"rough": 0.4})
	tier(k, 0.15, 0.085, -0.136)
	tier(k, 0.09, 0.075, -0.051)
	for i in 10:
		var a := TAU * i / 10.0
		var at := Vector3(sin(a) * 0.12, -0.036, cos(a) * 0.12)
		k.cyl(0.022, 0.035, at, BERRY, {"top": 0.006, "rough": 0.4})
		k.ball(0.017, Vector3(sin(a + 0.31) * 0.122, -0.047, cos(a + 0.31) * 0.122), CREAM)
	for n in 2:
		var x := -0.046 + 0.092 * n
		for i in 3:
			k.box(Vector3(0.074, 0.022, 0.024), Vector3(x, 0.04 + 0.046 * i, 0.025), NUMBER, {"bevel": 0.004})
		for up: float in [1.0, -1.0]:       # a 2, and the same the other way about: a 5
			k.box(Vector3(0.022, 0.06, 0.024), Vector3(x + 0.026 * up * (1 - 2 * n), 0.086 + 0.023 * up, 0.025), NUMBER, {"bevel": 0.004})
	for p: Vector3 in [Vector3(-0.055, 0.03, -0.04), Vector3(0.0, 0.03, -0.06), Vector3(0.055, 0.03, -0.04)]:
		k.cyl(0.009, 0.1, p + Vector3(0, 0.045, 0), CREAM if p.x == 0.0 else Color(0.25, 0.65, 0.6))
		k.ball(0.013, p + Vector3(0, 0.114, 0), FLAME, {"squash": Vector3(0.8, 1.7, 0.8), "glow": 1.5})
	k.solid_cyl(0.165, 0.1, Vector3(0, -0.1, 0))
	k.solid_cyl(0.09, 0.17, Vector3(0, 0.03, 0))
	k.center_of_mass(Vector3(0, -0.07, 0))
	k.grip_a(Vector3(-0.155, -0.12, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.part(1, Vector3(0, -0.06, 0))

## Cream with pink icing that has run down over the edge.
static func tier(k: PropKit, r: float, h: float, y: float) -> void:
	k.cyl(r, h, Vector3(0, y + h * 0.5, 0), CREAM, {"sides": 32})
	k.cyl(r + 0.004, 0.02, Vector3(0, y + h - 0.006, 0), PINK, {"sides": 32, "rough": 0.4})
	var n := roundi(r * 90)
	for i in n:
		var a := TAU * i / n
		var drop := 0.024 + 0.014 * ((i * 3) % 4) * 0.5
		k.ball(0.012, Vector3(sin(a) * r, y + h - drop * 0.6, cos(a) * r), PINK, {"squash": Vector3(1, drop / 0.012, 0.8), "rough": 0.4})

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.08, 0.05 + 0.01 * (i % 3), 0.07), Vector3(sin(a) * 0.1, -0.1 + 0.04 * (i % 3), cos(a) * 0.1), [CREAM, SPONGE, PINK, SPONGE][i % 4], {"rot": Vector3(12 * i, rad_to_deg(a), 0), "rough": 1.0})
	for i in 4:
		k.piece(Vector3(0.032, 0.03, 0.032), Vector3(0.07 * (i - 1.5), 0.02, 0.05), BERRY, {"rot": Vector3(30, 40 * i, 20)})
	k.piece(Vector3(0.02, 0.1, 0.02), Vector3(0.02, 0.08, 0), GOLD, {"rot": Vector3(0, 0, 40)})
