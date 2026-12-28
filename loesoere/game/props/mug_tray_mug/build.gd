extends RefCounted
const BITE := 0.95
const SHOVE := 1.1
const MAT := Defs.Mat.CERAMIC
const DATA := {"navn": "Krus", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 1, "kast_ms": 14.0, "traek": "HOT+SHATTER", "pris_kr": 45}
const Tray := preload("res://props/mug_tray/build.gd")

static func build(k: PropKit) -> void:
	Tray.mug(k, Vector3.ZERO, Tray.MUGS[0], 0.0)
	k.box(Vector3(0.04, 0.035, 0.008), Vector3(0, 0, 0.037), Tray.WHITE, {"bevel": 0.003})
	k.solid_cyl(0.044, 0.095)
	k.grip_a(Vector3(0.076, 0, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for i in 6:
		k.piece(Vector3(0.045, 0.05, 0.01), Vector3(0.03 * (i % 3 - 1), 0.03 * (i / 3), 0.02 * (i % 2)), Tray.MUGS[0] if i % 3 else Tray.WHITE, {"rot": Vector3(-65, 60 * i, 0), "rough": 0.3})
