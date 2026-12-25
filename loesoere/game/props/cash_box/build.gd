extends RefCounted
const BITE := 1.1
const MAT := Defs.Mat.METAL
const GREEN := Color(0.05, 0.34, 0.2)
const STEEL := Color(0.75, 0.77, 0.79)
const GOLD := Color(1.0, 0.72, 0.1)
const SILVER := Color(0.86, 0.87, 0.9)
const TRAY := Color(0.1, 0.1, 0.11)
const NOTES: Array[Color] = [Color(0.95, 0.45, 0.2), Color(0.55, 0.8, 0.5), Color(0.75, 0.5, 0.8)]
const W := 0.32
const D := 0.24
const LOW := -0.15                      ## its bottom; the open lid makes it as high as it is

## Open, with the lid leaning back: coins in their wells behind, notes in front. The lock in the front.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, 0.02, D), Vector3(0, LOW + 0.01, 0), GREEN, {"rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.014, 0.1, D), Vector3(s * (W - 0.014) * 0.5, LOW + 0.05, 0), GREEN, {"rough": 0.4})
		k.box(Vector3(W, 0.1, 0.014), Vector3(0, LOW + 0.05, s * (D - 0.014) * 0.5), GREEN, {"rough": 0.4})
	k.box(Vector3(W - 0.03, 0.02, D - 0.03), Vector3(0, LOW + 0.045, 0), TRAY)
	k.box(Vector3(W - 0.03, 0.045, 0.012), Vector3(0, LOW + 0.07, -0.012), TRAY)
	for i in 3:
		k.box(Vector3(0.01, 0.04, 0.1), Vector3(-0.07 + 0.07 * i, LOW + 0.068, -0.06), TRAY)
		k.box(Vector3(0.01, 0.035, 0.1), Vector3(-0.048 + 0.096 * i if i < 2 else 0.14, LOW + 0.065, 0.05), TRAY)
	# coins, standing in piles and lying loose on top
	for i in 4:
		var c := [GOLD, SILVER, GOLD, Color(0.8, 0.4, 0.2)][i] as Color
		for j in 2:      # every other coin darker and a little out of line, the top one bright
			var many := 4 + (i * 2 + j * 3) % 3
			for n in many:
				var at := Vector3(-0.109 + 0.071 * i + 0.01 * j + 0.002 * sin(n * 2.3 + i), LOW + 0.061 + 0.012 * n, -0.087 + 0.049 * j)
				k.cyl(0.025, 0.012, at, c if (many - n) % 2 == 1 else c.darkened(0.45), {"metal": 0.25, "rough": 0.35, "sides": 16})
	for i in 3:
		var at := Vector3(-0.097 + 0.097 * i, LOW + 0.08, 0.05)
		var turn := Vector3(3, 5 * (i - 1), 0)
		k.box(Vector3(0.088, 0.036, 0.096), at, NOTES[i], {"rot": turn, "bevel": 0.004})
		k.box(Vector3(0.07, 0.038, 0.078), at, NOTES[i].lightened(0.55), {"rot": turn, "bevel": 0.004})      # a note: a frame, and a head in the middle
		k.cyl(0.021, 0.041, at, NOTES[i].darkened(0.45), {"rot": turn, "sides": 14})
	for i in 2:      # loose ones, where two bundles meet
		k.cyl(0.024, 0.01, Vector3(-0.048 + 0.1 * i, LOW + 0.106, 0.078 - 0.05 * i), GOLD, {"metal": 0.25, "rough": 0.35, "rot": Vector3(10, 0, 12), "sides": 14})
	# the lock and its key
	k.cyl(0.024, 0.014, Vector3(0, LOW + 0.055, D * 0.5 + 0.004), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.6, "rough": 0.3, "sides": 14})
	k.box(Vector3(0.014, 0.03, 0.03), Vector3(0, LOW + 0.055, D * 0.5 + 0.022), GOLD.darkened(0.15), {"metal": 0.4})
	# the lid
	lid(k, Transform3D(Basis(Vector3.RIGHT, deg_to_rad(-14.0)), Vector3(0, LOW + 0.1, -D * 0.5 + 0.005)))
	k.wear()
	k.box(Vector3(0.09, 0.05, 0.02), Vector3(0.1, LOW + 0.075, D * 0.5), TRAY, {"rot": Vector3(18, 0, 18)})
	k.box(Vector3(0.11, 0.02, 0.012), Vector3(-0.08, LOW + 0.05, D * 0.5 - 0.002), STEEL, {"rot": Vector3(0, 0, 28)})
	k.box(Vector3(0.12, 0.04, 0.046), Vector3(-0.1, LOW + 0.33, -D * 0.5 - 0.062), GREEN.darkened(0.5), {"rot": Vector3(-14, 0, 24)})
	for i in 3:
		k.box(Vector3(0.13 - 0.035 * i, 0.016, 0.012), Vector3(0.02 + 0.045 * i, LOW + 0.23 - 0.025 * i, -D * 0.5 - 0.032 + 0.006 * i), STEEL, {"rot": Vector3(-14, 0, 48 - 5 * i)})
	k.solid_box(Vector3(W, 0.11, D), Vector3(0, LOW + 0.055, 0))
	k.solid_box(Vector3(W, 0.22, 0.04), Vector3(0, LOW + 0.2, -D * 0.5 - 0.02), Vector3(-14, 0, 0))
	k.center_of_mass(Vector3(0, LOW + 0.07, 0))
	k.grip_a(Vector3(-W * 0.5, LOW + 0.05, 0.0), Vector3(0, 1, 0), Vector3(1, 0, 0))

