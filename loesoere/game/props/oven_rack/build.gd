extends RefCounted
const BITE := 0.7
const SHOVE := 0.95
const MAT := Defs.Mat.METAL
const Bits := preload("res://props/stand_mixer/build.gd")
const IRON := Color(0.13, 0.13, 0.15)
const HEAT := [IRON, Color(0.42, 0.03, 0.02), Color(0.95, 0.2, 0.02), Color(1.0, 0.62, 0.12)]   ## from cold to hottest
const CLOTH := Color(0.05, 0.5, 0.42)
const HEM := Color(0.96, 0.93, 0.86)
const W := 0.64
const D := 0.44
const STEEL := {"metal": 0.3, "rough": 0.4}
const STEPS := 14

## A black wire rack straight from the oven, still glowing in the middle, with a folded cloth round each side to hold it by.
## It lies as it does in the oven, its far edge turned up; before him he holds it on edge, that edge uppermost and what is
## up here away from him.
static func build(k: PropKit) -> void:
	for s: float in [1.0, -1.0]:
		k.rod(Vector3(-W * 0.5 + 0.03, 0, s * D * 0.5), Vector3(W * 0.5 - 0.03, 0, s * D * 0.5), 0.014, IRON, STEEL)
		k.rod(Vector3(s * W * 0.5, 0, -D * 0.5 + 0.03), Vector3(s * W * 0.5, 0, D * 0.5 - 0.03), 0.014, IRON, STEEL)
		for t: float in [1.0, -1.0]:
			k.rod(Vector3(s * (W * 0.5 - 0.032), 0, t * D * 0.5), Vector3(s * W * 0.5, 0, t * (D * 0.5 - 0.032)), 0.014, IRON, STEEL)
		k.rod(Vector3(s * 0.27, 0, -D * 0.5), Vector3(s * 0.27, 0.045, -D * 0.5 - 0.01), 0.013, IRON, STEEL)
		wire(k, Vector3(-W * 0.5, -0.016, s * 0.11), Vector3(W * 0.5, -0.016, s * 0.11), 0.011)
		cloth(k, s)
	k.rod(Vector3(-0.27, 0.045, -D * 0.5 - 0.01), Vector3(0.27, 0.045, -D * 0.5 - 0.01), 0.014, IRON, STEEL)
	k.stack(1)
	for i: int in [0, 1, 2, 3, 6, 9, 11, 12]:
		bar(k, i)
	# whole until the last blow
	k.stack(2)
	for i: int in [4, 5, 7, 8, 10]:
		bar(k, i)
	k.wear()
	# those have gone in the middle: what is left of them stands up, hangs down or has bent over to its neighbour
	for b: Array in [[4, -0.09, Vector3(-0.03, 0.05, 0.06)], [5, -0.12, Vector3(-0.045, 0.03, 0.07)], [7, -0.14, Vector3(0.03, 0.07, 0.03)], [8, -0.05, Vector3(0.05, 0.02, 0.07)], [10, 0.0, Vector3(0.05, 0.05, 0.06)]]:
		var x := -0.264 + 0.044 * float(b[0])
		var end := Vector3(x, 0, b[1])
		wire(k, Vector3(x, 0, -D * 0.5), end, 0.0095)
		_bent(k, end, b[2])
		var other := Vector3(x, 0, float(b[1]) + 0.2)
		wire(k, other, Vector3(x, 0, D * 0.5), 0.0095)
		_bent(k, other, (b[2] as Vector3) * Vector3(-0.7, 0.8, -0.6))
	k.solid_box(Vector3(W, 0.04, D))
	k.grip_a(Vector3(-W * 0.5, 0, 0.02), Vector3(0, 0, -1), Vector3(1, 0, 0))
	k.grip_b(Vector3(W * 0.5, 0, 0.02), Vector3(0, 0, -1), Vector3(-1, 0, 0))

## A wire that fades from black at the edge of the rack to glowing in its middle; `off`: moved by this.
static func wire(k: PropKit, a: Vector3, b: Vector3, r: float, off := Vector3.ZERO) -> void:
	var from := 0
	for i in range(1, 49):
		if i < 48 and heat(a.lerp(b, (i + 0.5) / 48.0)) == heat(a.lerp(b, (from + 0.5) / 48.0)):
			continue
		var h := heat(a.lerp(b, (from + 0.5) / 48.0)) / float(STEPS)
		var n := mini(int(h * 3.0), 2)
		var c: Color = (HEAT[n] as Color).lerp(HEAT[n + 1], h * 3.0 - n)
		k.rod(off + a.lerp(b, from / 48.0), off + a.lerp(b, i / 48.0), r, c, {"glow": h * 0.8, "rough": 0.45} if h > 0.0 else STEEL)
		from = i

