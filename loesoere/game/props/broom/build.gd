extends RefCounted
const BITE := 0.5
const SHOVE := 0.9
const MAT := Defs.Mat.WOOD
const BREAKS: Array[StringName] = [&"wood_stick", &"wood_stick"]
const Stick := preload("res://props/wood_stick/build.gd")
const Bits := preload("res://props/paint_bucket/build.gd")
const BRISTLE := Color(0.72, 0.2, 0.14)

## Standing on its bristles; he has it by the other end.
static func build(k: PropKit) -> void:
	k.stack(1)
	k.ball(0.017, Vector3(0, 0.76, 0), BRISTLE)
	k.stack(2)
	k.cyl(0.0145, 1.38, Vector3(0, 0.07, 0), Stick.WOOD, {"rough": 0.6})
	k.main()
	head(k, func(i: int, j: int) -> void: k.stack(2 if (i + j) % 3 == 1 or i < 2 else 1))
	k.wear()            # the stick is broken and hangs together by its splinters, and tufts are gone or bent out
	broken_shaft(k, -0.62, 0.04, 0.76, 0.0145)
	for i: int in [0, 1, 4, 7]:
		k.box(Vector3(0.036, 0.1, 0.024), Vector3(-0.19 + 0.05 * i, -0.7, 0.02 - 0.03 * (i % 2)), BRISTLE.darkened(0.25), {"rot": Vector3(-28 + 50 * (i % 2), 0, (i - 4) * 11), "rough": 1.0, "bevel": 0.002})
	k.solid_cyl(0.025, 1.4, Vector3(0, 0.06, 0))
	k.solid_box(Vector3(0.4, 0.14, 0.08), Vector3(0, -0.69, 0))
	k.grip_a(Vector3(0, 0.36, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.grip_b(Vector3(0, 0.64, 0), Vector3(0, -1, 0), Vector3(0, 0, -1))
	k.part(1, Vector3(0, 0.4, 0), Vector3(180, 0, 0))
	k.part(2, Vector3(0, -0.27, 0))

## The board with its tufts; `where` is asked before each of them.
static func head(k: PropKit, where: Callable) -> void:
	k.cyl(0.022, 0.09, Vector3(0, -0.6, 0), Color(0.15, 0.15, 0.16))
	k.box(Vector3(0.4, 0.045, 0.06), Vector3(0, -0.645, 0), Stick.WOOD.darkened(0.25), {"bevel": 0.01})
	for i in 9:
		for j in 2:
			where.call(i, j)
			tuft(k, i, j)

static func tuft(k: PropKit, i: int, j: int) -> void:
	k.box(Vector3(0.041, 0.1, 0.028), Vector3(-0.176 + 0.044 * i, -0.71, -0.018 + 0.036 * j), BRISTLE.lightened(0.07 * ((i + j) % 3)), {"rot": Vector3(-9 + 18 * j, 0, (i - 4) * 2.5), "rough": 1.0, "bevel": 0.002})

## A round shaft from `low` to `high`, broken at `mid`: it gives there, and long pale splinters stand out from it.
static func broken_shaft(k: PropKit, low: float, mid: float, high: float, r: float) -> void:
	var out := Vector3(-0.026, 0, 0.012)
	k.rod(Vector3(0, low, 0), out + Vector3(-0.002, mid - 0.035, 0), r, Stick.WOOD, {"rough": 0.6})
	k.rod(out + Vector3(0.006, mid + 0.035, 0.0), Vector3(0, high, 0), r, Stick.WOOD, {"rough": 0.6})
	for i in 6:
		var way := Vector3(cos(i * 1.05), 0, sin(i * 1.05))
		var up := 1.0 if i % 2 else -1.0
		k.rod(out + way * r * 0.5 + Vector3(0, mid - 0.045 * up, 0), out + way * (r * 0.8 + 0.011 * (i % 3)) + Vector3(0, mid + (0.05 + 0.02 * (i % 3)) * up, 0), r * 0.55, Stick.RAW, {"top": 0.0015, "rough": 0.9})

## The end of a shaft of this thickness, with its splinters up (`up` 1) or down (-1).
static func stump(k: PropKit, at: Vector3, r: float, up: float) -> void:
	for i in 4:
		var way := Vector3(cos(i * 1.6), 0, sin(i * 1.6)) * r * 0.45
		k.rod(at + way - Vector3(0, 0.01 * up, 0), at + way * 1.3 + Vector3(0, (0.045 + 0.03 * (i * 2 % 3)) * up, 0), r * 0.55, Stick.RAW, {"top": 0.0015, "rough": 0.9})

static func build_broken(k: PropKit) -> void:      # and the two halves of the stick, which are things of their own
	Bits.loose(k, Vector3.ZERO, Vector3(-20, 14, 5), func(o: PropKit) -> void:
		head(o, func(_i: int, _j: int) -> void: pass)
		o.cyl(0.0145, 0.2, Vector3(0, -0.5, 0), Stick.WOOD, {"rough": 0.6})
		stump(o, Vector3(0, -0.4, 0), 0.0145, 1.0))
	for i in 4:
		Bits.loose(k, Vector3([-0.12, 0.17, 0.05, -0.2][i], [0.0, 0.02, 0.0, 0.05][i], [0.17, 0.12, 0.2, 0.05][i]), Vector3(0, 50 * i, 60), func(o: PropKit) -> void: tuft(o, 4, 0))
	for i in 3:
		Bits.loose(k, Vector3([0.12, -0.13, 0.16][i], [-0.4, -0.45, -0.55][i], [-0.05, 0.02, 0.1][i]), Vector3(20, 0, [55, -40, 80][i]), func(o: PropKit) -> void: o.rod(Vector3(0, -0.07, 0), Vector3(0, 0.07, 0), 0.008, Stick.RAW, {"top": 0.002}))
