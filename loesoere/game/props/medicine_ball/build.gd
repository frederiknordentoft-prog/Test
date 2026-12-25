extends RefCounted
const BITE := 0.8
const MAT := Defs.Mat.FABRIC
const RED := Color(0.85, 0.13, 0.09)
const BLACK := Color(0.12, 0.12, 0.14)
const SEAM := Color(0.95, 0.93, 0.88)
const R := 0.155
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
	k.cyl(0.066, 0.024, b.z * 0.144, BLACK, {"rot": tip + Vector3(90, 0, 0), "rough": 0.6})
	k.cyl(0.056, 0.024, b.z * 0.146, SEAM, {"rot": tip + Vector3(90, 0, 0)})
	_write(k, "5", Vector3(0, 0.017, 0.159), Vector2(0.036, 0.048), b, tip)
	_write(k, "K", Vector3(-0.016, -0.032, 0.159), Vector2(0.02, 0.025), b, tip)
	_write(k, "G", Vector3(0.017, -0.032, 0.159), Vector2(0.02, 0.025), b, tip)
	k.wear()
	k.box(Vector3(0.13, 0.03, 0.02), b * Vector3(0.0, 0.085, 0.12), BLACK.darkened(0.4), {"rot": Vector3(-78, 0, 12)})
	for i in 4:
		k.box(Vector3(0.014, 0.055, 0.014), b * Vector3(-0.045 + 0.03 * i, 0.09 + 0.005 * (i % 2), 0.126), SEAM, {"rot": Vector3(-78, 0, 12 + 14 * (i % 2))})
	k.box(Vector3(0.1, 0.055, 0.02), Vector3(0.095, 0.07, 0.092), Color(0.62, 0.63, 0.64), {"rot": Vector3(-28, 45, 25)})
	k.box(Vector3(0.1, 0.055, 0.02), Vector3(-0.09, 0.09, 0.078), Color(0.62, 0.63, 0.64), {"rot": Vector3(-34, -48, -35)})
	k.solid_ball(R)
	k.grip_a(Vector3(-0.142, -0.06, 0), Vector3(0, 0, -1), Vector3(1, 0.3, 0))
	k.grip_b(Vector3(0.142, -0.06, 0), Vector3(0, 0, -1), Vector3(-1, 0.3, 0))

static func _write(k: PropKit, what: String, at: Vector3, size: Vector2, b: Basis, tip: Vector3) -> void:
	var w := size.y * 0.2
	for s: Array in STROKES[what]:
		var leans := absf(s[2]) > 1.0
		var long := Vector3(size.x * float(s[2]) + w, w, 0.006) if s[3] == 0 else Vector3(w, size.y * 0.5 * float(s[3]) + (0.0 if leans else w), 0.006)
		k.box(long, b * (at + Vector3(size.x * float(s[0]), size.y * float(s[1]), 0)), BLACK, {"rot": tip + Vector3(0, 0, -s[2] if leans else 0.0), "bevel": 0.001})

static func build_broken(k: PropKit) -> void:
	for i in 8:
		var a := TAU * i / 8.0
		k.piece(Vector3(0.12, 0.13 + 0.03 * (i % 2), 0.014), Vector3(sin(a) * 0.15, 0.05 * (i % 3) - 0.05, cos(a) * 0.15), RED if i % 4 < 2 else BLACK, {"rot": Vector3(-24, rad_to_deg(a), 10)})
	k.piece(Vector3(0.09, 0.09, 0.012), Vector3(0, 0.1, 0.06), SEAM, {"rot": Vector3(-60, 10, 8)})
	for i in 5:
		k.piece(Vector3(0.07, 0.05, 0.06), Vector3(0.05 * (i - 2), -0.08, 0.05 * (i % 2)), Color(0.78, 0.68, 0.5), {"rot": Vector3(0, 40 * i, 0)})
