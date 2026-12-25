extends RefCounted
const BITE := 0.6
const MAT := Defs.Mat.FABRIC
const ROUND := true
const Cone := preload("res://props/traffic_cone/build.gd")
const SILVER := Color(0.55, 0.58, 0.62)      ## the first colour: it is what sticks to him
const SIDE := Color(0.36, 0.38, 0.41)
const CARD := Color(0.72, 0.47, 0.24)
const R := 0.095
const H := 0.062

## A roll of tape on its side, the loose end out along the floor.
static func build(k: PropKit) -> void:
	var h := H * 0.5
	_wall(k, R, -h + 0.004, h - 0.004, SILVER, {"metal": 0.35, "rough": 0.35})
	for s: Array in [[R, h - 0.004, R - 0.004, h], [R - 0.004, h, 0.083, h], [0.066, h, 0.053, h]]:
		_flat(k, s, SIDE)
	for s: Array in [[0.083, h, 0.08, h + 0.002], [0.08, h + 0.002, 0.069, h + 0.002], [0.069, h + 0.002, 0.066, h]]:
		_flat(k, s, SILVER.lightened(0.15))
	_flat(k, [0.053, -h, R, -h + 0.004], SIDE)
	_wall(k, 0.054, h - 0.01, h + 0.004, CARD)
	_flat(k, [0.054, h + 0.004, 0.042, h + 0.004], CARD.lightened(0.12))
	_wall(k, 0.042, h + 0.004, -h, CARD.darkened(0.25))
	# the loose end: off the roll on its edge, turning over until it lies on its flat
	var tail := []
	for i in 9:
		var t := i / 8.0
		var roll := Basis(Vector3.RIGHT, -PI * 0.5 * smoothstep(0.1, 0.85, t))
		var mid := Vector3(0.19 * t, -(h - 0.004) * smoothstep(0.1, 0.85, t), R + 0.05 * t * t)
		var line := PackedVector3Array()
		for c: Vector3 in [Vector3(0, -h + 0.002, 0.003), Vector3(0, h - 0.002, 0.003), Vector3(0, h - 0.002, -0.003), Vector3(0, -h + 0.002, -0.003)]:
			line.append(mid + roll * c)
		tail.append(line)
	Cone.skin(k, tail, SILVER.lightened(0.12), {"metal": 0.35, "rough": 0.35})
	for i in 4:
		k.box(Vector3(0.014, 0.006, 0.014), Vector3(0.19, -h + 0.004, R + 0.028 + 0.0148 * i), SILVER.lightened(0.12), {"rot": Vector3(0, 45, 0), "metal": 0.35, "rough": 0.35, "bevel": 0.001})
	k.wear()
	# bitten into, and the layers coming off
	for b: Array in [[-60.0, 0.034], [-25.0, 0.024], [150.0, 0.03]]:
		var d := Vector3(sin(deg_to_rad(b[0])), 0, cos(deg_to_rad(b[0])))
		k.box(Vector3(b[1], H * 0.66, 0.026), d * (R - 0.0105) + Vector3.UP * 0.013, SIDE.darkened(0.65), {"rot": Vector3(0, float(b[0]) + 6.0, 6), "bevel": 0.002})
	k.box(Vector3(0.1, 0.006, 0.03), Vector3(-0.1, h + 0.012, 0.0), SILVER.lightened(0.25), {"rot": Vector3(0, 25, -16)})
	k.box(Vector3(0.05, 0.02, 0.03), Vector3(0.03, h + 0.002, -0.042), CARD.darkened(0.6), {"rot": Vector3(0, 35, 0)})
	k.solid_cyl(R, H)
	k.grip_a(Vector3(-0.074, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))

static func _wall(k: PropKit, r: float, from: float, to: float, color: Color, o := {}) -> void:
	Cone.skin(k, [Cone.oval(r, r, 2.0, Vector3(0, from, 0)), Cone.oval(r, r, 2.0, Vector3(0, to, 0))], color, o)

static func _flat(k: PropKit, s: Array, color: Color) -> void:
	Cone.skin(k, [Cone.oval(s[0], s[0], 2.0, Vector3(0, s[1], 0)), Cone.oval(s[2], s[2], 2.0, Vector3(0, s[3], 0))], color)

static func build_broken(k: PropKit) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		k.piece(Vector3(0.085, H, 0.022), Vector3(sin(a) * 0.088, 0, cos(a) * 0.088), SILVER if i % 2 == 0 else SIDE, {"rot": Vector3(0, rad_to_deg(a), 10 * (i % 3) - 10)})
	k.piece(Vector3(0.06, H, 0.02), Vector3(0.0, 0.01, 0.025), CARD, {"rot": Vector3(0, 10, 12)})
	k.piece(Vector3(0.06, H, 0.02), Vector3(0.0, 0.01, -0.025), CARD, {"rot": Vector3(0, -14, -8)})
	k.piece(Vector3(0.14, 0.006, H), Vector3(0.12, -0.02, 0.09), SILVER, {"rot": Vector3(0, -12, 0)})