static func heat(p: Vector3) -> int:
	return roundi(clampf(1.25 * (1.0 - Vector2(p.x / 0.27, p.z / 0.19).length()), 0.0, 1.0) * STEPS)

static func bar(k: PropKit, i: int) -> void:
	var x := -0.264 + 0.044 * i
	wire(k, Vector3(x, 0, -D * 0.5), Vector3(x, 0, D * 0.5), 0.0095)

static func _bent(k: PropKit, at: Vector3, by: Vector3) -> void:
	wire(k, at, at + by * Vector3(0.35, 0.3, 0.55), 0.0095)
	wire(k, at + by * Vector3(0.35, 0.3, 0.55), at + by, 0.0095)

## A cloth folded round the side, where the hand goes.
static func cloth(k: PropKit, s: float, off := Vector3.ZERO) -> void:
	k.box(Vector3(0.07, 0.05, 0.13), off + Vector3(s * (W * 0.5 - 0.004), 0, 0.02), CLOTH, {"bevel": 0.018, "rough": 0.98})
	for z: float in [-0.052, 0.052]:
		k.box(Vector3(0.076, 0.056, 0.02), off + Vector3(s * (W * 0.5 - 0.004), 0, 0.02 + z), HEM, {"bevel": 0.018, "rough": 0.98})

static func build_broken(k: PropKit) -> void:
	# a bit of the grid still glowing, both ends with the cloth on, and loose wires, black at one end and hot at the other
	Bits.chunk(k, Vector3(0.2, 0.03, 0.4), Vector3(0.0, 0, 0.0), Vector3(0, 16, 4), func(c: PropKit) -> void:
		for i in 4:
			var x := -0.066 + 0.044 * i
			wire(c, Vector3(x, 0, -0.17 - 0.03 * (i % 2)), Vector3(x, 0, 0.19 - 0.05 * (i % 3)), 0.0095)
		for z: float in [0.11, -0.11]:
			wire(c, Vector3(-0.12, -0.016, z), Vector3(0.1, -0.016, z), 0.011))
	for s: float in [1.0, -1.0]:
		Bits.chunk(k, Vector3(0.12, 0.05, 0.42), Vector3(0.29 * s, 0, 0.02), Vector3(0, -12 * s, 0), func(c: PropKit) -> void:
			var off := Vector3(-0.28 * s, 0, 0)
			c.rod(off + Vector3(s * W * 0.5, 0, -D * 0.5 + 0.03), off + Vector3(s * W * 0.5, 0, D * 0.5 - 0.03), 0.014, IRON, STEEL)
			for t: float in [1.0, -1.0]:
				c.rod(off + Vector3(s * (W * 0.5 - 0.032), 0, t * D * 0.5), off + Vector3(s * W * 0.5, 0, t * (D * 0.5 - 0.032)), 0.014, IRON, STEEL)
				c.rod(off + Vector3(s * (W * 0.5 - 0.03), 0, t * D * 0.5), off + Vector3(s * (0.2 + 0.03 * t), 0, t * D * 0.5), 0.014, IRON, STEEL)
				wire(c, Vector3(s * (0.19 + 0.02 * t), -0.016, t * 0.11), Vector3(s * W * 0.5, -0.016, t * 0.11), 0.011, off)
			for x: float in [0.264, 0.22]:
				wire(c, Vector3(s * x, 0, -D * 0.5), Vector3(s * x, 0, D * 0.5 if x > 0.23 else 0.05), 0.0095, off)
			cloth(c, s, off))
	for i in 5:
		Bits.chunk(k, Vector3(0.02, 0.02, 0.2), Vector3([-0.13, 0.13, -0.05, 0.16, -0.17][i], 0.03, [-0.2, -0.16, 0.24, 0.2, 0.2][i]), Vector3(0, 50 * i - 70, 0), func(c: PropKit) -> void:
			wire(c, Vector3(0, 0, -0.22), Vector3(0.012, 0, -0.06), 0.0095, Vector3(0, 0, 0.12))
			wire(c, Vector3(0.012, 0, -0.06), Vector3(-0.02, 0.01, 0.0), 0.0095, Vector3(0, 0, 0.12)))
