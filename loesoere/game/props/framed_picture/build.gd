extends RefCounted
const BITE := 0.75
const SHOVE := 0.9
const MAT := Defs.Mat.GLASS
const GOLD := Color(0.72, 0.52, 0.2)
const BACK := Color(0.5, 0.38, 0.26)
const WALL := -0.04                    ## the face of the wall it hangs on
const W := 0.6
const H := 0.8

static func build(k: PropKit) -> void:
	k.box(Vector3(W - 0.06, H - 0.06, 0.008), Vector3(0, 0, -0.008), BACK, {"bevel": 0.002})
	k.box(Vector3(W - 0.08, H - 0.08, 0.006), Vector3(0, 0, 0.0), Color(0.93, 0.91, 0.85), {"bevel": 0.001})
	# a red sun over the sea
	k.box(Vector3(0.38, 0.32, 0.004), Vector3(0, 0.12, 0.004), Color(0.95, 0.66, 0.36), {"bevel": 0.001})
	k.box(Vector3(0.38, 0.24, 0.004), Vector3(0, -0.16, 0.004), Color(0.1, 0.27, 0.42), {"bevel": 0.001})
	k.cyl(0.075, 0.005, Vector3(0.05, 0.08, 0.006), Color(0.85, 0.2, 0.12), {"rot": Vector3(90, 0, 0)})
	for i in 3:
		k.box(Vector3(0.16 - 0.03 * i, 0.012, 0.004), Vector3(0.04 - 0.02 * i, -0.08 - 0.05 * i, 0.006), Color(0.93, 0.5, 0.3), {"bevel": 0.001})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.05, H, 0.036), Vector3(s * (W - 0.05) * 0.5, 0, 0), GOLD, {"metal": 0.35, "rough": 0.45, "bevel": 0.01})
		k.box(Vector3(W, 0.05, 0.036), Vector3(0, s * (H - 0.05) * 0.5, 0), GOLD, {"metal": 0.35, "rough": 0.45, "bevel": 0.01})
	k.wear()
	k.box(Vector3(0.5, 0.005, 0.003), Vector3(0, 0.05, 0.012), Color.WHITE, {"rot": Vector3(0, 0, 40), "bevel": 0.001})
	k.mount()
	k.box(Vector3(0.03, 0.05, 0.02), Vector3(0, 0.32, WALL + 0.01), Color(0.6, 0.6, 0.62), {"metal": 0.8})
	k.solid_box(Vector3(W, H, 0.04))
	k.grip_a(Vector3(-W * 0.5, -0.05, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, -0.05, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.05, H * 0.85, 0.036), Vector3(s * 0.27, 0, 0), GOLD, {"metal": 0.35})
		k.piece(Vector3(W * 0.8, 0.05, 0.036), Vector3(0, s * 0.37, 0), GOLD, {"metal": 0.35})
	k.piece(Vector3(0.4, 0.3, 0.008), Vector3(0, 0.14, 0), Color(0.95, 0.66, 0.36))
	k.piece(Vector3(0.36, 0.28, 0.008), Vector3(0.02, -0.17, 0), Color(0.1, 0.27, 0.42))
	for i in 8:
		k.piece(Vector3(0.1 + 0.03 * (i % 3), 0.07 + 0.02 * (i % 2), 0.004), Vector3(-0.2 + 0.055 * i, 0.12 * (i % 3) - 0.12, 0.02), Color(0.8, 0.9, 0.95), {"rot": Vector3(0, 0, 37 * i), "rough": 0.05})
