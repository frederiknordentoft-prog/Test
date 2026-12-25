extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.PAPER            ## crumbs and paper
const BREAKS: Array[StringName] = [&"baguette_half", &"baguette_half"]
const Half := preload("res://props/baguette_half/build.gd")
const PAPER := Color(0.97, 0.95, 0.9)
const STRIPE := Color(0.12, 0.45, 0.25)
const SIDES := 12
const FOLDS := 7

## Lies, one end in a baker's bag of creased paper, open at the mouth and folded flat at the bottom: there he has it.
static func build(k: PropKit) -> void:
	Half.loaf(k, -0.31, 0.35, 0.35)
	for i in 5:
		Half.cut(k, -0.055 + 0.082 * i, -0.31, 0.35)
	for i in SIDES:                                             # the print runs along the bag, so every crease shows in it
		Half.sheet(k, func(u: float, v: float) -> Vector3: return bag(roundi(u * FOLDS), i + roundi(v)), FOLDS, 1, STRIPE if i % 3 == 1 else PAPER, true)
	Half.sheet(k, func(u: float, v: float) -> Vector3: return bag(FOLDS - 1 + roundi(u), roundi(v * SIDES)) * Vector3(1, 0.95, 0.95), 1, SIDES, PAPER.darkened(0.35), true, true)
	k.box(Vector3(0.045, 0.012, 0.106), Vector3(-0.366, 0.006, 0.002), PAPER.darkened(0.12), {"rot": Vector3(0, 5, 14)})
	k.wear()
	k.box(Vector3(0.05, 0.05, 0.06), Vector3(0.15, 0.02, 0.014), Half.CRUMB, {"rot": Vector3(20, 24, 12)})
	k.box(Vector3(0.036, 0.04, 0.05), Vector3(0.19, 0.018, 0.026), Half.CRUMB, {"rot": Vector3(40, -20, 0)})
	k.box(Vector3(0.09, 0.03, 0.03), Vector3(-0.2, 0.04, 0.02), Half.CRUST, {"rot": Vector3(30, 20, 0)})
	k.solid_cyl(0.042, 0.72, Vector3(-0.02, 0, 0), Vector3(0, 0, 90))
	k.center_of_mass(Vector3.ZERO)
	k.grip_a(Vector3(-0.07, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.32, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(-0.16, 0, 0))
	k.part(2, Vector3(0.18, 0, 0), Vector3(0, 180, 0))

## A corner of the creased bag: fold 0 is the flat bottom, the last one the ragged mouth.
static func bag(fold: int, side: int) -> Vector3:
	var a := TAU * (side % SIDES) / SIDES
	var odd := sin(fold * 12.9 + (side % SIDES) * 78.2) * 0.5   # -0.5 to 0.5, the same every time
	var x: float = [-0.385, -0.345, -0.3, -0.25, -0.205, -0.17, -0.135, -0.105][fold]
	var high: float = [0.007, 0.028, 0.042, 0.039, 0.045, 0.04, 0.046, 0.054][fold]
	var wide: float = [0.058, 0.055, 0.052, 0.049, 0.054, 0.049, 0.054, 0.064][fold]
	x += odd * (0.04 if fold == FOLDS else 0.022 if fold > 0 else 0.0)
	return Vector3(x, cos(a) * (high + odd * 0.007), sin(a) * (wide + odd * 0.007))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.01, 0.12), Vector3(-0.2, 0.03, 0.06), PAPER, {"rot": Vector3(20, 15, 0)})
	k.piece(Vector3(0.1, 0.012, 0.11), Vector3(-0.32, 0.03, -0.05), STRIPE, {"rot": Vector3(-20, 40, 10)})
	for i in 6:
		k.piece(Vector3(0.045, 0.022, 0.035), Vector3(0.05 * (i - 3), 0.03 * (i % 3), 0.04 - 0.03 * (i % 3)), Half.CRUST if i % 2 == 0 else Half.CRUMB, {"rot": Vector3(20 * i, 35 * i, 0)})
