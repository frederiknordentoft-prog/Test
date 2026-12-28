class_name Recoil
extends RefCounted
## What a blow does to the player. The head goes first, on the tick it lands; then the shoulders are turned and
## tipped after it, the hips, and last a foot goes out to catch them. Laid over whatever he is doing, so he has himself
## back long before it has died out.

## For the hardest fist. x: in the belly, y: in the head.
const TIP := {                              ## tipped along the blow (minus: over it), degrees in each joint
	"Hips": Vector2(-10.0, 6.0), "Spine": Vector2(-12.0, 9.0), "Chest": Vector2(-10.0, 11.0),
	"UpperChest": Vector2(-6.0, 9.0), "Head": Vector2(-6.0, 26.0),
}
const TURN := {"Hips": 16.0, "Spine": 8.0, "Chest": 9.0, "UpperChest": 9.0, "Head": 22.0}  ## round, by one across his face, degrees
const HELD := {"Hips": 0.16, "Spine": 0.3, "Chest": 0.42, "UpperChest": 0.5, "Head": 0.65}  ## there on the tick it lands
const PEAK := {"Head": 0.1, "UpperChest": 0.1, "Chest": 0.1, "Spine": 0.11, "Hips": 0.15}  ## s after it
const SLOWS := 0.5                          ## fast at first, slower and slower, as in ease()
const FADE := 0.42                          ## and back in his guard after this long, s
const HIPS_OUT := 0.26                      ## how far the hips go with it, m
const SINK := 0.12                          ## and down over the foot that catches them, m
const STEP := 0.24                          ## how far out that foot is put, m
const STEP_AT := 0.03                       ## s after it landed
const STEP_TICKS := 5
const ARM := 0.49                           ## how far from the shoulder a hand is flung, m
const FLUNG := 1.4                          ## the arms go further of the way there than the blow is hard
## With his arms full he goes further down under it, and it is left behind over him: it tips back the way the blow came from,
## swings over to the other side, and he has it again.
const LOAD_SINK := 0.12                     ## so much further down, m
const LOAD_TIPS := 26.0                     ## degrees
const LOAD_SWINGS := Vector2(0.5, 4.0)      ## there and back again, s, and how fast it dies out
## A man in them is driven in to his chest on arms that give, turned about by one off the middle of him, and pushed out again.
const LEANS := 0.45                         ## and he leans back against him already: only so much of TIP is left to give
const DRIVEN_IN := 0.28                     ## m
const DRIVEN_S := Vector2(0.05, 0.4)        ## until he is all the way in, and until his arms are out again, s
const HURRY := 3.0                          ## so much quicker it dies out when he is on his way again

var _way: Vector3                           ## which way it drives him (world)
var _amount: float
var _high: float
var _t := -1.0                              ## s since he began to give way for it; less than 0 on the tick it landed
var _left := false                          ## which foot catches him
var _stepped := false
var _loaded := false
var turns := INF                            ## he has a man in his arms, and the blow turns him so far round, radians


## `amount`: 0 nothing, 1 the hardest fist.
func _init(way: Vector3, amount: float, high: bool, loaded := false) -> void:
	_loaded = loaded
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
	return lerpf(HELD[n], 1.0, ease(clampf(_t / peak, 0.0, 1.0), SLOWS)) * (1.0 - smoothstep(peak, peak + FADE, _t)) * _amount


## Bends the pose that is on the skeleton. `root`: the actor's own basis.
func bend(sk: Skeleton3D, root: Basis, planter: FootPlanter) -> void:
	var way := root.inverse() * _way
	var legs := StruckPose._legs(sk)
	var axis := Vector3.UP.cross(way)
	for n in StruckPose.ORDER:
		var w := _share(n)
		var tip: Vector2 = TIP[n]
		var q := Quaternion(axis, deg_to_rad(lerpf(tip.x, tip.y, _high)) * w * (LEANS if is_finite(turns) else 1.0)) * Quaternion(Vector3.UP, deg_to_rad(TURN[n]) * way.x * w)
		StruckPose._turn_to(sk, n, Basis(q) * StruckPose._pose(sk, n).basis)
	var w := _share("Hips")
	sk.set_bone_pose_position(sk.find_bone("Hips"), StruckPose._pose(sk, "Hips").origin + (way * HIPS_OUT + Vector3.DOWN * (SINK + (LOAD_SINK if _loaded else 0.0))) * w)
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
	for side: String in ["Left", "Right"] if not _loaded else []:
		var out := Vector3.RIGHT * (1.0 if side == "Left" else -1.0)
		var lead := clampf(way.dot(out) + 0.5, 0.0, 1.0)
		var to := (out * lerpf(0.35, 1.0, lead) + Vector3.BACK * lerpf(0.9, -0.1, lead) + Vector3.UP * lerpf(-0.75, 0.0, lead)).normalized()
		StruckPose._arm(sk, side, StruckPose._pose(sk, side + "UpperArm").origin + to * ARM, minf(_share("Chest") * FLUNG, 1.0))


## The thing in both his arms, `at` (of him): it hangs over against the blow, and then after him.
func tips(at: Transform3D, root: Basis) -> Transform3D:
	if is_finite(turns):
		var in_now := lerpf(0.5, 1.0, smoothstep(0.0, DRIVEN_S.x, _t)) * (1.0 - smoothstep(DRIVEN_S.x, DRIVEN_S.y, _t)) * _amount
		return Transform3D(Basis(Vector3.UP, turns * in_now) * at.basis, at.origin + root.inverse() * _way * DRIVEN_IN * in_now)
	if not _loaded:
		return at
	var t := maxf(_t, 0.0)
	var far := LOAD_TIPS * _amount * lerpf(0.4, 1.0, smoothstep(0.0, PEAK["UpperChest"], t)) * cos(t * TAU / LOAD_SWINGS.x) * exp(-t * LOAD_SWINGS.y)
	return Transform3D(Basis(Vector3.UP.cross(root.inverse() * _way), deg_to_rad(-far)) * at.basis, at.origin)
