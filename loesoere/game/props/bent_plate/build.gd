extends RefCounted
const BITE := 0.9
const SHOVE := 1.1
const MAT := Defs.Mat.METAL
const DATA := {"navn": "Bøjet plade", "kg": 2.0, "greb": "ONE_HAND", "faeste": "NONE", "slag": 3, "kast_ms": 12.5, "traek": "DISARM+SLIDE", "pris_kr": 30}
const TIN := Color(0.6, 0.62, 0.64)

static func build(k: PropKit) -> void:
	k.box(Vector3(0.3, 0.26, 0.018), Vector3(0, -0.1, 0), TIN, {"metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.3, 0.26, 0.018), Vector3(0.01, 0.13, 0.05), TIN.lightened(0.1), {"rot": Vector3(26, 0, 0), "metal": 0.7, "rough": 0.4})
	k.box(Vector3(0.12, 0.1, 0.018), Vector3(0.12, 0.27, 0.12), TIN.darkened(0.2), {"rot": Vector3(40, 0, 30), "metal": 0.7})
	k.wear()
	k.box(Vector3(0.24, 0.02, 0.026), Vector3(0, -0.06, 0.004), Color(0.4, 0.26, 0.18), {"rot": Vector3(0, 0, -28)})
	k.solid_box(Vector3(0.3, 0.26, 0.04), Vector3(0, -0.1, 0))
	k.solid_box(Vector3(0.3, 0.26, 0.04), Vector3(0, 0.13, 0.05), Vector3(26, 0, 0))
	k.grip_a(Vector3(0, -0.2, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	for i in 5:
		k.piece(Vector3(0.12, 0.1, 0.018), Vector3(0.1 * (i % 3 - 1), -0.12 + 0.2 * (i / 3), 0.03 * (i % 2)), TIN.darkened(0.1 * (i % 3)), {"metal": 0.7})