## Its hinge in the origin, standing up along +Y, its inside to +Z.
static func lid(k: PropKit, at: Transform3D) -> void:
	var tilt := at.basis.get_euler() * 180.0 / PI
	k.box(Vector3(W, D, 0.014), at * Vector3(0, D * 0.5, -0.022), GREEN, {"rot": tilt, "rough": 0.4})
	k.box(Vector3(W - 0.05, D - 0.05, 0.012), at * Vector3(0, D * 0.5, -0.013), GREEN.darkened(0.35), {"rot": tilt})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.014, D, 0.035), at * Vector3(s * (W - 0.014) * 0.5, D * 0.5, -0.01), GREEN, {"rot": tilt, "rough": 0.4})
	k.box(Vector3(W, 0.014, 0.035), at * Vector3(0, D - 0.007, -0.01), GREEN, {"rot": tilt, "rough": 0.4})
	k.box(Vector3(0.05, 0.03, 0.02), at * Vector3(0, D - 0.02, 0.002), STEEL, {"rot": tilt, "metal": 0.6, "rough": 0.35})      # a box and a round thing never share a material, see _put
	for s: float in [1.0, -1.0]:
		k.rod(at * Vector3(0.05 * s, D * 0.5, -0.025), at * Vector3(0.05 * s, D * 0.5, -0.06), 0.011, STEEL, {"metal": 0.6, "rough": 0.3})
	k.rod(at * Vector3(-0.055, D * 0.5, -0.06), at * Vector3(0.055, D * 0.5, -0.06), 0.013, TRAY, {"rough": 0.5})

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(W, D * 0.9, 0.014), Vector3(0.05, 0, -0.17), GREEN, {"rot": Vector3(-62, 14, 6), "rough": 0.4})
	k.piece(Vector3(W * 0.8, 0.016, D * 0.8), Vector3(-0.03, -0.1, 0.05), GREEN.darkened(0.2), {"rot": Vector3(0, -12, 5)})
	k.piece(Vector3(W * 0.9, 0.09, 0.014), Vector3(0.02, -0.06, 0.21), GREEN, {"rot": Vector3(-50, -6, 0), "rough": 0.4})
	k.piece(Vector3(0.014, 0.09, D * 0.9), Vector3(-0.23, -0.06, 0.02), GREEN, {"rot": Vector3(0, 10, 50), "rough": 0.4})
	for i in 3:
		k.piece(Vector3(0.09, 0.012, 0.06), Vector3(-0.11 + 0.12 * i, 0.0 + 0.01 * i, 0.09 - 0.04 * i), NOTES[i], {"rot": Vector3(8, 35 * i, 6)})
	for i in 9:
		k.piece(Vector3(0.036, 0.012, 0.036), Vector3(0.055 * (i - 4), 0.02, 0.07 * (i % 4) - 0.08), [GOLD, GOLD, SILVER][i % 3], {"rot": Vector3(12, 40 * i, 9), "metal": 0.25, "rough": 0.35})
