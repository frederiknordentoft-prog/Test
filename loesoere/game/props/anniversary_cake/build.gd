extends RefCounted
const BITE := 0.06
const SHOVE := 0.6
const MAT := Defs.Mat.PAPER            ## white in his face, like cream
const ROUND := true
const BREAKS: Array[StringName] = [&"anniversary_cake_slice"]
const Bits := preload("res://props/paint_bucket/build.gd")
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
		digit(k, n)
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

## A 2, and the same the other way about: a 5.
static func digit(k: PropKit, n: int) -> void:
	var x := -0.046 + 0.092 * n
	for i in 3:
		k.box(Vector3(0.074, 0.022, 0.024), Vector3(x, 0.04 + 0.046 * i, 0.025), NUMBER, {"bevel": 0.004})
	for up: float in [1.0, -1.0]:
		k.box(Vector3(0.022, 0.06, 0.024), Vector3(x + 0.026 * up * (1 - 2 * n), 0.086 + 0.023 * up, 0.025), NUMBER, {"bevel": 0.004})

## Cut out of a tier: sponge and cream in layers, cream outside, icing on the top.
static func slice(k: PropKit, r: float, h: float, from: float, to: float) -> void:
	for i in 5:
		Bits.swept(k, [Vector2(0.0, h * 0.18 * i), Vector2(r - 0.012, h * 0.18 * i), Vector2(r - 0.012, h * 0.18 * (i + 1)), Vector2(0.0, h * 0.18 * (i + 1))], from, to, SPONGE if i % 2 == 0 else CREAM, {"rough": 1.0}, 0.05)
	Bits.swept(k, [Vector2(r - 0.012, 0.0), Vector2(r, 0.0), Vector2(r, h * 0.92), Vector2(r - 0.012, h * 0.92)], from, to, CREAM, {}, 0.05)
	Bits.swept(k, [Vector2(0.0, h * 0.9), Vector2(r + 0.004, h * 0.86), Vector2(r + 0.004, h), Vector2(0.0, h)], from, to, PINK, {"rough": 0.4}, 0.05)
	for i in 3:
		var a := lerpf(from, to, 0.2 + 0.3 * i)
		k.ball(0.012, Vector3(sin(a) * r, h * 0.75, cos(a) * r), PINK, {"squash": Vector3(1, 2.2, 0.8), "rough": 0.4})

static func berry(k: PropKit, at: Vector3) -> void:
	k.cyl(0.022, 0.035, at, BERRY, {"top": 0.006, "rough": 0.4})

static func smear(k: PropKit) -> void:
	Bits.splash(k, 0.05, CREAM, {"rough": 0.9})
	for i in 3:
		k.ball(0.03 - 0.004 * i, Vector3(0.035 + 0.035 * i, 0.002, 0.01 * i), [CREAM, PINK, CREAM][i], {"squash": Vector3(1.5, 0.3, 0.9), "rough": 0.6})

static func build_broken(k: PropKit) -> void:
	for s in 2:
		Bits.loose(k, Vector3(-0.05 if s else 0.05, 0, 0), Vector3(0, 12, 8 if s else -5), func(o: PropKit) -> void:       # the board
			Bits.swept(o, [Vector2(0, -0.15), Vector2(0.165, -0.15), Vector2(0.165, -0.136), Vector2(0, -0.136)], PI * s, PI * (s + 1), Color(0.3, 0.12, 0.2))
			Bits.swept(o, [Vector2(0.16, -0.15), Vector2(0.18, -0.148), Vector2(0.18, -0.128), Vector2(0.16, -0.128)], PI * s, PI * (s + 1), GOLD, {"rough": 0.4}))
	for d: Array in [[0.0, Vector3(-0.1, -0.13, 0.05), Vector3(0, -40, 0)], [0.1, Vector3(0.06, -0.13, 0.07), Vector3(0, 35, 0)], [0.2, Vector3(-0.04, -0.12, -0.12), Vector3(75, 170, 0)], [0.1, Vector3(0.12, -0.13, -0.08), Vector3(0, 130, 10)]]:
		Bits.loose(k, d[1], d[2], func(o: PropKit) -> void:
			slice(o, 0.15, 0.085, -0.45, 0.45)
			berry(o, Vector3(float(d[0]) * 0.1, 0.1, 0.11))
			o.ball(0.017, Vector3(-0.04, 0.092, 0.1), CREAM))
	Bits.loose(k, Vector3(-0.02, -0.05, -0.02), Vector3(18, -30, 14), func(o: PropKit) -> void:       # half the upper one, two candles still in it
		slice(o, 0.09, 0.075, -1.4, 1.5)
		for x: float in [-0.035, 0.03]:
			o.cyl(0.009, 0.1, Vector3(x, 0.11, 0.04), Color(0.25, 0.65, 0.6)))
	Bits.loose(k, Vector3(-0.045, -0.2, 0.29), Vector3(-75, 12, 0), func(o: PropKit) -> void: digit(o, 0))
	Bits.loose(k, Vector3(0.05, -0.2, 0.29), Vector3(-75, -14, 0), func(o: PropKit) -> void: digit(o, 1))
	Bits.loose(k, Vector3(0.2, -0.13, 0.12), Vector3(0, 60, 0), smear)
	Bits.loose(k, Vector3(-0.18, -0.13, -0.06), Vector3(0, 110, 0), smear)
	for i in 3:
		Bits.loose(k, [Vector3(0.12, -0.12, 0.17), Vector3(-0.2, -0.12, 0.08), Vector3(0.02, -0.12, -0.2)][i], Vector3(50, 80 * i, 30), func(o: PropKit) -> void: berry(o, Vector3.ZERO))
