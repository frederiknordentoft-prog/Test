extends RefCounted
const BITE := 0.75
const SHOVE := 0.9
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Frysedør", "kg": 5.0, "greb": "SHIELD", "faeste": "NONE", "slag": 3, "kast_ms": 10.3, "traek": "SHIELD+SLIDE", "pris_kr": 495}
const Fridge := preload("res://props/fridge/build.gd")

static func build(k: PropKit) -> void:
	k.box(Vector3(0.62, 0.48, 0.05), Vector3.ZERO, Fridge.WHITE, {"bevel": 0.018, "rough": 0.3})
	k.box(Vector3(0.56, 0.42, 0.02), Vector3(0, 0, -0.026), Fridge.DARK)
	k.box(Vector3(0.5, 0.36, 0.02), Vector3(0, 0, -0.03), Fridge.SIDE)
	for y: float in [-0.1, 0.1]:
		k.rod(Vector3(-0.24, y, 0.02), Vector3(-0.24, y, 0.07), 0.012, Fridge.STEEL, {"rough": 0.755})
	k.rod(Vector3(-0.24, -0.13, 0.07), Vector3(-0.24, 0.13, 0.07), 0.018, Fridge.STEEL, {"metal": 0.5, "rough": 0.305})
	for i in 3:
		k.box(Vector3(0.24, 0.024, 0.008), Vector3(0.08, 0, 0.026), Fridge.ICE, {"rot": Vector3(0, 0, 60 * i), "bevel": 0.002})
	k.wear()
	k.box(Vector3(0.3, 0.02, 0.008), Vector3(0.1, 0.08, 0.026), Fridge.DARK, {"rot": Vector3(0, 0, -34), "bevel": 0.001})
	k.box(Vector3(0.14, 0.1, 0.03), Vector3(0.25, 0.2, 0.012), Fridge.STEEL, {"rot": Vector3(20, -12, 30)})
	k.solid_box(Vector3(0.62, 0.48, 0.06))
	k.grip_a(Vector3(-0.31, -0.02, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.31, -0.02, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.2, 0.22, 0.03), Vector3(-0.2 + 0.2 * (i % 3), -0.12 + 0.24 * (i / 3), 0), Fridge.WHITE if i % 2 else Fridge.SIDE, {"rot": Vector3(0, 0, 8 * i - 20)})
	k.piece(Vector3(0.035, 0.26, 0.035), Vector3(-0.24, 0, 0.06), Fridge.STEEL)
