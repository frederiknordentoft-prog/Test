extends RefCounted
const BITE := 1.3
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"baseball_bat_handle"]
const WOOD := Color(0.84, 0.58, 0.3)
const RAW := Color(0.96, 0.86, 0.66)
const TAPE := Color(0.1, 0.1, 0.12)
const RED := Color(0.82, 0.1, 0.08)
const MARK := -0.65
const WALL := -0.07                              ## the face of the wall it hangs on

## The knob down, as it hangs. A thin taped handle that swells into a barrel twice and a half as thick.
static func build(k: PropKit) -> void:
	handle(k, 0.0)
	k.cyl(0.0185, 0.16, Vector3(0, -0.02, 0), WOOD, {"top": 0.026, "rough": 0.45})
	k.cyl(0.026, 0.14, Vector3(0, 0.13, 0), WOOD, {"top": 0.039, "rough": 0.45})
	k.cyl(0.039, 0.22, Vector3(0, 0.31, 0), WOOD, {"top": 0.044, "rough": 0.45})
	k.ball(0.044, Vector3(0, 0.42, 0), WOOD, {"squash": Vector3(1, 0.75, 1), "rough": 0.45})
	k.cyl(0.0415, 0.03, Vector3(0, 0.22, 0), RED)
	k.cyl(0.0425, 0.012, Vector3(0, 0.255, 0), RED)
	# the maker's mark, turned so it is seen both as it hangs and as it lies
	k.ball(0.032, Vector3(0, 0.33, 0.026).rotated(Vector3.UP, MARK), TAPE, {"squash": Vector3(0.8, 1.8, 0.62), "rot": Vector3(0, rad_to_deg(MARK), 0)})
	k.box(Vector3(0.022, 0.06, 0.012), Vector3(0, 0.33, 0.045).rotated(Vector3.UP, MARK), RED, {"rough": 0.6, "rot": Vector3(0, rad_to_deg(MARK), 0), "bevel": 0.003})
	k.wear()
	for c: Array in [[0.39, 25.0, -75.0], [0.26, -20.0, -5.0], [0.3, 16.0, -95.0]]:
		k.box(Vector3(0.05, 0.03, 0.05), Vector3(0, c[0], 0) + Vector3(0, 0, 0.024).rotated(Vector3.UP, deg_to_rad(c[2])), RAW, {"rot": Vector3(0, c[2], c[1])})
	for c: Array in [[-0.09, 0.05, 0.012, 0.022], [0.05, 0.19, 0.022, 0.034]]:       # split along the grain
		k.rod(Vector3(0.006, c[0], c[2]).rotated(Vector3.UP, MARK), Vector3(-0.008, c[1], c[3]).rotated(Vector3.UP, MARK), 0.0105, Color(0.25, 0.13, 0.05))
	k.mount()
	k.box(Vector3(0.15, 0.62, 0.02), Vector3(0, 0, WALL + 0.01), RED.darkened(0.35), {"bevel": 0.008})
	for y: float in [0.1, -0.22]:
		k.box(Vector3(0.11, 0.03, 0.03), Vector3(0, y, WALL + 0.025), TAPE, {"rough": 0.7})
		for s: float in [1.0, -1.0]:
			k.rod(Vector3(0.045 * s, y, WALL + 0.04), Vector3(0.045 * s, y, 0.03), 0.011, TAPE)
			k.ball(0.014, Vector3(0.045 * s, y, 0.03), Color(0.75, 0.76, 0.78))
	k.torn()
	k.hole(0.1, Vector3(0.02, 0.22, WALL + 0.002), 5)
	k.hole(0.12, Vector3(-0.01, -0.2, WALL + 0.002), 9)
	k.box(Vector3(0.15, 0.62, 0.02), Vector3(-0.07, 0.0, WALL + 0.02), RED.darkened(0.35), {"rot": Vector3(0, 0, 24), "bevel": 0.008})
	k.box(Vector3(0.11, 0.03, 0.03), Vector3(-0.11, 0.1, WALL + 0.045), TAPE, {"rot": Vector3(0, 0, 24)})
	k.solid_cyl(0.044, 0.32, Vector3(0, 0.29, 0))
	k.solid_cyl(0.024, 0.58, Vector3(0, -0.16, 0))
	k.center_of_mass(Vector3(0, 0.12, 0))
	k.grip_a(Vector3(0, -0.13, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.38, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, -0.25, 0))

## Knob, tape and the thin end, `up` higher.
static func handle(k: PropKit, up: float) -> void:
	k.ball(0.034, Vector3(0, -0.438 + up, 0), WOOD, {"squash": Vector3(1, 0.5, 1), "rough": 0.45})
	k.cyl(0.027, 0.025, Vector3(0, -0.42 + up, 0), WOOD, {"top": 0.018})
	k.cyl(0.019, 0.32, Vector3(0, -0.25 + up, 0), TAPE, {"rough": 0.95})
	for i in 4:
		k.cyl(0.0215, 0.022, Vector3(0, -0.37 + 0.075 * i + up, 0), TAPE.lightened(0.18), {"rot": Vector3(0, 0, 14), "rough": 0.95})
	k.cyl(0.021, 0.022, Vector3(0, -0.095 + up, 0), RED)

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.078, 0.26, 0.078), Vector3(0, 0.3, 0), WOOD, {"rough": 0.45})
	k.piece(Vector3(0.05, 0.18, 0.04), Vector3(0.03, 0.08, 0), WOOD, {"rot": Vector3(0, 0, 12)})
	k.piece(Vector3(0.03, 0.16, 0.03), Vector3(-0.03, 0.06, 0.01), RAW, {"rot": Vector3(0, 0, -9)})
	k.piece(Vector3(0.02, 0.12, 0.024), Vector3(0.0, -0.03, 0.03), RAW, {"rot": Vector3(0, 0, 30)})
	k.piece(Vector3(0.05, 0.03, 0.05), Vector3(-0.05, 0.2, 0.03), RED)
