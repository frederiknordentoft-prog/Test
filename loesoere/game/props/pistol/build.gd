extends RefCounted
const BITE := 0.9                     ## as a club; what comes out of it says itself how hard it is, see GUN
const MAT := Defs.Mat.METAL
const STEEL := Color(0.84, 0.86, 0.9)
const DARK := Color(0.1, 0.11, 0.13)
const RED := Color(0.88, 0.1, 0.08)
const EDGE := Color(1.0, 0.55, 0.05)

## Lies on its side as it does on a counter, the barrel to +X and the grip towards whoever looks. Half as big again as a real one: it is
## seen from fourteen metres.
static func build(k: PropKit) -> void:
	k.box(Vector3(0.27, 0.046, 0.04), Vector3(0.02, 0, -0.02), DARK, {"bevel": 0.006})
	k.box(Vector3(0.085, 0.05, 0.17), Vector3(-0.09, 0, 0.08), DARK, {"rot": Vector3(0, 12, 0), "bevel": 0.012})
	k.box(Vector3(0.074, 0.062, 0.135), Vector3(-0.092, 0, 0.082), RED, {"rot": Vector3(0, 12, 0), "bevel": 0.008, "rough": 0.6})
	k.box(Vector3(0.09, 0.054, 0.018), Vector3(-0.108, 0, 0.168), STEEL, {"rot": Vector3(0, 12, 0), "metal": 0.4})
	k.rod(Vector3(-0.045, 0, 0.055), Vector3(0.035, 0, 0.055), 0.008, DARK)
	k.rod(Vector3(0.035, 0, 0.055), Vector3(0.045, 0, 0.0), 0.008, DARK)
	k.rod(Vector3(-0.005, 0, 0.0), Vector3(-0.015, 0, 0.04), 0.007, EDGE)
	k.rod(Vector3(0.1, 0, -0.066), Vector3(0.205, 0, -0.066), 0.017, DARK)
	k.slide()
	k.box(Vector3(0.33, 0.056, 0.062), Vector3(0.03, 0, -0.066), STEEL, {"bevel": 0.008, "metal": 0.45, "rough": 0.32})
	k.box(Vector3(0.15, 0.062, 0.02), Vector3(0.095, 0, -0.072), EDGE, {"bevel": 0.002})
	for i in 4:
		k.box(Vector3(0.007, 0.06, 0.05), Vector3(-0.115 + 0.015 * i, 0, -0.066), DARK)
	k.box(Vector3(0.02, 0.014, 0.016), Vector3(0.18, 0, -0.103), EDGE)
	k.box(Vector3(0.018, 0.034, 0.014), Vector3(-0.12, 0, -0.102), DARK)
	k.main()
	k.nozzle(Vector3(0.205, 0, -0.066), Vector3(1, 0, 0))
	k.wear()
	k.box(Vector3(0.09, 0.062, 0.02), Vector3(0.06, 0, -0.05), Color(0.05, 0.05, 0.06), {"rot": Vector3(0, 24, 0)})
	k.solid_box(Vector3(0.34, 0.056, 0.1), Vector3(0.03, 0, -0.05))
	k.solid_box(Vector3(0.09, 0.056, 0.17), Vector3(-0.09, 0, 0.085), Vector3(0, 12, 0))
	k.center_of_mass(Vector3(-0.02, 0, 0))
	k.grip_a(Vector3(-0.088, 0, 0.065), Vector3(-0.2, 0, -1), Vector3(0, -1, 0))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.16, 0.05, 0.06), Vector3(0.1, 0, -0.05), STEEL, {"metal": 0.45})
	k.piece(Vector3(0.12, 0.05, 0.06), Vector3(-0.08, 0, -0.06), STEEL, {"metal": 0.45})
	k.piece(Vector3(0.08, 0.05, 0.1), Vector3(-0.09, 0, 0.07), RED)
	k.piece(Vector3(0.07, 0.04, 0.05), Vector3(0.03, 0, 0.04), DARK)
