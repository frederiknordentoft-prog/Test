class_name Recoil
extends RefCounted
## What a blow does to the player. The head goes first, while the hit stop holds him; then the shoulders are turned and
## tipped after it, the hips, and last a foot goes out to catch them. Laid over whatever he is doing, so he has himself
## back long before it has died out.

## For the hardest fist. x: in the belly, y: in the head.
const TIP := {                              ## tipped along the blow (minus: over it), degrees in each joint
	"Hips": Vector2(-10.0, 10.0), "Spine": Vector2(-12.0, 12.0), "Chest": Vector2(-10.0, 11.0),
	"UpperChest": Vector2(-6.0, 9.0), "Head": Vector2(-6.0, 26.0),
}
const TURN := {"Hips": 16.0, "Spine": 8.0, "Chest": 9.0, "UpperChest": 9.0, "Head": 22.0}  ## round, by one across his face, degrees
const HELD := {"Hips": 0.08, "Spine": 0.25, "Chest": 0.4, "UpperChest": 0.55, "Head": 0.8}  ## there while the hit stop holds him
const PEAK := {"Head": 0.04, "UpperChest": 0.07, "Chest": 0.09, "Spine": 0.11, "Hips": 0.15}  ## s after it
const FADE := 0.42                          ## and back in his guard after this long, s
const HIPS_OUT := 0.13                      ## how far the hips go with it, m
const SINK := 0.1                           ## and down over the foot that catches them, m
const STEP := 0.34                          ## how far out that foot is put, m
const STEP_AT := 0.03                       ## s after the hit stop
const STEP_TICKS := 7
const ARM := 0.49                           ## how far from the shoulder a hand is flung, m
const FLUNG := 1.4                          ## the arms go further of the way there than the blow is hard
const HURRY := 3.0                          ## so much quicker it dies out when he is on his way again

var _way: Vector3                           ## which way it drives him (world)
var _amount: float
var _high: float
var _t := -1.0                              ## s since the hit stop let him go; less than 0 in it
var _left := false                          ## which foot catches him
var _stepped := false


## `amount`: 0 nothing, 1 the hardest fist.
func _init(way: Vector3, amount: float, high: bool) -> void:
	_way = way.slide(Vector3.UP).normalized()
	_amount = amount
	_high = 1.0 if high else 0.0


func let_go() -> void:
	_t = maxf(_t, 0.0)


## False when it is over.
func advance(delta: float, on_his_way: bool) -> bool:
	if _t >= 0.0:
		_t += delta * (HURRY if on_his_way else 1.0)
	return _t < float(PEAK["Hips"]) + FADE


func _share(n: String) -> float:
	var peak: float = PEAK[n]
	return lerpf(HELD[n], 1.0, smoothstep(0.0, peak, _t)) * (1.0 - smoothstep(peak, peak + FADE, _t)) * _amount


## Bends the pose that is on the skeleton. `root`: the actor's own basis.
func bend(sk: Skeleton3D, root: Basis, planter: FootPlanter) -> void:
	var way := root.inverse() * _way
	var legs := StruckPose._legs(sk)
	var axis := Vector3.UP.cross(way)
	for n in StruckPose.ORDER:
		var w := _share(n)
		var tip: Vector2 = TIP[n]
		var q := Quaternion(axis, deg_to_rad(lerpf(tip.x, tip.y, _high)) * w) * Quaternion(Vector3.UP, deg_to_rad(TURN[n]) * way.x * w)
		StruckPose._turn_to(sk, n, Basis(q) * StruckPose._pose(sk, n).basis)
	var w := _share("Hips")
	sk.set_bone_pose_position(sk.find_bone("Hips"), StruckPose._pose(sk, "Hips").origin + (way * HIPS_OUT + Vector3.DOWN * SINK) * w)
	if _t >= STEP_AT:
		if not _stepped:
			# the foot on the side he goes to
			_left = (legs["Left"][0] as Transform3D).origin.dot(way) > (legs["Right"][0] as Transform3D).origin.dot(way)
			planter.step_out(_left, STEP_TICKS)
			_stepped = true
		var side := "Left" if _left else "Right"
		legs[side][0] = (legs[side][0] as Transform3D).translated(way * STEP * _amount * (1.0 - smoothstep(PEAK["Hips"], float(PEAK["Hips"]) + FADE, _t)))
	StruckPose._stand(sk, legs)
	# the hand he falls towards flies out, the other is left behind across him
	for side: String in ["Left", "Right"]:
		var out := Vector3.RIGHT * (1.0 if side == "Left" else -1.0)
		var lead := clampf(way.dot(out) + 0.5, 0.0, 1.0)
		var to := (out * lerpf(0.35, 1.0, lead) + Vector3.BACK * lerpf(0.9, -0.1, lead) + Vector3.UP * lerpf(-0.75, 0.0, lead)).normalized()
		StruckPose._arm(sk, side, StruckPose._pose(sk, side + "UpperArm").origin + to * ARM, minf(_share("Chest") * FLUNG, 1.0))
