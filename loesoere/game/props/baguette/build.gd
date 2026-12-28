extends RefCounted
const BITE := 0.1
const SHOVE := 0.6
const MAT := Defs.Mat.PAPER            ## crumbs and paper
const BREAKS: Array[StringName] = [&"baguette_half", &"baguette_half"]
const Pot := preload("res://props/stock_pot/build.gd")
const Half := preload("res://props/baguette_half/build.gd")
const PAPER := Color(0.97, 0.95, 0.9)
const STRIPE := Color(0.12, 0.45, 0.25)
const SIDES := 12
const FOLDS := 7

## Lies, one end in a baker's bag of creased paper, open at the mouth and folded flat at the bottom: there he has it.
static func build(k: PropKit) -> void:
	k.stack(1)
	_bag(k)
	k.stack(2)
	Half.loaf(k, -0.31, 0.35, 0.35)
	for i in 5:
		Half.cut(k, -0.055 + 0.082 * i, -0.31, 0.35)
	k.wear()                                                    # broken over: the end hangs by the crust, and the white shows
	_end(k, 0.125, 2)
	Pot.moved(k, Transform3D(Basis(Vector3.UP, 0.42) * Basis(Vector3.BACK, -0.1) * Basis(Vector3.UP, PI), Vector3(0.012, -0.002, 0.075)), func(p: PropKit) -> void: _end(p, -0.158, 2, -0.35, 0.31))
	for i in 5:
		k.ball(0.007 + 0.002 * (i % 2), Vector3(0.12 + 0.012 * i, 0.012 * (i % 3), 0.034 - 0.017 * (i % 3)), Half.CRUMB, {"rough": 1.0})
	k.solid_cyl(0.042, 0.72, Vector3(-0.02, 0, 0), Vector3(0, 0, 90))
	k.center_of_mass(Vector3.ZERO)
	k.grip_a(Vector3(-0.07, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(-0.32, 0, 0), Vector3(1, 0, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(-0.16, 0, 0))
	k.part(2, Vector3(0.18, 0, 0), Vector3(0, 180, 0))

## The bread from its end at x0 to where it is torn over, with `cuts` in it.
static func _end(k: PropKit, to: float, cuts: int, x0 := -0.31, x1 := 0.35) -> void:
	Half.loaf(k, x0, x1, to)
	for i in cuts:
		Half.cut(k, to - 0.058 - 0.08 * i, x0, x1)
	Pot.lump(k, Vector3(0.022, 0.037, 0.043), Transform3D(Basis.IDENTITY, Vector3(to, 0, 0)), Half.CRUMB, {"rough": 1.0}, func(p: Vector3) -> Vector3:
		return p + Vector3(0.012 * sin(p.y * 210.0) * cos(p.z * 170.0 + 1.0), 0, 0))

static func _bag(k: PropKit) -> void:
	for i in SIDES:                                             # the print runs along the bag, so every crease shows in it
		Half.sheet(k, func(u: float, v: float) -> Vector3: return bag(roundi(u * FOLDS), i + roundi(v)), FOLDS, 1, STRIPE if i % 3 == 1 else PAPER, true)
	Half.sheet(k, func(u: float, v: float) -> Vector3: return bag(FOLDS - 1 + roundi(u), roundi(v * SIDES)) * Vector3(1, 0.95, 0.95), 1, SIDES, PAPER.darkened(0.35), true, true)
	k.box(Vector3(0.045, 0.012, 0.106), Vector3(-0.366, 0.006, 0.002), PAPER.darkened(0.12), {"rot": Vector3(0, 5, 14)})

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
	# the two halves are things of their own: here is the empty bag, a heel, a slice and the crumbs
	Pot.loose(k, Vector3(-0.17, 0.0, 0.05), Vector3(0, -22, 0), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.from_scale(Vector3(0.9, 0.55, 1.35)), Vector3(0.24, 0, 0)), _bag))
	Pot.loose(k, Vector3(0.07, 0.01, -0.05), Vector3(0, 158, 0), func(p: PropKit) -> void:
		Pot.moved(p, Transform3D(Basis.IDENTITY, Vector3(0.27, 0, 0)), func(q: PropKit) -> void: _end(q, -0.19, 1, -0.35, 0.31)))
	Pot.loose(k, Vector3(0.08, 0.0, 0.07), Vector3(0, 30, 62), func(p: PropKit) -> void:
		p.cyl(0.043, 0.03, Vector3.ZERO, Half.CRUST, {"rough": 0.8})
		p.cyl(0.037, 0.036, Vector3.ZERO, Half.CRUMB, {"rough": 1.0}))
	for i in 6:
		Pot.loose(k, Vector3(0.0 + 0.035 * i, -0.02, 0.12 - 0.075 * (i % 3)), Vector3(30 * i, 50 * i, 0), func(p: PropKit) -> void:
			Pot.lump(p, Vector3(0.017, 0.011, 0.014) * (1.0 + 0.25 * (i % 3)), Transform3D.IDENTITY, Half.CRUMB if i % 3 else Half.CRUST, {"rough": 1.0}, func(q: Vector3) -> Vector3: return q * (1.0 + 0.2 * sin(q.x * 160.0 + i) * cos(q.z * 190.0 + i * 2.0) + 0.12 * sin(q.y * 260.0))))
