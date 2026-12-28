extends RefCounted
const BITE := 0.7
const SHOVE := 0.9
const TOUGH := 500.0               ## meat on a bone
const MAT := Defs.Mat.FABRIC           ## soft: no chips, a thud
const Pot := preload("res://props/stock_pot/build.gd")
const MEAT := Color(0.7, 0.13, 0.14)
const FAT := Color(0.94, 0.74, 0.6)
const BONE := Color(0.98, 0.95, 0.84)
const MARROW := Color(0.45, 0.08, 0.1)
const CUT := Vector3(40, 0, -50)

## Lies with the shank to -X, where one takes it, and the cut through the thigh to +X. Worn, there are bites out of the fat and the red shows.
static func build(k: PropKit) -> void:
	k.ball(0.05, Vector3(0.02, 0.036, 0.062), MEAT, {"squash": Vector3(1.6, 0.7, 0.8), "rot": Vector3(20, 14, 0), "rough": 0.55})
	k.stack(1)
	_cut(k, Vector3(0.143, 0.027, 0.02), CUT)
	_shank(k, Vector3.ZERO)
	k.stack(2)
	_flesh(k, func(p: Vector3, _deep: float) -> Vector3: return p)
	k.wear()
	_flesh(k, func(p: Vector3, deep: float) -> Vector3:
		for b: Array in [[Vector3(0.0, 0.1, -0.05), 0.042], [Vector3(0.035, 0.105, -0.02), 0.04], [Vector3(-0.1, 0.065, -0.01), 0.04], [Vector3(0.075, 0.1, 0.03), 0.034], [Vector3(0.09, 0.07, -0.1), 0.045]]:
			p = Pot.press(p, b[0], b[1], (Vector3(0.02, -0.01, -0.01) - (b[0] as Vector3)).normalized() * deep, 2.6)
		return p)
	k.solid_cyl(0.095, 0.24, Vector3(0.07, 0, 0), Vector3(0, 0, 90))
	k.solid_cyl(0.05, 0.16, Vector3(-0.1, 0, -0.012), Vector3(0, 0, 90))
	k.solid_cyl(0.025, 0.12, Vector3(-0.24, 0, -0.03), Vector3(0, 0, 90))
	k.center_of_mass(Vector3(0.05, 0, 0))
	k.grip_a(Vector3(-0.215, 0, -0.028), Vector3(1, 0, 0.1), Vector3(0, 0, -1))

## The meat, and the fat over the back of it. A bite goes deeper in the fat, so the meat is seen in the bottom of it.
static func _flesh(k: PropKit, bite: Callable) -> void:
	var bend := bite.bind(0.024)
	Pot.lump(k, Vector3(0.086, 0.12, 0.11), Transform3D(Basis(Vector3.BACK, PI * 0.5), Vector3(0.05, 0, 0)), MEAT, {"rough": 0.55}, bend)
	Pot.lump(k, Vector3(0.062, 0.13, 0.072), Transform3D(Basis(Vector3.UP, deg_to_rad(-8)) * Basis(Vector3.BACK, PI * 0.5), Vector3(-0.05, -0.002, -0.012)), MEAT, {"rough": 0.55}, bend)
	bend = bite.bind(0.05)
	Pot.lump(k, Vector3(0.08, 0.12, 0.096), Transform3D(Basis(Vector3.BACK, PI * 0.5), Vector3(0.05, 0.012, -0.022)), FAT, {"rough": 0.7}, bend)
	Pot.lump(k, Vector3(0.059, 0.112, 0.06), Transform3D(Basis(Vector3.UP, deg_to_rad(-8)) * Basis(Vector3.BACK, PI * 0.5), Vector3(-0.06, 0.008, -0.022)), FAT, {"rough": 0.7}, bend)

## Sawn through, a little upwards: fat, meat, bone and marrow, each inside the other.
static func _cut(k: PropKit, at: Vector3, rot: Vector3, size := 1.0) -> void:
	for c: Array in [[0.079, 0.04, FAT, 0.7], [0.067, 0.046, MEAT.darkened(0.2), 0.5], [0.031, 0.054, BONE, 0.7], [0.014, 0.06, MARROW, 0.7]]:
		k.cyl(float(c[0]) * size, c[1], at, c[2], {"rot": rot, "rough": c[3]})

static func _shank(k: PropKit, at: Vector3) -> void:
	k.rod(at + Vector3(-0.14, 0, -0.02), at + Vector3(-0.275, 0, -0.035), 0.021, BONE, {"top": 0.017, "rough": 0.5})
	k.ball(0.028, at + Vector3(-0.285, 0, -0.018), BONE, {"rough": 0.5})
	k.ball(0.025, at + Vector3(-0.283, 0, -0.056), BONE, {"rough": 0.5})

static func build_broken(k: PropKit) -> void:
	# the shank with what is left on it, a round slice off the thigh, and lumps with the fat on
	Pot.loose(k, Vector3(-0.17, 0, 0.0), Vector3(0, 12, 0), func(p: PropKit) -> void:
		_shank(p, Vector3(0.16, 0, 0.03))
		Pot.lump(p, Vector3(0.05, 0.062, 0.048), Transform3D(Basis(Vector3.BACK, PI * 0.5), Vector3(0.05, 0, 0.01)), MEAT, {"rough": 0.55}, func(q: Vector3) -> Vector3: return Vector3(minf(q.x, 0.062 + 0.012 * sin(q.z * 160.0) * cos(q.y * 130.0)), q.y, q.z))
		Pot.lump(p, Vector3(0.044, 0.05, 0.042), Transform3D(Basis(Vector3.BACK, PI * 0.5), Vector3(0.042, 0.01, -0.002)), FAT, {"rough": 0.7}))
	Pot.loose(k, Vector3(0.07, 0.0, -0.05), Vector3(14, 0, -10), func(p: PropKit) -> void: _cut(p, Vector3.ZERO, Vector3.ZERO, 1.1))
	Pot.loose(k, Vector3(0.06, 0.0, 0.11), Vector3(20, 30, 0), func(p: PropKit) -> void: _cut(p, Vector3.ZERO, Vector3.ZERO, 0.8))
	for c: Array in [[Vector3(0.21, -0.01, 0.06), 50.0, 1.0], [Vector3(-0.06, -0.01, 0.13), -30.0, 0.8], [Vector3(-0.06, -0.01, -0.12), 10.0, 0.72]]:
		Pot.loose(k, c[0], Vector3(0, c[1], 0), func(p: PropKit) -> void:
			var ragged := func(q: Vector3) -> Vector3: return q * (1.0 + 0.14 * sin(q.x * 90.0 + float(c[1])) * cos(q.z * 110.0))
			Pot.lump(p, Vector3(0.056, 0.034, 0.044) * float(c[2]), Transform3D.IDENTITY, MEAT, {"rough": 0.55}, ragged)
			Pot.lump(p, Vector3(0.05, 0.026, 0.03) * float(c[2]), Transform3D(Basis.IDENTITY, Vector3(-0.004, 0.012, -0.022)), FAT, {"rough": 0.7}, ragged))
