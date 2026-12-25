extends RefCounted
const BITE := 1.35
const MAT := Defs.Mat.METAL
const Chair := preload("res://props/office_chair/build.gd")
const STEEL := Color(0.7, 0.71, 0.73)
const DARK := Color(0.2, 0.2, 0.22)
const RED := Color(0.8, 0.15, 0.1)
const RUST := Color(0.45, 0.24, 0.12)
const WALL := -0.14                    ## the face of the wall it hangs on
const KNEE := Vector3(0, 0.12, 0)      ## where it gives
const TOP := Vector3(0, 0.75, 0)
const BENT := Vector3(-0.13, 0.7, 0.16)

static func build(k: PropKit) -> void:
	k.cyl(0.019, 0.87, Vector3(0, -0.315, 0), STEEL, {"metal": 0.95, "rough": 0.28})
	k.cyl(0.024, 0.05, Vector3(0, -0.73, 0), RED)
	k.stack(1)
	k.cyl(0.023, 0.4, Vector3(0, -0.45, 0), Color(0.12, 0.12, 0.13), {"rough": 0.95})
	k.stack(2)
	outer(k, TOP)
	k.wear()
	outer(k, BENT)
	k.ball(0.026, KNEE, RUST, {"squash": Vector3(1, 1.6, 1)})
	k.rod(KNEE.lerp(BENT, 0.5), KNEE.lerp(BENT, 0.62), 0.021, RUST)
	k.mount()
	for y: float in [0.45, -0.3]:
		k.box(Vector3(0.1, 0.14, 0.012), Vector3(0, y, WALL + 0.006), DARK)
		k.box(Vector3(0.035, 0.05, 0.09), Vector3(0, y, WALL + 0.05), DARK)
		k.box(Vector3(0.09, 0.05, 0.02), Vector3(0, y, -0.05), DARK)
		k.box(Vector3(0.016, 0.04, 0.05), Vector3(0.03, y, -0.02), DARK)
		k.box(Vector3(0.016, 0.04, 0.05), Vector3(-0.03, y, -0.02), DARK)
	k.torn()
	# the upper one hangs askew by its last screw, the lower one is gone with the plaster behind it
	k.hole(0.13, Vector3(0.02, 0.45, WALL + 0.002), 3)
	k.hole(0.15, Vector3(0, -0.3, WALL + 0.002), 8)
	var hang := Vector3(0, 0, 38)
	k.box(Vector3(0.1, 0.14, 0.012), Vector3(-0.03, 0.4, WALL + 0.014), DARK, {"rot": hang})
	k.box(Vector3(0.035, 0.05, 0.09), Vector3(-0.03, 0.4, WALL + 0.05), DARK, {"rot": hang})
	k.box(Vector3(0.016, 0.04, 0.06), Vector3(-0.085, 0.36, WALL + 0.11), DARK, {"rot": Vector3(0, -50, 38)})
	k.box(Vector3(0.016, 0.04, 0.06), Vector3(0.02, 0.44, WALL + 0.11), DARK, {"rot": Vector3(0, 40, 38)})
	k.solid_cyl(0.03, 1.5)
	k.grip_a(Vector3(0, -0.4, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, -0.66, 0), Vector3(0, 1, 0), Vector3(0, 0, -1))

## The far half with its red cap, out to `to`.
static func outer(k: PropKit, to: Vector3) -> void:
	k.rod(KNEE, to, 0.019, STEEL, {"metal": 0.95, "rough": 0.28})
	k.rod(to - KNEE.direction_to(to) * 0.045, to + KNEE.direction_to(to) * 0.005, 0.024, RED)

## Snapped where it was bent: both ends crooked and torn to a point, one with the grip on.
static func build_broken(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		Chair.loose(k, Vector3(0.05, 0.68, 0.05), Vector3(0.09 * s, 0.33 * s, 0.05 * s), Vector3(0, 0, 38 if s > 0 else 14), func(p: PropKit) -> void:
			var bend := Vector3(0, -0.1 * s, 0)
			var tip := Vector3(0.085 * s, -0.3 * s, 0.02)
			var far := Vector3(0.02 * s, 0.34 * s, 0)
			p.rod(far, bend, 0.019, STEEL, {"metal": 0.6, "rough": 0.35})
			p.ball(0.019, bend, STEEL, {"metal": 0.6, "rough": 0.35})
			p.rod(bend, tip, 0.019, STEEL, {"metal": 0.6, "rough": 0.35})
			p.rod(tip, tip + (tip - bend) * 0.3, 0.018, RUST, {"top": 0.002})
			p.rod(far.lerp(bend, 0.1), far, 0.024, RED)
			if s < 0.0:
				p.rod(far.lerp(bend, 0.16), far.lerp(bend, 0.85), 0.023, Color(0.12, 0.12, 0.13), {"rough": 0.95}))
	for i in 3:
		k.piece(Vector3(0.022, 0.07 + 0.02 * i, 0.016), Vector3(0.1 - 0.1 * i, 0.02 * i, 0.12 - 0.05 * i), STEEL, {"rot": Vector3(70, 60 * i, 0), "metal": 0.5})
