extends RefCounted
const BITE := 0.06
const SHOVE := 0.6
const MAT := Defs.Mat.PAPER
const DATA := {"navn": "Papskærm", "kg": 0.5, "greb": "ONE_HAND", "faeste": "NONE", "slag": 2, "kast_ms": 13.8, "traek": "BAIT+FAST", "pris_kr": 5}
const Tv := preload("res://props/dummy_tv/build.gd")

## The front, torn off the box: the picture is still on it.
static func build(k: PropKit) -> void:
	Tv.front(k, Vector3.ZERO)
	for i in 6:
		k.box(Vector3(0.09, 0.07, 0.016), Vector3(-0.26 + 0.1 * i, 0.22 + 0.015 * (i % 2), 0), Tv.EDGE, {"rot": Vector3(-12, 0, 25 + 31 * i)})
	k.wear()
	k.box(Vector3(0.016, 0.34, 0.012), Vector3(-0.02, 0, 0.026), Tv.EDGE, {"rot": Vector3(0, 0, 28)})
	k.box(Vector3(0.12, 0.13, 0.02), Vector3(-0.25, 0.15, 0.026), Tv.EDGE, {"rot": Vector3(0, 0, 40)})
	k.solid_box(Vector3(Tv.W, Tv.H, 0.04))
	k.grip_a(Vector3(0, -Tv.H * 0.5 + 0.03, 0), Vector3(0, 1, 0), Vector3(0, 0, 1))

static func build_broken(k: PropKit) -> void:
	for i in 7:
		k.piece(Vector3(0.08, 0.16 + 0.03 * (i % 3), 0.014), Vector3(-0.27 + 0.09 * i, 0.06 * (i % 2), 0), Tv.BARS[i] if i % 2 else Tv.CARD, {"rot": Vector3(0, 0, 14 * (i % 3) - 14)})
