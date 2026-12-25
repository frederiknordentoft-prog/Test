extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const BREAKS: Array[StringName] = [&"bent_plate"]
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
	rim(k, R, 0.01, 0.013, GOLD)
	# the napkin on it
	k.box(Vector3(0.31, 0.014, 0.18), Vector3(0, 0.002, 0), HEM, {"rough": 0.95, "bevel": 0.003})
	k.box(Vector3(0.28, 0.016, 0.15), Vector3(0, 0.002, 0), CLOTH, {"rough": 0.95, "bevel": 0.003})
	for i in 6:
		canape(k, Vector3(0.093 * (i % 3 - 1), 0.009, 0.037 if i < 3 else -0.037), TOPS[(i + i / 3) % 3])
	for s: float in [1.0, -1.0]:
		for i in 10:
			k.rod(bow(s, i / 10.0), bow(s, (i + 1) / 10.0), 0.0135, GOLD, {"metal": 0.4, "rough": 0.35})
			k.ball(0.0135, bow(s, i / 10.0), GOLD, {"metal": 0.4, "rough": 0.35})
	k.wear()
	for d: Array in [[Vector3(-0.045, 0.013, 0.0), 0.26, 62.0], [Vector3(0.19, 0.008, 0.045), 0.13, -48.0], [Vector3(-0.19, 0.008, 0.035), 0.12, 30.0]]:
		k.box(Vector3(d[1], 0.012, 0.018), d[0], Color(0.5, 0.5, 0.54), {"rot": Vector3(0, d[2], 0), "rough": 0.8})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.1, 0.036, 0.05), Vector3(-0.09 * s, 0.008, 0.166 * s), Color(0.3, 0.3, 0.33), {"rot": Vector3(14, -10, 0), "rough": 0.8})
	k.solid_box(Vector3(0.44, 0.035, 0.28))
	k.solid_box(Vector3(0.64, 0.035, 0.13), Vector3(0, 0.012, 0))
	k.grip_a(Vector3(-0.325, 0.03, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))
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

static func rim(k: PropKit, r: float, y: float, thick: float, c: Color) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(-L, y, s * r), Vector3(L, y, s * r), thick, c, {"metal": 0.4, "rough": 0.3})
		for i in 16:
			var a := PI * i / 16.0
			var b := PI * (i + 1) / 16.0
			k.rod(Vector3(s * (L + sin(a) * r), y, cos(a) * r), Vector3(s * (L + sin(b) * r), y, cos(b) * r), thick, c, {"metal": 0.4, "rough": 0.3})

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.17, 0.016, 0.15), Vector3(0.17 * (i % 3 - 1), 0.01 * i, 0.09 if i < 3 else -0.09), SILVER if i % 2 else LACQUER, {"rot": Vector3(12 * (i % 3) - 12, 14 * i, 8), "metal": 0.5, "rough": 0.3})
	k.piece(Vector3(0.16, 0.03, 0.15), Vector3(0.05, 0.07, 0.03), CLOTH, {"rot": Vector3(8, 34, 0), "rough": 1.0})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.028, 0.028, 0.13), Vector3(s * 0.33, 0, 0), GOLD, {"rot": Vector3(0, 18 * s, 0), "metal": 0.4})
	for i in 3:
		k.piece(Vector3(0.05, 0.03, 0.05), Vector3(0.12 * (i - 1), 0.11, 0.15 - 0.12 * (i % 2)), TOPS[i], {"rot": Vector3(20, 30 * i, 0)})
