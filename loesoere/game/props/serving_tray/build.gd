extends RefCounted
const BITE := 0.5
const SHOVE := 0.9
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
const Bits := preload("res://props/stand_mixer/build.gd")
const SILVER := Color(0.86, 0.87, 0.9)
const LACQUER := Color(0.075, 0.07, 0.085)
const GOLD := Color(0.85, 0.56, 0.13)
const CLOTH := Color(0.95, 0.93, 0.88)
const HEM := Color(0.6, 0.04, 0.1)
const TOAST := Color(0.8, 0.5, 0.2)
const TOPS := [Color(0.88, 0.1, 0.06), Color(0.3, 0.58, 0.12), Color(1.0, 0.5, 0.3)]
const L := 0.095                       ## from the middle to where its ends begin to turn
const R := 0.17

## The waiter's long tray, black lacquer in a broad silver edge, lying as it is carried: a bow of a handle at each end and the
## last six canapes on a napkin.
## (Boxes are a hair rougher than the rest: PropKit loses a box that shares its surface with something round.)
static func build(k: PropKit) -> void:
	plate(k, R, -0.006, 0.016, SILVER, 0.3)
	plate(k, R - 0.034, -0.004, 0.018, LACQUER, 0.35, 0.0)
	for t: float in [1.0, -1.0]:
		rim(k, t, t, R, 0.01, 0.013, GOLD)
		rim(k, t, -t, R, 0.01, 0.013, GOLD)
	# the napkin on it
	k.box(Vector3(0.31, 0.014, 0.18), Vector3(0, 0.002, 0), HEM, {"rough": 0.95, "bevel": 0.003})
	k.box(Vector3(0.28, 0.016, 0.15), Vector3(0, 0.002, 0), CLOTH, {"rough": 0.95, "bevel": 0.003})
	k.stack(1)
	for i: int in [0, 2, 4]:
		canape(k, spot(i), TOPS[(i + i / 3) % 3])
	# there until the last blow
	k.stack(2)
	for i: int in [1, 3, 5]:
		canape(k, spot(i), TOPS[(i + i / 3) % 3])
	k.main()
	for s: float in [1.0, -1.0]:
		handle(k, s)
	k.wear()
	# scratched to the metal, cracked right across, one canape trodden flat and two gone
	var on := Bits.lathe(Transform3D(Basis.IDENTITY, Vector3(0, 0.0055, 0)), [])
	Bits.crack(k, on, [Vector2(-0.12, -0.136), Vector2(-0.175, -0.05), Vector2(-0.165, 0.04), Vector2(-0.21, 0.1)], 0.005, SILVER)
	Bits.crack(k, on, [Vector2(-0.175, -0.05), Vector2(-0.215, -0.07)], 0.004, SILVER)
	Bits.crack(k, on, [Vector2(0.1, 0.136), Vector2(0.18, 0.07), Vector2(0.2, -0.03), Vector2(0.17, -0.1)], 0.005, SILVER)
	Bits.crack(k, on, [Vector2(0.18, 0.07), Vector2(0.225, 0.06)], 0.004, SILVER)
	var napkin := Bits.lathe(Transform3D(Basis.IDENTITY, Vector3(0, 0.0112, 0)), [])
	Bits.sheet(k, Bits.blob(0.05, 0.4, 3, Vector2(0.0, 0.03), Vector2(1.1, 0.8)), napkin, TOPS[0], {"rough": 0.35}, 0.02)
	k.cyl(0.034, 0.007, spot(1) + Vector3(0.008, 0.004, 0.0), TOAST, {"rot": Vector3(5, 0, 8), "rough": 0.9})
	Bits.sheet(k, Bits.blob(0.027, 0.35, 8, Vector2(-0.09, -0.037)), napkin, TOPS[1], {"rough": 0.35}, 0.02)
	Bits.sheet(k, Bits.torn_edge(PackedVector2Array([Vector2(0.1, -0.1), Vector2(0.165, -0.1), Vector2(0.165, -0.02), Vector2(0.13, -0.045)]), 0.007, 4), napkin, LACQUER, {"rough": 0.35})
	for i in 7:
		k.ball(0.006 + 0.002 * (i % 3), Vector3(-0.1 + 0.035 * i, 0.012, -0.03 + 0.03 * ((i * 2) % 3)), TOAST)
	k.solid_box(Vector3(0.44, 0.035, 0.28))
	k.solid_box(Vector3(0.64, 0.035, 0.13), Vector3(0, 0.012, 0))
	# aslant, so it leans out from his fist with its face up
	k.grip_a(Vector3(-0.325, 0.03, 0), Vector3(1, 0.9, 0), Vector3(1, -1.1, 0))
	k.part(1, Vector3(0.05, 0, 0), Vector3(90, 0, -90))

