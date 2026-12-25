extends RefCounted
const BITE := 1.15
const MAT := Defs.Mat.METAL
const BODY := Color(0.09, 0.09, 0.11)
const LEVER := Color(0.4, 0.68, 0.1)       ## the strongest: what flies about when it is struck takes it too
const STEEL := Color(0.62, 0.64, 0.68)
const PAPER := Color(0.97, 0.97, 0.95)
const HINGE := Vector3(0, -0.012, -0.018)
const STEEP := 38.0                        ## the lever up from the hinge, degrees
const FLAT := 12.0                         ## and where the hand lies
const BEND := 0.085                        ## from the hinge to where it flattens

## One plain lever up and back over a plain foot. In front of it a sheet with the two holes it has just made.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.26, 0.024, 0.215), Vector3(0, -0.063, -0.02), BODY, {"bevel": 0.009})
	k.box(Vector3(0.2, 0.05, 0.075), Vector3(0, -0.032, -0.03), BODY, {"bevel": 0.012})
	# the lever, all of one piece: round at the hinge, a bend, round where the hand presses
	_lever(k, Vector3(0.17, 0.026, BEND), _steep(BEND * 0.5), STEEP)
	_lever(k, Vector3(0.2, 0.026, 0.075), _flat(0.0375), FLAT)
	for at: Vector3 in [HINGE, _steep(BEND), _flat(0.075)]:
		# not quite as rough as the boxes: the kit loses the boxes of a surface that gets a cylinder too
		k.cyl(0.013, 0.17 if at == HINGE else 0.2, at, LEVER, {"rot": Vector3(0, 0, 90), "rough": 0.41, "sides": 20})
	k.box(Vector3(0.2, 0.006, 0.15), Vector3(0, -0.048, 0.117), PAPER, {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		k.cyl(0.018, 0.004, Vector3(s * 0.055, -0.0445, 0.077), BODY, {"rough": 0.9, "sides": 20})
		# the punch over each hole, under the lever's edge
		k.cyl(0.0165, 0.03, Vector3(s * 0.055, -0.03, 0.014), STEEL, {"rough": 0.3, "sides": 20})
	k.wear()
	k.box(Vector3(0.12, 0.012, 0.018), _flat(0.04) + Vector3(-0.02, 0.012, 0), BODY, {"rot": Vector3(FLAT, 32, 0), "bevel": 0.003})
	k.box(Vector3(0.07, 0.012, 0.016), _flat(0.02) + Vector3(0.045, 0.012, 0), BODY, {"rot": Vector3(FLAT, -38, 0), "bevel": 0.003})
	k.box(Vector3(0.05, 0.02, 0.05), Vector3(0.1, -0.055, 0.075), STEEL.darkened(0.3), {"rot": Vector3(12, 40, 10)})
	k.solid_box(Vector3(0.26, 0.045, 0.215), Vector3(0, -0.0525, -0.02))
	k.solid_box(Vector3(0.17, 0.03, BEND), _steep(BEND * 0.5), Vector3(STEEP, 0, 0))
	k.solid_box(Vector3(0.2, 0.03, 0.09), _flat(0.04), Vector3(FLAT, 0, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	k.grip_a(_flat(0.045), _back(-1.0, FLAT), Vector3(0, -1, 0))

static func _back(far: float, lift: float) -> Vector3:
	return Basis(Vector3.RIGHT, deg_to_rad(lift)) * Vector3(0, 0, -far)

static func _steep(far: float) -> Vector3:
	return HINGE + _back(far, STEEP)

static func _flat(far: float) -> Vector3:
	return _steep(BEND) + _back(far, FLAT)

static func _lever(k: PropKit, size: Vector3, at: Vector3, lift: float) -> void:
	k.box(size, at, LEVER, {"rot": Vector3(lift, 0, 0), "bevel": 0.001, "rough": 0.4})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.12, 0.026, 0.2), Vector3(-0.08, -0.05, 0), BODY, {"rot": Vector3(0, 12, 0)})
	k.piece(Vector3(0.11, 0.03, 0.18), Vector3(0.08, -0.05, 0.02), BODY, {"rot": Vector3(0, -16, 0)})
	k.piece(Vector3(0.17, 0.026, 0.09), Vector3(0.02, 0.0, -0.09), LEVER, {"rot": Vector3(12, 24, 0)})
	k.piece(Vector3(0.2, 0.026, 0.085), Vector3(-0.04, 0.03, -0.2), LEVER, {"rot": Vector3(0, 8, 0)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.032, 0.032, 0.06), Vector3(s * 0.06, 0.0, 0.03), STEEL, {"rot": Vector3(0, 30 * s, 0)})
	for i in 14:
		k.piece(Vector3(0.024, 0.008, 0.024), Vector3(-0.16 + 0.05 * (i % 7), -0.02, 0.13 + 0.04 * (i / 7) + 0.014 * (i % 2)), LEVER if i % 3 else PAPER, {"rot": Vector3(0, 25 * i, 0)})
