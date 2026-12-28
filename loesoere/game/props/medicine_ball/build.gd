extends RefCounted
const BITE := 0.55
const SHOVE := 0.8
const TOUGH := 700.0               ## made to be thrown about
const MAT := Defs.Mat.FABRIC
const RED := Color(0.85, 0.13, 0.09)
const BLACK := Color(0.12, 0.12, 0.14)
const SEAM := Color(0.95, 0.93, 0.88)
const WORN := Color(0.36, 0.35, 0.35)
const STUFF := Color(0.78, 0.68, 0.5)
const R := 0.155
const Round := preload("res://props/floor_vase/build.gd")       ## for what is torn and worn
const STROKES := {
	"5": [[0, 0.5, 1, 0], [-0.5, 0.25, 0, 1], [0, 0, 1, 0], [0.5, -0.25, 0, 1], [0, -0.5, 1, 0]],
	"K": [[-0.5, 0, 0, 2], [0.12, 0.27, 40, 1], [0.12, -0.27, -40, 1]],
	"G": [[0, 0.5, 1, 0], [-0.5, 0, 0, 2], [0, -0.5, 1, 0], [0.5, -0.25, 0, 1], [0.25, 0, 0.5, 0]]}

## Red with a black gripping field on either side, seams between them, and what it weighs in big letters.
static func build(k: PropKit) -> void:
	k.ball(R, Vector3.ZERO, RED, {"rot": Vector3(0, 0, 90), "rough": 0.6})
	for s: float in [1.0, -1.0]:
		k.ball(R - 0.005, Vector3(s * 0.014, 0, 0), BLACK, {"rot": Vector3(0, 0, 90), "rough": 0.95})
		k.ring(0.1495, 0.018, Vector3(s * 0.062, 0, 0), SEAM, {"rot": Vector3(0, 0, 90)})
		for ring: Array in [[0.103, 0.124, 10], [0.142, 0.075, 7]]:       # studs to hold it by
			for i: int in ring[2]:
				var a := TAU * i / float(ring[2])
				k.ball(0.014, Vector3(s * float(ring[0]), sin(a) * float(ring[1]), cos(a) * float(ring[1])), BLACK.lightened(0.16), {"rough": 0.9})
	var tip := Vector3(-48, 0, 0)
	var b := Basis.from_euler(tip * PI / 180.0)
	badge(k, tip)
	k.wear()
	k.box(Vector3(0.13, 0.03, 0.02), b * Vector3(0.0, 0.085, 0.12), BLACK.darkened(0.4), {"rot": Vector3(-78, 0, 12)})
	for i in 4:
		k.box(Vector3(0.014, 0.055, 0.014), b * Vector3(-0.045 + 0.03 * i, 0.09 + 0.005 * (i % 2), 0.126), SEAM, {"rot": Vector3(-78, 0, 12 + 14 * (i % 2))})
	for w: Array in [[-1.0, Vector3(-30, -52, 0), 0.085], [1.0, Vector3(-38, 50, 0), 0.08], [-1.0, Vector3(-75, -100, 0), 0.09], [1.0, Vector3(10, 120, 0), 0.09], [1.0, Vector3(-10, 58, 0), 0.05]]:
		var skin := Round.on(Transform3D(Basis.from_euler(Vector3(w[1]) * PI / 180.0), Vector3(float(w[0]) * 0.014, 0, 0)), R - 0.0035, true)
		Round.patch(k, WORN, Round.blot(Vector2.ZERO, Vector2(1.0, 0.75) * float(w[2]), int(w[1].y)), skin, {"rough": 1.0})
	k.solid_ball(R)
	# by the studs on either side
	k.grip_a(Vector3(-0.152, 0, 0), Vector3(0, 1, 0), Vector3(1, 0, 0))
	k.grip_b(Vector3(0.152, 0, 0), Vector3(0, 1, 0), Vector3(-1, 0, 0))

static func badge(k: PropKit, tip: Vector3) -> void:
	var b := Basis.from_euler(tip * PI / 180.0)
	k.cyl(0.066, 0.024, b.z * 0.144, BLACK, {"rot": Vector3(tip.x + 90, 0, 0), "rough": 0.6})
	k.cyl(0.056, 0.024, b.z * 0.146, SEAM, {"rot": Vector3(tip.x + 90, 0, 0)})
	_write(k, "5", Vector3(0, 0.017, 0.159), Vector2(0.036, 0.048), b, tip)
	_write(k, "K", Vector3(-0.016, -0.032, 0.159), Vector2(0.02, 0.025), b, tip)
	_write(k, "G", Vector3(0.017, -0.032, 0.159), Vector2(0.02, 0.025), b, tip)

static func _write(k: PropKit, what: String, at: Vector3, size: Vector2, b: Basis, tip: Vector3) -> void:
	var w := size.y * 0.2
	for s: Array in STROKES[what]:
		var leans := absf(s[2]) > 1.0
		var long := Vector3(size.x * float(s[2]) + w, w, 0.006) if s[3] == 0 else Vector3(w, size.y * 0.5 * float(s[3]) + (0.0 if leans else w), 0.006)
		k.box(long, b * (at + Vector3(size.x * float(s[0]), size.y * float(s[1]), 0)), BLACK, {"rot": tip + Vector3(0, 0, -s[2] if leans else 0.0), "bevel": 0.001})

## Split along the seams into gores that lie about like the peel of an orange, and the stuffing.
static func build_broken(k: PropKit) -> void:
	var line := []
	for i in 15:
		var x := lerpf(-0.146, 0.146, i / 14.0)
		line.append([sqrt(R * R - x * x), x, 0 if absf(x + 0.01) < 0.05 else 1 if absf(x + 0.01) < 0.072 else 2])
	var lies := [[1.5, Vector3(0.0, 0.0, 0.17), Vector3(-90, -12, -90)], [1.35, Vector3(0.2, 0.0, -0.02), Vector3(-80, 60, 90)], [1.3, Vector3(-0.2, 0.0, 0.02), Vector3(-80, -75, 90)],
		[1.2, Vector3(-0.04, -0.01, -0.2), Vector3(-90, 12, 90)], [0.9, Vector3(0.2, -0.01, -0.21), Vector3(88, 40, 90)]]
	for i in lies.size():
		Round.shard(k, line, lies[i][0], lies[i][1], lies[i][2], [RED, SEAM, BLACK], STUFF.darkened(0.25), i, _studs.bind(i == 0), {"thick": 0.01, "rough": 0.7})
	for i in 5:
		Round.tuft(k, 0.05 + 0.01 * (i % 2), [Vector3(0.02, 0.02, -0.02), Vector3(-0.09, 0.0, -0.1), Vector3(0.1, 0.0, 0.1), Vector3(0.09, 0.0, -0.12), Vector3(-0.12, 0.0, 0.16)][i], STUFF, i)

static func _studs(k: PropKit, badged: bool) -> void:
	for s: float in [1.0, -1.0]:
		for at: Array in [[0.098, 0.126, 0.25], [0.098, 0.126, -0.25], [0.13, 0.092, 0.0]]:
			k.ball(0.014, Vector3(sin(at[2]) * float(at[1]), s * float(at[0]), cos(at[2]) * float(at[1])), BLACK.lightened(0.16), {"rough": 0.9})
	if badged:
		badge(k, Vector3(0, 0, 90))
