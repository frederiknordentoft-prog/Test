extends RefCounted
const BITE := 1.05
const MAT := Defs.Mat.PLASTIC
const BREAKS: Array[StringName] = [&"chair_base", &"chair_back"]
const FABRIC := Color(0.45, 0.13, 0.16)      ## not the blue of the opponents: where the two meet must show
const DARK := Color(0.1, 0.1, 0.11)
const STEEL := Color(0.62, 0.63, 0.65)
const FOAM := Color(0.93, 0.78, 0.4)

static func build(k: PropKit) -> void:
	base(k, Vector3(0, -0.45, 0))
	k.box(Vector3(0.44, 0.03, 0.42), Vector3(0, -0.04, 0.02), DARK)
	arm(k, Vector3(0.29, 0.22, 0.02), 1.0)
	k.stack(1)
	k.box(Vector3(0.5, 0.09, 0.36), Vector3(0, 0.02, -0.04), FABRIC, {"bevel": 0.035, "rough": 0.95})
	k.box(Vector3(0.36, 0.09, 0.2), Vector3(0.07, 0.02, 0.16), FABRIC, {"bevel": 0.035, "rough": 0.95})
	# what the last blow but one took: the back sits askew, an arm hangs, a corner of the seat is torn open
	k.stack(2)
	k.box(Vector3(0.5, 0.0901, 0.48), Vector3(0, 0.02, 0.02), FABRIC, {"bevel": 0.035, "rough": 0.95})
	back(k, Vector3(0, 0.36, -0.25), 0.0)
	arm(k, Vector3(-0.29, 0.22, 0.02), -1.0)
	k.wear()
	back(k, Vector3(0.03, 0.35, -0.25), -13.0)
	k.box(Vector3(0.06, 0.03, 0.26), Vector3(-0.33, 0.1, 0.06), DARK, {"rot": Vector3(38, -14, 30)})
	k.rod(Vector3(-0.24, -0.03, 0.0), Vector3(-0.33, 0.09, 0.03), 0.014, DARK)
	foam(k, Vector3(-0.17, 0.005, 0.17), Vector3(0.14, 0.07, 0.12))
	k.box(Vector3(0.13, 0.012, 0.09), Vector3(-0.12, 0.085, 0.13), FABRIC, {"rot": Vector3(-24, 20, -28), "bevel": 0.004, "rough": 0.95})
	foam(k, Vector3(-0.1, 0.575, -0.27), Vector3(0.12, 0.05, 0.055))
	k.solid_box(Vector3(0.5, 0.12, 0.48), Vector3(0, 0.0, 0.02))
	k.solid_box(Vector3(0.44, 0.5, 0.08), Vector3(0, 0.36, -0.25))
	k.solid_cyl(0.31, 0.1, Vector3(0, -0.44, 0))
	k.solid_cyl(0.05, 0.34, Vector3(0, -0.22, 0))
	k.center_of_mass(Vector3(0, -0.2, 0))
	# round the edges of the back, fingers slanting down towards the seat: swung, the castors fly out from him like a hammer
	k.grip_a(Vector3(-0.2, 0.42, -0.25), Vector3(0, 0.5, 0.866), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.2, 0.42, -0.25), Vector3(0, 0.5, 0.866), Vector3(-1, 0, 0))
	k.part(1, Vector3(0, -0.36, 0))
	k.part(2, Vector3(0, 0.3, -0.22))

static func base(k: PropKit, at: Vector3) -> void:
	for i in 5:
		var a := TAU * i / 5.0
		var d := Vector3(sin(a), 0, cos(a))
		k.rod(at + Vector3(0, 0.03, 0), at + d * 0.3, 0.024, DARK, {"top": 0.015})
		k.cyl(0.032, 0.04, at + d * 0.3 + Vector3(0, -0.025, 0), Color(0.05, 0.05, 0.05), {"rot": Vector3(0, rad_to_deg(a), 90)})
	k.cyl(0.045, 0.1, at + Vector3(0, 0.05, 0), DARK)
	k.cyl(0.026, 0.34, at + Vector3(0, 0.22, 0), STEEL, {"metal": 0.9, "rough": 0.3})

static func back(k: PropKit, at: Vector3, lean: float) -> void:
	k.box(Vector3(0.44, 0.48, 0.07), at, FABRIC, {"bevel": 0.03, "rough": 0.95, "rot": Vector3(-6, 0, lean)})
	k.rod(at + Vector3(0, -0.36, 0.1), at + Vector3(0, -0.05, -0.05), 0.02, DARK)

static func arm(k: PropKit, at: Vector3, side: float) -> void:
	k.rod(at + Vector3(-0.05 * side, -0.25, -0.02), at + Vector3(0, -0.02, -0.02), 0.014, DARK)
	k.box(Vector3(0.06, 0.03, 0.26), at, DARK)

## Padding laid bare, or a lump of it.
static func foam(k: PropKit, at: Vector3, size: Vector3, turn := 0.0) -> void:
	k.box(size, at, FOAM, {"rot": Vector3(8, turn, -6), "bevel": 0.012, "rough": 1.0})
	k.box(size * Vector3(0.6, 0.7, 0.65), at + Vector3(-0.12, 0.45, 0.1) * size, FOAM.lightened(0.25), {"rot": Vector3(-14, turn + 35, 12), "bevel": 0.012, "rough": 1.0})

## For build_broken: a loose piece of any shape. `draw` builds it round its own middle; `size` is what it bumps into things with.
static func loose(k: PropKit, size: Vector3, at: Vector3, rot: Vector3, draw: Callable) -> void:
	k.piece(size, at, DARK, {"rot": rot})
	var body := k.root.get_child(-1) as Node3D
	body.get_node("Mesh").free()
	var own := PropKit.new(body)
	draw.call(own)
	own.bake()
	for c in body.get_children():
		c.owner = k.root

## The back and the star with the castors are left as things: this is the seat, the arms and the padding.
static func build_broken(k: PropKit) -> void:
	loose(k, Vector3(0.5, 0.12, 0.46), Vector3(0, 0.05, 0), Vector3(14, 18, 10), func(p: PropKit) -> void:
		p.box(Vector3(0.5, 0.09, 0.3), Vector3(0, 0, -0.08), FABRIC, {"bevel": 0.035, "rough": 0.95})
		p.box(Vector3(0.3, 0.09, 0.2), Vector3(0.1, 0, 0.13), FABRIC, {"bevel": 0.035, "rough": 0.95})
		p.box(Vector3(0.42, 0.03, 0.4), Vector3(0, -0.06, 0), DARK)
		foam(p, Vector3(-0.15, 0, 0.12), Vector3(0.17, 0.07, 0.15)))
	for s: float in [1.0, -1.0]:
		loose(k, Vector3(0.08, 0.26, 0.26), Vector3(0.4 * s, 0.1, 0.05 - 0.1 * s), Vector3(8, 20 * s, 65 * s), func(p: PropKit) -> void: arm(p, Vector3(0, 0.11, 0), s))
	for i in 4:
		loose(k, Vector3.ONE * 0.06, Vector3(-0.3 + 0.2 * i, 0.02 * (i % 2), 0.33 - 0.09 * (i % 2)), Vector3.ZERO, func(p: PropKit) -> void: foam(p, Vector3.ZERO, Vector3(0.09, 0.05, 0.06), 40.0 * i))
	for i in 2:
		k.piece(Vector3(0.16, 0.012, 0.11), Vector3(-0.36 + 0.68 * i, 0.0, 0.2 - 0.45 * i), FABRIC, {"rot": Vector3(10, 40 * i - 25, 12), "rough": 0.95})
