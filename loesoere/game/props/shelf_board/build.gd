extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.WOOD
const DATA := {"navn": "Hyldebræt", "kg": 4.0, "greb": "LONG", "faeste": "NONE", "slag": 3, "kast_ms": 10.8, "traek": "SPIN+DOUBLE", "pris_kr": 120}
const Shelf := preload("res://props/bookshelf/build.gd")

static func build(k: PropKit) -> void:
	k.box(Vector3(0.2, 1.5, 0.028), Vector3.ZERO, Shelf.WOOD, {"bevel": 0.006})
	for y: float in [-0.35, 0.02, 0.39]:
		k.box(Vector3(0.18, 0.02, 0.02), Vector3(0, y, 0.02), Shelf.WOOD.darkened(0.3))
	k.wear()
	k.box(Vector3(0.21, 0.03, 0.032), Vector3(0, 0.15, 0), Color(0.88, 0.76, 0.55), {"rot": Vector3(0, 0, 14)})
	k.solid_box(Vector3(0.2, 1.5, 0.04))
	k.grip_a(Vector3(0, -0.3, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.62, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.2, 0.7, 0.028), Vector3(0, 0.36, 0), Shelf.WOOD)
	k.piece(Vector3(0.2, 0.6, 0.028), Vector3(0, -0.36, 0), Shelf.WOOD)
	k.piece(Vector3(0.06, 0.2, 0.02), Vector3(0.05, 0, 0), Color(0.88, 0.76, 0.55))
