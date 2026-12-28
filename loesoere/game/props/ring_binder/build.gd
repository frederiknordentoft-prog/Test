extends RefCounted
const BITE := 0.3
const SHOVE := 0.9
const MAT := Defs.Mat.PAPER
const COVER := Color(0.02, 0.5, 0.24)
const PAPER := Color(0.96, 0.95, 0.91)
const STEEL := Color(0.75, 0.76, 0.79)
const DARK := Color(0.08, 0.09, 0.09)
const TABS: Array[Color] = [Color(0.9, 0.15, 0.1), Color(0.95, 0.5, 0.05), Color(0.7, 0.1, 0.45), Color(0.1, 0.65, 0.8)]
const W := 0.1                         ## over the spine
const H := 0.34
const D := 0.3

## Stands on its edge, the spine with the label and the finger hole to +Z.
static func build(k: PropKit) -> void:
	k.box(Vector3(W, H, 0.014), Vector3(0, 0, D * 0.5 - 0.007), COVER, {"bevel": 0.004})
	for s: float in [1.0, -1.0]:
		k.box(Vector3(0.011, H, D - 0.004), Vector3(s * (W * 0.5 - 0.0055), 0, -0.002), COVER, {"bevel": 0.004})
		k.rod(Vector3(s * (W * 0.5 - 0.004), -H * 0.5 + 0.002, D * 0.5 - 0.006), Vector3(s * (W * 0.5 - 0.004), H * 0.5 - 0.002, D * 0.5 - 0.006), 0.0085, COVER.darkened(0.35))
		k.box(Vector3(W, 0.014, 0.022), Vector3(0, s * (H * 0.5 - 0.005), D * 0.5 - 0.008), STEEL, {"bevel": 0.003, "metal": 0.2})
	# the label and the hole for a finger
	k.box(Vector3(0.076, 0.15, 0.006), Vector3(0, 0.07, D * 0.5 + 0.001), PAPER, {"bevel": 0.001})
	k.box(Vector3(0.056, 0.024, 0.004), Vector3(0, 0.115, D * 0.5 + 0.004), TABS[0], {"bevel": 0.001})
	for i in 2:
		k.box(Vector3(0.052, 0.012, 0.004), Vector3(0, 0.075 - 0.032 * i, D * 0.5 + 0.004), DARK, {"bevel": 0.001})
	k.ring(0.034, 0.014, Vector3(0, -0.085, D * 0.5 + 0.001), STEEL, {"rot": Vector3(90, 0, 0), "metal": 0.2, "rough": 0.3})
	k.cyl(0.024, 0.006, Vector3(0, -0.085, D * 0.5 - 0.001), DARK, {"rot": Vector3(90, 0, 0), "rough": 0.9})
	# the paper, a few sheets not quite in line, and the dividers
	k.box(Vector3(0.056, H - 0.05, D - 0.06), Vector3(-0.012, -0.01, -0.012), PAPER, {"bevel": 0.002})
	for i in 3:
		k.box(Vector3(0.004, H - 0.05, D - 0.055), Vector3(-0.034 + 0.018 * i, -0.004 + 0.003 * i, -0.012), PAPER.darkened(0.25), {"bevel": 0.001})
	for i in 4:
		k.box(Vector3(0.011, 0.03, 0.045), Vector3(-0.034 + 0.015 * i, H * 0.5 - 0.022, 0.05 - 0.055 * i), TABS[i], {"bevel": 0.002})
	# the two rings, seen from above beside the paper
	for y: float in [0.05, -0.05]:
		k.rod(Vector3(0.028, y, D * 0.5 - 0.02), Vector3(0.028, y, D * 0.5 - 0.09), 0.006, STEEL)
	k.box(Vector3(0.03, 0.15, 0.02), Vector3(0.026, 0.07, D * 0.5 - 0.024), STEEL, {"metal": 0.2})
	k.wear()
	k.box(Vector3(0.006, 0.17, 0.02), Vector3(-W * 0.5 - 0.001, 0.03, 0.02), COVER.lightened(0.55), {"rot": Vector3(38, 0, 0), "bevel": 0.001})
	k.box(Vector3(0.006, 0.12, 0.018), Vector3(-W * 0.5 - 0.001, -0.02, -0.03), COVER.lightened(0.55), {"rot": Vector3(-50, 0, 0), "bevel": 0.001})
	k.box(Vector3(0.024, 0.075, 0.07), Vector3(-W * 0.5 + 0.004, H * 0.5 - 0.03, -D * 0.5 + 0.035), COVER.darkened(0.5), {"rot": Vector3(20, 14, 0)})
	k.box(Vector3(0.004, 0.16, 0.2), Vector3(0.01, 0.1, -0.09), PAPER, {"rot": Vector3(-20, 8, 0), "bevel": 0.001})
	k.box(Vector3(0.004, 0.16, 0.2), Vector3(-0.02, 0.09, -0.08), PAPER, {"rot": Vector3(24, -6, 0), "bevel": 0.001})
	k.solid_box(Vector3(W, H, D))
	k.grip_a(Vector3(0, -0.085, D * 0.5 - 0.01), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func build_broken(k: PropKit) -> void:
	k.piece(Vector3(0.26, 0.012, 0.32), Vector3(-0.16, -0.1, 0), COVER, {"rot": Vector3(0, 14, 0)})
	k.piece(Vector3(0.26, 0.012, 0.32), Vector3(0.18, -0.1, -0.03), COVER, {"rot": Vector3(0, -20, 0)})
	k.piece(Vector3(0.09, 0.014, 0.32), Vector3(0.0, -0.06, 0.05), COVER, {"rot": Vector3(0, 6, 4)})
	k.piece(Vector3(0.06, 0.006, 0.13), Vector3(0.0, -0.045, 0.0), PAPER, {"rot": Vector3(0, 6, 4)})
	k.piece(Vector3(0.03, 0.03, 0.16), Vector3(0.12, -0.05, 0.12), STEEL, {"rot": Vector3(0, 50, 0)})
	for i in 4:
		k.piece(Vector3(0.18, 0.005, 0.25), Vector3([-0.3, 0.32, -0.02, 0.06][i], -0.03 + 0.02 * i, [0.17, 0.16, 0.24, -0.22][i]), PAPER if i % 2 == 0 else PAPER.darkened(0.08), {"rot": Vector3(4 * (i % 3), 33 * i, 5 * (i % 2))})
	k.piece(Vector3(0.12, 0.006, 0.2), Vector3(-0.2, 0.05, -0.06), TABS[1], {"rot": Vector3(0, -40, 0)})
