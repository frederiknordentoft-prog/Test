extends RefCounted
const BITE := 0.6
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const RED := Color(0.82, 0.07, 0.06)
const DARK := Color(0.1, 0.1, 0.11)
const STEEL := Color(0.62, 0.64, 0.68)
const LABEL := Color(0.96, 0.95, 0.92)
const JAW := 11.0                       ## how far it gapes, degrees
const HINGE := Vector3(-0.1, -0.012, 0)

## The mouth to +X, open. A row of staples in the steel between the jaws.
static func build(k: PropKit) -> void:
	_arm(k, Vector3(0.25, 0.034, 0.05), 0.115, 0.034, RED, 0.014)
	_arm(k, Vector3(0.13, 0.026, 0.056), 0.045, 0.036, RED, 0.012)
	# the steel with the staples, and the plate they come out of
	_arm(k, Vector3(0.235, 0.024, 0.034), 0.115, 0.007, STEEL, 0.004)
	for i in 5:
		_arm(k, Vector3(0.012, 0.028, 0.038), 0.09 + 0.026 * i, 0.007, DARK if i % 2 else STEEL.darkened(0.4), 0.002)
	# the foot with the anvil, longer than the jaw
	k.box(Vector3(0.3, 0.018, 0.062), Vector3(0.02, -0.052, 0), DARK, {"bevel": 0.007})
	k.box(Vector3(0.05, 0.008, 0.046), Vector3(0.135, -0.041, 0), STEEL, {"bevel": 0.003})
	k.box(Vector3(0.022, 0.006, 0.022), Vector3(0.135, -0.036, 0), DARK)
	k.box(Vector3(0.07, 0.045, 0.05), Vector3(-0.095, -0.03, 0), DARK, {"bevel": 0.012})
	k.cyl(0.019, 0.064, HINGE, STEEL, {"rot": Vector3(90, 0, 0), "rough": 0.4})
	k.stack(1)
	_arm(k, Vector3(0.03, 0.03, 0.042), 0.225, 0.016, STEEL, 0.004)
	k.stack(2)
	_arm(k, Vector3(0.045, 0.05, 0.046), 0.225, 0.026, RED, 0.015)
	_arm(k, Vector3(0.11, 0.01, 0.026), 0.12, 0.05, LABEL, 0.003)
	_arm(k, Vector3(0.022, 0.05, 0.04), 0.244, 0.01, STEEL, 0.004)
	# the red nose is off and the steel under it bent, half the label torn away, three long scores through the paint
	k.wear()
	_arm(k, Vector3(0.05, 0.007, 0.034), 0.255, 0.004, STEEL, 0.002, 0.0, -38.0)
	_arm(k, Vector3(0.045, 0.01, 0.026), 0.085, 0.05, LABEL, 0.003)
	_arm(k, Vector3(0.04, 0.003, 0.024), 0.126, 0.062, LABEL, 0.001, 0.0, 34.0)
	for i in 3:
		_arm(k, Vector3(0.07 - 0.014 * i, 0.002, 0.0035), 0.165 + 0.01 * i, 0.0508, STEEL, 0.0005, 24.0 + 5.0 * i)
	k.solid_box(Vector3(0.3, 0.03, 0.062), Vector3(0.02, -0.046, 0))
	k.solid_box(Vector3(0.26, 0.05, 0.05), HINGE + _way(0.115, 0.02), Vector3(0, 0, JAW))
	k.center_of_mass(Vector3(0.02, -0.01, 0))
	# round both jaws at the hinge end, the red one turned out from him
	k.grip_a(Vector3(-0.085, -0.016, -0.012), Vector3(1, 0, 0), Vector3(0, 0, 1))

static func _way(along: float, up: float) -> Vector3:
	return Basis(Vector3.BACK, deg_to_rad(JAW)) * Vector3(along, up, 0)

## A part of the upper jaw, so far out along it and so far above its underside.
static func _arm(k: PropKit, size: Vector3, along: float, up: float, color: Color, bevel: float, turn := 0.0, lift := 0.0) -> void:
	k.box(size, HINGE + _way(along, up), color, {"rot": (Basis(Vector3.BACK, deg_to_rad(JAW + lift)) * Basis(Vector3.UP, deg_to_rad(turn))).get_euler() * 180.0 / PI, "bevel": bevel, "rough": 0.35})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.14, 0.035, 0.05), Vector3(-0.05, 0.03, 0), RED, {"rot": Vector3(0, 14, 0)})
	k.piece(Vector3(0.1, 0.035, 0.05), Vector3(0.09, 0.04, -0.03), RED, {"rot": Vector3(0, -30, 10)})
	k.piece(Vector3(0.2, 0.022, 0.032), Vector3(0.03, 0.02, 0.07), STEEL, {"rot": Vector3(0, -9, 0)})
	k.piece(Vector3(0.17, 0.018, 0.06), Vector3(-0.05, -0.04, 0.03), DARK, {"rot": Vector3(0, 8, 0)})
	k.piece(Vector3(0.12, 0.018, 0.06), Vector3(0.13, -0.04, 0.01), DARK, {"rot": Vector3(0, -24, 0)})
	k.piece(Vector3(0.022, 0.022, 0.066), Vector3(-0.15, 0.0, 0.02), STEEL, {"rot": Vector3(0, 40, 0)})
	for i in 5:
		k.piece(Vector3(0.024, 0.02, 0.012), Vector3(-0.1 + 0.05 * i, 0.0, 0.11 + 0.012 * (i % 2)), STEEL.darkened(0.3), {"rot": Vector3(0, 40 * i, 0)})
