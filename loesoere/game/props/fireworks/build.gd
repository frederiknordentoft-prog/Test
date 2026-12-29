extends RefCounted
const BITE := 0.9
const SHOVE := 1.1
const MAT := Defs.Mat.PAPER
const TOUGH := 260.0
const NIGHT := Color(0.13, 0.1, 0.36)
const RED := Color(0.9, 0.1, 0.22)
const GOLD := Color(1.0, 0.76, 0.12)
const INK := Color(0.07, 0.06, 0.1)
const LIDS: Array[Color] = [Color(0.95, 0.2, 0.3), Color(0.15, 0.75, 0.5), Color(1.0, 0.75, 0.15), Color(0.62, 0.32, 0.95)]
const W := 0.38
const H := 0.24
const D := 0.3

## A cake of fireworks as it is sold for New Year: a dark blue box with stars on it, and twenty paper tubes with coloured lids up out of it.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, H, D), Vector3.ZERO, NIGHT, {"bevel": 0.008, "rough": 0.7})
	k.box(Vector3(W + 0.008, 0.045, D + 0.008), Vector3(0, -H * 0.5 + 0.03, 0), RED, {"bevel": 0.004, "rough": 0.7})
	k.box(Vector3(W + 0.008, 0.022, D + 0.008), Vector3(0, H * 0.5 - 0.02, 0), GOLD, {"bevel": 0.003, "rough": 0.6})
	for x in 5:
		for z in 4:
			var at := Vector3((x - 2.0) * 0.07, H * 0.5 + 0.035, (z - 1.5) * 0.068)
			k.cyl(0.03, 0.08, at, LIDS[(x + z * 2) % 4].darkened(0.25), {"rough": 0.8})
			k.cyl(0.022, 0.012, at + Vector3(0, 0.042, 0), LIDS[(x + z * 2) % 4], {"rough": 0.8})
	for s: float in [-1.0, 1.0]:                        # a star that bursts, on each side
		_star(k, Vector3(0, 0.005, s * (D * 0.5 + 0.004)), 0.085, 0.0)
		_star(k, Vector3(s * (W * 0.5 + 0.004), 0.005, 0), 0.075, 90.0)
	k.rod(Vector3(W * 0.5 - 0.01, H * 0.5 - 0.02, D * 0.5), Vector3(W * 0.5 + 0.03, H * 0.5 + 0.06, D * 0.5 + 0.03), 0.007, Color(0.3, 0.8, 0.35))
	k.nozzle(Vector3(0, H * 0.5 + 0.08, 0), Vector3.UP)
	k.wear()
	for a: Array in [[Vector3(-0.1, 0.03, D * 0.5 + 0.006), 0.0], [Vector3(0.12, -0.04, -D * 0.5 - 0.006), 0.0], [Vector3(W * 0.5 + 0.006, 0.02, -0.05), 90.0]]:
		k.box(Vector3(0.11, 0.07, 0.006), a[0], Color(0.7, 0.55, 0.36), {"rot": Vector3(0, a[1], 14), "bevel": 0.002})
	k.solid_box(Vector3(W, H, D))
	k.solid_box(Vector3(W - 0.04, 0.08, D - 0.03), Vector3(0, H * 0.5 + 0.04, 0))
	k.center_of_mass(Vector3(0, -0.03, 0))
	k.grip_a(Vector3(-W * 0.5, 0.0, 0), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, 0.0, 0), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))


static func _star(k: PropKit, at: Vector3, r: float, yaw: float) -> void:
	for i in 4:
		k.box(Vector3(r * 2.0, 0.02, 0.008), at, GOLD if i % 2 == 0 else RED, {"rot": Vector3(0, yaw, i * 45.0), "bevel": 0.002, "rough": 0.7})


static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(W * 0.6, 0.012, D * 0.8), Vector3(-0.12, -0.11, 0.05), NIGHT, {"rot": Vector3(4, 20, 0), "rough": 0.7})
	k.piece(Vector3(W * 0.5, 0.012, H), Vector3(0.18, -0.1, -0.08), NIGHT.lightened(0.1), {"rot": Vector3(-6, 50, 0), "rough": 0.7})
	k.piece(Vector3(0.14, 0.07, 0.07), Vector3(0.02, -0.08, 0.16), RED, {"rot": Vector3(0, 30, 0), "rough": 0.8})
	k.piece(Vector3(0.07, 0.07, 0.14), Vector3(-0.16, -0.08, -0.17), LIDS[1], {"rot": Vector3(0, -25, 0), "rough": 0.8})
	k.piece(Vector3(0.07, 0.06, 0.07), Vector3(0.22, -0.08, 0.14), LIDS[2], {"rough": 0.8})