## The handle at the end `s`, from one foot (0) to the other (1).
static func bow(s: float, t: float) -> Vector3:
	var a := PI * t
	return Vector3(s * (0.245 + 0.08 * pow(sin(a), 0.7)), 0.01 + 0.02 * sin(a), cos(a) * 0.082)

## A round of toast with something on top.
static func canape(k: PropKit, at: Vector3, top: Color) -> void:
	k.cyl(0.033, 0.016, at + Vector3.UP * 0.008, TOAST, {"rough": 0.9})
	k.ball(0.025, at + Vector3.UP * 0.019, top, {"squash": Vector3(1, 0.75, 1), "rough": 0.4})

## A long plate with round ends.
static func plate(k: PropKit, r: float, y: float, h: float, c: Color, rough: float, metal := 0.5) -> void:
	for s: float in [1.0, -1.0]:
		k.cyl(r, h, Vector3(s * L, y, 0), c, {"metal": metal, "rough": rough, "sides": 28})
	k.box(Vector3(L * 2.0, h, r * 2.0), Vector3(0, y, 0), c, {"metal": metal, "rough": rough + 0.02, "bevel": 0.001})

## The gold edge from the middle of the side `t` out round the end `s`.
static func rim(k: PropKit, s: float, t: float, r: float, y: float, thick: float, c: Color, at := Vector3.ZERO) -> void:
	k.rod(at + Vector3(0, y, t * r), at + Vector3(s * L, y, t * r), thick, c, {"metal": 0.4, "rough": 0.3})
	for i in 8:
		var a := PI * 0.5 * i / 8.0
		var b := PI * 0.5 * (i + 1) / 8.0
		k.rod(at + Vector3(s * (L + sin(a) * r), y, t * cos(a) * r), at + Vector3(s * (L + sin(b) * r), y, t * cos(b) * r), thick, c, {"metal": 0.4, "rough": 0.3})

static func handle(k: PropKit, s: float, at := Vector3.ZERO) -> void:
	for i in 10:
		k.rod(at + bow(s, i / 10.0), at + bow(s, (i + 1) / 10.0), 0.0135, GOLD, {"metal": 0.4, "rough": 0.35})
		k.ball(0.0135, at + bow(s, i / 10.0), GOLD, {"metal": 0.4, "rough": 0.35})

static func spot(i: int) -> Vector3:
	return Vector3(0.093 * (i % 3 - 1), 0.009, 0.037 if i < 3 else -0.037)

static func build_broken(k: PropKit) -> void:
	# the tray in two halves with their edge and handle, the napkin, and the canapes all over
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.28, 0.02, 0.33), Vector3(0.18 * s, 0, 0.03 * s), Vector3(0, 13 * s, 5 * s), func(c: PropKit) -> void:
			var off := Vector3(-0.14 * s, 0, 0)
			for r: Array in [[R, -0.014, 0.0, SILVER, 0.5], [R - 0.034, -0.01, 0.003, LACQUER, 0.0]]:
				var half := PackedVector2Array()
				for i in 17:
					half.append(Vector2(s * (L - 0.14 + sin(PI * i / 16.0) * r[0]), cos(PI * i / 16.0) * r[0]))
				for i in 9:
					half.append(Vector2(s * (-0.14 + (0.018 if i % 2 else -0.004)), lerpf(-r[0], r[0], i / 8.0)))
				Bits.slab(c, half, r[1], r[2], r[3], {"metal": r[4], "rough": 0.3})
			for t: float in [1.0, -1.0]:
				rim(c, s, t, R, -0.004, 0.013, GOLD, off)
			handle(c, s, off + Vector3(0, -0.012, 0)))
	Bits.rag(k, Bits.torn_edge(PackedVector2Array([Vector2(-0.14, -0.08), Vector2(0.1, -0.08), Vector2(0.14, 0.0), Vector2(0.12, 0.08), Vector2(-0.14, 0.08)]), 0.006, 2), Vector3(0.0, 0.03, 0.08), Vector3(0, 34, 0), CLOTH, CLOTH.darkened(0.2), 0.03, 4, func(c: PropKit, on: Callable) -> void:
		for i in 8:
			c.rod(on.call(Vector2(-0.14 + 0.03 * i, -0.078)), on.call(Vector2(-0.11 + 0.03 * i, -0.078)), 0.008, HEM)
			c.rod(on.call(Vector2(-0.14 + 0.03 * i, 0.078)), on.call(Vector2(-0.11 + 0.03 * i, 0.078)), 0.008, HEM))
	for i in 6:
		Bits.chunk(k, Vector3(0.06, 0.035, 0.06), Vector3(0.15 * (i % 3 - 1) + 0.05, 0.05, [0.02, 0.2, 0.12, -0.12, -0.08, -0.1][i]), Vector3(25 * (i % 2), 0, 20 * (i % 3) - 20), func(c: PropKit) -> void: canape(c, Vector3(0, -0.015, 0), TOPS[i % 3]))
