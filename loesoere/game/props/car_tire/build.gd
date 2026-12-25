extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.FABRIC           ## nearest to rubber: soft, and dull to hit with
const RUBBER := Color(0.085, 0.085, 0.095)
const TREAD := Color(0.2, 0.2, 0.215)
const WHITE := Color(0.93, 0.93, 0.9)
const R := {"rough": 0.95}
const R_B := {"rough": 0.96}   ## boxes: a surface of their own, for in one with rods they are lost (PropKit)

## 63 cm across with a 36 cm hole, lying as it is stacked: it goes down over a head.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.ring(0.302, 0.115, Vector3(0, 0.04 * s, 0), RUBBER, R)
		k.ring(0.21, 0.03, Vector3(0, 0.083 * s, 0), TREAD, R)
		k.ring(0.283, 0.012, Vector3(0, 0.0905 * s, 0), TREAD, R)
	k.ring(0.302, 0.1, Vector3.ZERO, RUBBER, R)
	for i in 28:                             # the tread: slanting blocks, two rows, and the shoulders up over the edge
		var a := TAU * i / 28.0
		var out := Vector3(sin(a), 0, cos(a))
		var turn := rad_to_deg(a)
		for s: float in [1.0, -1.0]:
			k.box(Vector3(0.052, 0.07, 0.024), out * 0.298 + Vector3(0, 0.04 * s, 0), TREAD, {"rot": Vector3(0, turn, 20.0 * s), "bevel": 0.005}.merged(R_B))
			k.box(Vector3(0.044, 0.02, 0.046), out * 0.281 + Vector3(0, 0.078 * s, 0), TREAD, {"rot": Vector3(42.0 * s, turn, 0), "bevel": 0.005}.merged(R_B))
	for side: float in [40.0, 220.0]:        # raised white letters, too small to read
		for i in 6:
			if i == 3:
				continue
			var a := deg_to_rad(side + 11.0 * (i - 2.5))
			k.box(Vector3(0.028 if i % 2 == 0 else 0.034, 0.012, 0.036), Vector3(sin(a), 0, cos(a)) * 0.24 + Vector3(0, 0.096, 0), WHITE, {"rot": Vector3(0, rad_to_deg(a), 0), "bevel": 0.003})
	k.wear()
	for d: Array in [[-20.0, 25.0, 0.11], [110.0, -30.0, 0.1], [165.0, 20.0, 0.12]]:
		var a := deg_to_rad(d[0])
		k.box(Vector3(0.024, 0.014, d[2]), Vector3(sin(a), 0, cos(a)) * 0.243 + Vector3(0, 0.094, 0), Color(0.62, 0.55, 0.45), {"rot": Vector3(0, float(d[0]) + float(d[1]), 0)})
	k.box(Vector3(0.1, 0.09, 0.02), Vector3(0.06, 0.02, 0.312), Color(0.62, 0.55, 0.45), {"rot": Vector3(0, 11, 24)})
	k.solid_cyl(0.31, 0.2)
	k.grip_a(Vector3(-0.3, -0.05, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.3, -0.05, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.17, 0.13 + 0.03 * (i % 2), 0.05), Vector3(sin(a), 0, cos(a)) * (0.27 + 0.03 * (i % 3)) + Vector3(0, 0.03 * (i % 3) - 0.03, 0), [TREAD, RUBBER][i % 2], {"rot": Vector3(-12, rad_to_deg(a) + 12 * (i % 3 - 1), 8)}.merged(R))
	k.piece(Vector3(0.1, 0.03, 0.05), Vector3(0.05, 0.08, 0.05), WHITE, {"rot": Vector3(0, 30, 0)})
