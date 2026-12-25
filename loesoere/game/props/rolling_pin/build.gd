extends RefCounted
const BITE := 1.2
const MAT := Defs.Mat.WOOD
const BEECH := Color(0.9, 0.7, 0.43)
const RED := Color(0.76, 0.12, 0.08)
const STEEL := Color(0.75, 0.76, 0.78)
const RAW := Color(0.98, 0.88, 0.68)

## Lies along X, as on the table. He has it by the handle at -X.
static func build(k: PropKit) -> void:
	var on := {"rot": Vector3(0, 0, 90), "rough": 0.55}
	k.cyl(0.045, 0.27, Vector3.ZERO, BEECH, on)
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(s * 0.134, 0, 0), Vector3(s * 0.148, 0, 0), 0.045, BEECH.darkened(0.2), {"top": 0.036, "rough": 0.55})
		k.rod(Vector3(s * 0.146, 0, 0), Vector3(s * 0.168, 0, 0), 0.013, STEEL, {"metal": 0.8, "rough": 0.3})
		k.rod(Vector3(s * 0.162, 0, 0), Vector3(s * 0.182, 0, 0), 0.023, RED, {"top": 0.017, "rough": 0.35})
		k.rod(Vector3(s * 0.18, 0, 0), Vector3(s * 0.225, 0, 0), 0.016, RED, {"top": 0.023, "rough": 0.35})
		k.rod(Vector3(s * 0.223, 0, 0), Vector3(s * 0.262, 0, 0), 0.023, RED, {"top": 0.018, "rough": 0.35})
		k.ball(0.0185, Vector3(s * 0.262, 0, 0), RED, {"rough": 0.35})
		# a burnt groove near each end
		k.cyl(0.0457, 0.02, Vector3(s * 0.108, 0, 0), BEECH.darkened(0.5), on)
	k.wear()
	k.box(Vector3(0.12, 0.014, 0.02), Vector3(0.02, 0.04, 0.016), Color(0.3, 0.17, 0.08), {"rot": Vector3(25, 24, 0), "rough": 0.74})
	k.box(Vector3(0.05, 0.03, 0.04), Vector3(0.115, 0.033, 0.01), Color(0.42, 0.25, 0.12), {"rot": Vector3(20, 30, 12), "rough": 0.74})
	k.box(Vector3(0.07, 0.014, 0.02), Vector3(-0.09, 0.041, -0.004), Color(0.3, 0.17, 0.08), {"rot": Vector3(0, -34, 0), "rough": 0.74})
	k.solid_cyl(0.046, 0.3, Vector3.ZERO, Vector3(0, 0, 90))
	k.solid_cyl(0.022, 0.56, Vector3.ZERO, Vector3(0, 0, 90))
	k.grip_a(Vector3(-0.215, 0, 0), Vector3(1, 0, 0), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.13, 0.065, 0.065), Vector3(-0.075, 0, 0), BEECH, {"rot": Vector3(20, 10, 0)})
	k.piece(Vector3(0.11, 0.06, 0.04), Vector3(0.07, 0.01, 0.015), BEECH, {"rot": Vector3(0, -14, 5)})
	k.piece(Vector3(0.12, 0.04, 0.03), Vector3(0.075, -0.01, -0.03), RAW, {"rot": Vector3(0, 12, 0)})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.105, 0.04, 0.04), Vector3(s * 0.22, 0, 0.02 * s), RED, {"rot": Vector3(0, 18 * s, 0), "rough": 0.35})
	for i in 3:
		k.piece(Vector3(0.06, 0.012, 0.014), Vector3(0.03 * (i - 1), 0.03, 0.04 * (i - 1)), BEECH.lightened(0.3), {"rot": Vector3(0, 50 * i, 0)})
