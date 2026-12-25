extends RefCounted
const BITE := 0.9
const MAT := Defs.Mat.METAL
const ROUND := true
const BREAKS: Array[StringName] = [&"bent_plate"]
const STEEL := Color(0.78, 0.8, 0.82)
const INSIDE := Color(0.36, 0.38, 0.41)
const COPPER := Color(0.78, 0.4, 0.2)
const GRIP := Color(0.72, 0.1, 0.08)
const SHINE := {"metal": 0.4, "rough": 0.3}
const R := 0.19
const H := 0.36

## Open at the top and 38 cm wide: it goes down over a head.
static func build(k: PropKit) -> void:
	wall(k, 28, Vector2(R, -H * 0.5 + 0.02), Vector2(R, H * 0.5), 0.01, STEEL, SHINE)
	wall(k, 28, Vector2(R - 0.012, -H * 0.5 + 0.03), Vector2(R - 0.012, H * 0.5 - 0.01), 0.006, INSIDE, {"metal": 0.4, "rough": 0.5})
	k.cyl(R + 0.013, 0.05, Vector3(0, -H * 0.5 + 0.02, 0), COPPER, {"metal": 0.6, "rough": 0.35, "sides": 28})
	k.cyl(R - 0.014, 0.012, Vector3(0, -H * 0.5 + 0.045, 0), INSIDE.lightened(0.18), {"metal": 0.4, "rough": 0.5, "sides": 28})
	k.ring(R + 0.013, 0.026, Vector3(0, H * 0.5, 0), STEEL.lightened(0.3), SHINE)
	# how many litres
	for i in 3:
		k.box(Vector3(0.08 - 0.025 * (i % 2), 0.018, 0.006), Vector3(0, 0.09 - 0.06 * i, -R + 0.022), STEEL.lightened(0.4), {"rough": 0.74})
	for s: float in [1.0, -1.0]:
		for z: float in [0.075, -0.075]:
			k.box(Vector3(0.016, 0.07, 0.05), Vector3(s * (R - 0.01), 0.1, z), STEEL.darkened(0.3), {"rot": Vector3(0, -s * signf(z) * 22, 0), "metal": 0.6, "rough": 0.74})
			k.rod(Vector3(s * (R - 0.02), 0.1, z), Vector3(s * (R + 0.075), 0.115, z * 0.85), 0.013, STEEL, SHINE)
		k.rod(Vector3(s * (R + 0.075), 0.115, 0.075), Vector3(s * (R + 0.075), 0.115, -0.075), 0.02, GRIP, {"rough": 0.6})
	k.wear()
	k.box(Vector3(0.1, 0.12, 0.012), Vector3(0.09, -0.02, 0.17), INSIDE.darkened(0.35), {"rot": Vector3(0, 28, 24), "rough": 0.74})
	k.box(Vector3(0.05, 0.05, 0.05), Vector3(-0.08, 0.175, 0.17), INSIDE.darkened(0.4), {"rot": Vector3(10, -25, 30), "rough": 0.74})
	k.box(Vector3(0.16, 0.02, 0.012), Vector3(-0.08, 0.05, 0.177), COPPER.darkened(0.35), {"rot": Vector3(0, -25, -32), "rough": 0.74})
	k.solid_cyl(R + 0.005, H)
	k.solid_box(Vector3(2.0 * R + 0.18, 0.04, 0.17), Vector3(0, 0.11, 0))
	k.center_of_mass(Vector3(0, -0.05, 0))
	k.grip_a(Vector3(-R - 0.012, -0.115, 0), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(R + 0.012, -0.115, 0), Vector3(0, 0, -1), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, 0, 0.12))

## Staves from `low` (radius, height) to `high`: round, thin and open at the top.
static func wall(k: PropKit, many: int, low: Vector2, high: Vector2, thick: float, color: Color, o: Dictionary, at := Vector3.ZERO) -> void:
	var slant := atan2(high.x - low.x, high.y - low.y)
	for i in many:
		var a := TAU * i / many
		var mid := (low + high) * 0.5
		var opt := o.duplicate()
		opt["rot"] = Vector3(rad_to_deg(slant), rad_to_deg(a), 0)
		opt["bevel"] = 0.0005
		opt["rough"] = float(o["rough"]) + 0.01        # boxes and round things do not go into the same surface
		k.box(Vector3(2.0 * maxf(low.x, high.x) * tan(PI / many) + 0.001, (high - low).length(), thick), at + Vector3(sin(a) * mid.x, mid.y, cos(a) * mid.x), color, opt)

static func build_broken(k: PropKit) -> void:
	for i in 6:
		var a := TAU * i / 6.0
		k.piece(Vector3(0.15, 0.16 + 0.05 * (i % 3), 0.012), Vector3(sin(a) * 0.17, 0.03 * (i % 3), cos(a) * 0.17), STEEL if i % 3 else INSIDE, {"rot": Vector3(8 * (i % 3), rad_to_deg(a), 14), "metal": 0.6, "rough": 0.35})
	k.piece(Vector3(0.27, 0.03, 0.15), Vector3(0, -0.15, -0.09), COPPER, {"rot": Vector3(6, 14, 4), "metal": 0.4, "rough": 0.4})
	k.piece(Vector3(0.24, 0.03, 0.12), Vector3(0.02, -0.16, 0.08), COPPER, {"rot": Vector3(-5, -10, 3), "metal": 0.4, "rough": 0.4})
	for s: float in [1.0, -1.0]:
		k.piece(Vector3(0.04, 0.04, 0.16), Vector3(s * 0.27, 0.11, 0), GRIP, {"rot": Vector3(0, 20, 0)})
