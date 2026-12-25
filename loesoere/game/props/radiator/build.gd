extends RefCounted
const MAT := Defs.Mat.METAL
const WHITE := Color(0.95, 0.93, 0.87)
const GAP := Color(0.2, 0.19, 0.18)
const BRASS := Color(0.8, 0.58, 0.28)
const RED := Color(0.85, 0.1, 0.06)
const RUST := Color(0.55, 0.26, 0.11)
const COPPER := Color(0.78, 0.4, 0.22)
const WALL := -0.1                      ## the face of the wall it hangs on
const N := 9                            ## ribs
const STEP := 0.07
const H := 0.7

## An old one with ribs, the thermostat at the top of its right side.
static func build(k: PropKit) -> void:
	for i in N:
		rib(k, Vector3(STEP * (i - (N - 1) * 0.5), 0, 0))
	for y: float in [0.26, -0.26]:
		k.rod(Vector3(-0.305, y, 0), Vector3(0.305, y, 0), 0.026, WHITE.darkened(0.25))
		k.cyl(0.03, 0.02, Vector3(-0.32, y, 0), BRASS, {"rot": Vector3(0, 0, 90), "metal": 0.5, "rough": 0.35})
	k.box(Vector3(0.56, 0.54, 0.02), Vector3(0, 0, 0), GAP)
	# valve and thermostat
	k.rod(Vector3(0.3, 0.26, 0), Vector3(0.36, 0.26, 0), 0.02, BRASS, {"metal": 0.5, "rough": 0.35})
	k.ball(0.027, Vector3(0.365, 0.26, 0), BRASS, {"metal": 0.5, "rough": 0.35})
	k.cyl(0.035, 0.05, Vector3(0.365, 0.305, 0.0), Color(0.98, 0.98, 0.97), {"top": 0.04})
	k.cyl(0.042, 0.022, Vector3(0.365, 0.338, 0.0), RED)
	k.cyl(0.036, 0.024, Vector3(0.365, 0.358, 0.0), Color(0.98, 0.98, 0.97), {"top": 0.03})
	k.wear()
	for i in 4:       # the enamel is off: rust, and a split that runs with it
		var x: float = STEP * [-2, 0, 1, 3][i]
		for s: float in [1.0, -1.0]:
			k.cyl(0.0285, [0.16, 0.1, 0.2, 0.12][i], Vector3(x, [0.09, -0.12, 0.03, -0.05][i], 0.042 * s), RUST, {"sides": 10})
		k.rod(Vector3(x, 0.297, -0.03 + 0.02 * i), Vector3(x, 0.297, 0.02 + 0.01 * i), 0.0345, RUST)
	for i in 3:
		k.box(Vector3(0.02, 0.13, 0.02), Vector3(0.06 + 0.012 * (i % 2), 0.15 - 0.1 * i, 0.066), GAP, {"rot": Vector3(0, 0, 16 if i % 2 == 0 else -18)})
	k.mount()
	var steel := Color(0.4, 0.41, 0.43)
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.06, 0.12, 0.014), Vector3(0.21 * s, 0.2, WALL + 0.008), steel, {"metal": 0.5})
		k.box(Vector3(0.03, 0.03, 0.1), Vector3(0.21 * s, 0.17, WALL + 0.05), steel, {"metal": 0.5})
		k.box(Vector3(0.06, 0.12, 0.014), Vector3(0.21 * s, -0.17, WALL + 0.008), steel, {"metal": 0.5})
	var way: Array[Vector3] = [Vector3(0.41, 0.26, 0), Vector3(0.44, 0.26, -0.03), Vector3(0.44, 0.24, -0.07), Vector3(0.44, -0.46, -0.07)]
	for i in 3:
		k.rod(way[i], way[i + 1], 0.013, COPPER, {"metal": 0.5, "rough": 0.35})
	k.cyl(0.024, 0.03, Vector3(0.405, 0.26, 0), BRASS, {"rot": Vector3(0, 0, 90), "metal": 0.5})
	for y: float in [0.0, -0.3]:
		k.box(Vector3(0.05, 0.026, 0.04), Vector3(0.44, y, WALL + 0.018), steel, {"metal": 0.5})
	k.solid_box(Vector3(0.63, H - 0.02, 0.14))
	k.solid_cyl(0.04, 0.13, Vector3(0.365, 0.31, 0))
	# low on its sides, so the top with the thermostat goes first
	k.grip_a(Vector3(-0.32, -0.3, 0), Vector3(0, -0.5, -0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.32, -0.3, 0), Vector3(0, -0.5, -0.866), Vector3(-1, 0, 0))

static func rib(k: PropKit, at: Vector3) -> void:
	for s: float in [1.0, -1.0]:
		k.cyl(0.026, H - 0.12, at + Vector3(0, 0, 0.042 * s), WHITE, {"rough": 0.4, "sides": 10})
		k.rod(at + Vector3(0, s * 0.295, -0.042), at + Vector3(0, s * 0.295, 0.042), 0.032, WHITE, {"rough": 0.4})
		for t: float in [1.0, -1.0]:
			k.ball(0.032, at + Vector3(0, 0.295 * t, 0.042 * s), WHITE, {"rough": 0.4})

static func build_broken(k: PropKit) -> void:
	for i in 7:
		k.piece(Vector3(0.055, 0.52 + 0.03 * (i % 2), 0.11), Vector3(-0.3 + 0.1 * i, 0.02 * (i % 3), 0.03 * (i % 2)), WHITE, {"rot": Vector3(-80, 9 * (i - 3), 6 * (i % 3)), "rough": 0.4})
	k.piece(Vector3(0.3, 0.04, 0.04), Vector3(-0.1, 0.1, 0.12), BRASS, {"rot": Vector3(0, 20, 0), "metal": 0.5, "rough": 0.35})
	k.piece(Vector3(0.07, 0.06, 0.07), Vector3(0.36, 0.05, 0.25), RED)
	k.piece(Vector3(0.06, 0.05, 0.06), Vector3(0.42, 0.05, 0.18), Color(0.98, 0.98, 0.97), {"rot": Vector3(0, 30, 0)})
