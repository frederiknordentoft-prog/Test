extends RefCounted
const BITE := 0.35
const SHOVE := 0.8
const MAT := Defs.Mat.PLASTIC
const ROUND := true
const BODY := Color(0.55, 0.88, 0.12)
const DARK := Color(0.1, 0.11, 0.13)
const SPOUT := Color(0.97, 0.4, 0.07)
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const WET := Color(0.45, 0.8, 0.95)
const WHITE := Color(0.96, 0.96, 0.94)

## A squeeze bottle, 27 cm: waisted where the hand goes, a wide lid, and the spout one drinks from.
static func build(k: PropKit) -> void:
	k.cyl(0.043, 0.09, Vector3(0, -0.08, 0), BODY, {"rough": 0.3})
	k.cyl(0.037, 0.012, Vector3(0, -0.13, 0), BODY.darkened(0.25), {"top": 0.043, "rough": 0.3})
	k.cyl(0.043, 0.02, Vector3(0, -0.025, 0), BODY, {"top": 0.034, "rough": 0.3})
	k.cyl(0.034, 0.04, Vector3(0, 0.0, 0), DARK, {"rough": 0.9})
	for y: float in [-0.012, 0.012]:
		k.ring(0.039, 0.014, Vector3(0, y, 0), DARK.lightened(0.12), {"rough": 0.9})
	k.cyl(0.034, 0.02, Vector3(0, 0.025, 0), BODY, {"top": 0.043, "rough": 0.3})
	k.cyl(0.043, 0.03, Vector3(0, 0.05, 0), BODY, {"rough": 0.3})
	lid(k)
	k.cyl(0.0435, 0.02, Vector3(0, -0.052, 0), WHITE)
	k.cyl(0.0435, 0.02, Vector3(0, -0.108, 0), WHITE)
	k.nozzle(Vector3(0, 0.15, 0), Vector3.UP)
	k.wear()
	# split down the side, the plastic gone white along it, and it leaks
	for a: float in [0.35, 2.5, 4.5]:
		var side := func(y: float, r: float) -> Callable: return Round.on(Transform3D(Basis(Vector3.UP, a), Vector3(0, y, 0)), r)
		var line := [Vector2(-0.006, 0.043), Vector2(0.006, 0.024), Vector2(-0.007, 0.008), Vector2(0.005, -0.012), Vector2(-0.003, -0.03)]
		Round.crack(k, BODY.lightened(0.6), line, 0.022, side.call(-0.078, 0.0443))
		Round.crack(k, DARK, line, 0.0095, side.call(-0.078, 0.0449))
		Round.crack(k, DARK, [line[1], Vector2(0.018, 0.03), Vector2(0.026, 0.024)], 0.006, side.call(-0.078, 0.0449))
		Round.crack(k, DARK, [line[3], Vector2(-0.016, -0.014), Vector2(-0.025, -0.006)], 0.006, side.call(-0.078, 0.0449))
		for d: Array in [[-0.002, -0.112, 0.008], [0.012, -0.095, 0.006], [-0.013, -0.1, 0.0065]]:
			var at: Vector3 = side.call(float(d[1]), 0.0435).call(Vector2(d[0], 0))
			k.ball(d[2], at, WET, {"squash": Vector3(0.8, 1.4, 0.8), "rough": 0.1})
	k.solid_cyl(0.045, 0.24, Vector3(0, -0.016, 0))
	k.solid_cyl(0.025, 0.05, Vector3(0, 0.125, 0))
	k.center_of_mass(Vector3(0, -0.02, 0))
	k.grip_a(Vector3(0, 0.0, 0.0), Vector3(0, 1, 0), Vector3(0, 0, -1))

static func lid(k: PropKit) -> void:
	k.cyl(0.046, 0.034, Vector3(0, 0.08, 0), DARK, {"sides": 14})
	k.cyl(0.046, 0.014, Vector3(0, 0.104, 0), DARK, {"top": 0.026})
	k.cyl(0.021, 0.018, Vector3(0, 0.114, 0), SPOUT, {"top": 0.017})
	k.cyl(0.013, 0.02, Vector3(0, 0.127, 0), WHITE)
	k.cyl(0.019, 0.02, Vector3(0, 0.138, 0), SPOUT, {"top": 0.015})
	k.ring(0.034, 0.013, Vector3(-0.045, 0.08, 0.045), SPOUT, {"rot": Vector3(90, 225, 0)})

## The lid with its spout and loop, the bottom, and curved bits of the side with the stripes on.
static func build_broken(k: PropKit) -> void:
	var low := [[0.0, -0.136, 0], [0.037, -0.136, 0], [0.043, -0.124, 0], [0.043, -0.118, 1], [0.043, -0.098, 0], [0.043, -0.08, 0], [0.043, -0.062, 1]]
	var side := [[0.043, -0.122, 0], [0.043, -0.112, 1], [0.043, -0.092, 0], [0.043, -0.062, 1], [0.043, -0.042, 0], [0.043, -0.034, 0], [0.034, -0.015, 0]]
	var neck := [[0.034, 0.015, 0], [0.043, 0.035, 0], [0.043, 0.05, 0], [0.043, 0.066, 0]]
	var o := {"rough": 0.3, "thick": 0.004}
	var paint := [BODY, WHITE]
	Round.chunk(k, Vector3(0.09, 0.075, 0.09), Vector3(0, 0.09, 0), Vector3(-0.055, -0.1, -0.05), Vector3(24, -30, 12), func(own: PropKit) -> void: lid(own))
	Round.shard(k, low, TAU, Vector3(0.07, -0.1, -0.04), Vector3(66, 35, 0), paint, BODY.darkened(0.35), 1, Callable(), o)
	Round.shard(k, side, 2.4, Vector3(0.0, -0.115, 0.05), Vector3(-90, 65, 0), paint, BODY.darkened(0.35), 2, Callable(), o)
	Round.shard(k, side.slice(2), 1.8, Vector3(-0.1, -0.12, 0.035), Vector3(-90, -20, 0), paint, BODY.darkened(0.35), 3, Callable(), o)
	Round.shard(k, side.slice(0, 5), 1.6, Vector3(0.1, -0.12, 0.06), Vector3(88, -30, 0), paint, BODY.darkened(0.35), 4, Callable(), o)
	Round.shard(k, neck, 2.2, Vector3(0.01, -0.12, -0.08), Vector3(-90, 120, 0), paint, BODY.darkened(0.35), 5, Callable(), o)
	Round.chunk(k, Vector3(0.078, 0.036, 0.078), Vector3.ZERO, Vector3(0.0, -0.12, 0.12), Vector3(8, 0, 0), func(own: PropKit) -> void:
		for y: float in [-0.012, 0.012]:
			own.ring(0.039, 0.014, Vector3(0, y, 0), DARK.lightened(0.12), {"rough": 0.9}))
