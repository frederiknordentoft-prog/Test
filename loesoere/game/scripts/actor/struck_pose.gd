class_name StruckPose
extends RefCounted
## What a blow does to a standing body. On the tick it lands only the part that was hit is driven in, and the head and
## the shoulders go the way the blow swept; the hips and the feet have not heard of it yet. From the next tick it runs on
## through him, joint by joint, and dies out. Where it hit, which way and how heavy it was decide all of it.

## For the whole blow; a lighter one gets a share of it. x: in the belly, y: in the head or chest.
const PUSH := Vector2(0.14, 0.13)           ## how far the place that was hit is driven along the blow, m
const HIPS_MOST := Vector2(0.2, 0.05)       ## the hips go no further than this for it, m
const HIPS_HEAVY := 0.11                    ## but something heavy takes them along
const SINK := Vector2(0.07, 0.03)           ## and how far down the knees let them, m
const BEND := {                             ## tipped away along the blow (minus: over it), degrees in each joint
	"Hips": Vector2(-12.0, 9.0), "Spine": Vector2(-10.0, 12.0), "Chest": Vector2(0.0, 9.0),
	"UpperChest": Vector2(0.0, 9.0), "Head": Vector2(-16.0, 30.0),
}
## How much of that is there on that tick, and how long after it the rest has come, s.
const FIRST := {
	"Hips": Vector2(1.0, 0.1), "Spine": Vector2(1.0, 0.5), "Chest": Vector2(1.0, 0.6),
	"UpperChest": Vector2(1.0, 0.7), "Head": Vector2(0.6, 1.0),
}
const PEAK := {"Head": 0.03, "UpperChest": 0.06, "Chest": 0.08, "Spine": 0.1, "Hips": 0.14}
const FADE := 0.3                           ## and then he gets it back over this long, s
const CHEST := 0.55                         ## from here up, of the way from the hips to the head, he is bent back
const TWIST := 4.4                          ## how much he turns for a blow beside the middle of him, radians per m
const SWEEP := 0.5                          ## and for one that sweeps straight across the front of him, radians
const TWIST_MAX := 1.0
const TWIST_SHARE := {"Hips": 0.3, "Spine": 0.2, "Chest": 0.2, "UpperChest": 0.3, "Head": 0.25}
const HEAVY_KG := 8.0
const HEAVY := {"Hips": 0.6, "Spine": 0.3}  ## that much more of it is there at once when the thing is heavy
const FACE := Vector2(1.2, 1.36)            ## between these heights above his feet a blow goes from the chest to the head, m
const FACE_HEAD := Vector2(0.8, 1.35)       ## which gets more of it the higher it lands
const FACE_TRUNK := Vector2(1.15, 0.65)     ## and his back less
const ARM := 0.42                           ## how far out from the shoulder a hand is thrown, m
const FLING_S := 0.1                        ## both are out there within this, s
const ARM_HIT := Vector2(0.24, 0.2)         ## how far the arm that was in the way is knocked along the blow and down, m
const LEG_HIT := 0.18                       ## and how far a leg that something is swung at goes with it from under him, m
const ANKLE := 0.09                         ## how high the foot's joint is above the floor, m
const GOES_ON := 0.8                        ## of the speed that took him into the pose of the hit so much is left the tick after
const SINKS_ON := 0.2                       ## but down it hardly goes on: his legs hold him yet
const KEEPS := 0.65                         ## and no more than this of it once the push has spread through him
const FASTEST := 8.0                        ## m/s
const SLOWEST := 2.0                        ## though something as light as a jab still gets him this fast, m/s
const HEAD_M := 0.2                         ## and his head gets no further than this on that tick: the rest of it comes on the next
const TURNS := 12.0                         ## rad/s
const ORDER: Array[String] = ["Hips", "Spine", "Chest", "UpperChest", "Head"]

var _high := 1.0                ## 1: hit in the chest or the head, 0: in the belly
var _doll: ActiveRagdoll
var _e: HitEvent
var _amount := 1.0
var _way := Vector3.BACK        ## which way it drives him (world)
var _twist := 0.0
var _heavy := 0.0
var _face := 0.0
var _from := {}                 ## physical bone -> where it was when it was hit
var _fast := {}                 ## and how fast it went on the tick it was, m/s
var _leg := ""                  ## side of the leg that was struck, if it goes with it


## `amount`: 0 nothing, 1 the hardest blow.
func _init(doll: ActiveRagdoll, e: HitEvent, amount: float) -> void:
	_doll = doll
	_e = e
	_amount = amount
	for n: String in doll.bones:
		var pb := doll.bones[n] as PhysicalBone3D
		_from[n] = pb.global_transform * pb.body_offset.affine_inverse()
	var p := e.prop as Prop
	_heavy = 1.0 if e.kg >= HEAVY_KG else 0.0
	if e.swing and "Leg" in e.bone:
		_leg = "Left" if String(e.bone).begins_with("Left") else "Right"
	_way = e.way()
	var hips: Vector3 = (_from["Hips"] as Transform3D).origin
	# he can only fold over what does not reach up in front of his chest
	var top := e.point.y if p == null or e.shot else maxf(e.point.y, (p.global_transform * p.bounds()).end.y)
	var ahead := (_from["UpperChest"] as Transform3D).basis.z.slide(Vector3.UP).normalized()
	# from behind, the chest goes and the head stays: that way he bends over the blow wherever it lands
	_high = 0.0 if inverse_lerp(hips.y, (_from["Head"] as Transform3D).origin.y, top) < CHEST or _way.dot(ahead) > 0.3 else 1.0
	_face = smoothstep(FACE.x, FACE.y, e.point.y - ((_from["LeftFoot"] as Transform3D).origin.y + (_from["RightFoot"] as Transform3D).origin.y) * 0.5 + ANKLE)
	var at := (e.point - hips).slide(Vector3.UP)
	var across := ahead.cross(e.swing.slide(Vector3.UP).normalized()).y * clampf(at.dot(ahead) / 0.15, -1.0, 1.0)
	_twist = clampf(at.cross(_way).y * TWIST + across * SWEEP, -TWIST_MAX, TWIST_MAX)


## How far a joint is turned (world), as a share of what the blow does to it. `t`: s since then, less than 0 on the tick it lands.
func turn(n: String, share: float) -> Quaternion:
	var b: float = _pick(BEND[n]) * lerpf(1.0, _of(FACE_HEAD if n == "Head" else FACE_TRUNK, _face), _high)
	return (Quaternion(Vector3.UP.cross(_way), deg_to_rad(b) * _amount * share)
		* Quaternion(Vector3.UP, _twist * float(TWIST_SHARE[n]) * _amount * share))


## What is there on the tick it lands.
func at_once(n: String) -> float:
	return minf(_pick(FIRST[n]) + float(HEAVY.get(n, 0.0)) * _heavy, 1.0)


func share(n: String, t: float) -> float:
	var first := at_once(n)
	var peak: float = PEAK[n]
	return lerpf(first, 1.0, smoothstep(0.0, peak, t)) * (1.0 - smoothstep(peak, peak + FADE, t))


## The pose of the hit: puts every physical bone where it is then. `all`: how far the rest of him has got after the
## place that was hit.
func hold(all: float) -> void:
	var sk := _doll.skeleton
	var inv := sk.global_transform.affine_inverse()
	var order: Array = _doll.bones.keys()
	order.sort_custom(func(a: String, b: String) -> bool: return sk.find_bone(a) < sk.find_bone(b))
	for n: String in order:
		var at := inv * (_from[n] as Transform3D)
		if n == "Hips":
			sk.set_bone_pose_position(sk.find_bone(n), at.origin)
		_turn_to(sk, n, at.basis)
	var legs := _legs(sk)
	var d := inv.basis * _way
	var hit := inv * _e.point
	var struck := _pose(sk, _e.bone)
	for n in ORDER:
		_turn_to(sk, n, inv.basis * Basis(turn(n, at_once(n) * all)) * sk.global_basis * _pose(sk, n).basis)
	# the rest of him follows from where that place ends up, so what struck him stays against it (he never comes at it)
	var moved := (_pose(sk, _e.bone) * struck.affine_inverse() * hit - hit).dot(d)
	var most := maxf(_pick(HIPS_MOST), HIPS_HEAVY * _heavy)
	var hips := _pose(sk, "Hips").origin
	hips += d * clampf(_pick(PUSH) * _amount - moved, -most * _amount * (1.0 - _high), most * _amount) + Vector3.DOWN * _pick(SINK) * _amount * all
	sk.set_bone_pose_position(sk.find_bone("Hips"), hips)
	_sweep_leg(sk, legs, all)
	_stand(sk, legs)
	for side: String in ["Left", "Right"]:
		if String(_e.bone).begins_with(side):
			# the arm that was in the way goes with the blow
			_arm(sk, side, _pose(sk, side + "Hand").origin + d * ARM_HIT.x + Vector3.DOWN * ARM_HIT.y, _amount)
		else:
			_fling(sk, side, _amount * all * 0.75)
	for n: String in order:
		var pb := _doll.bones[n] as PhysicalBone3D
		pb.global_transform = (sk.global_transform * _pose(sk, n) * pb.body_offset).orthonormalized()


## It lands: into the pose `share` of the way, and every part goes on the way it was driven, with the speed it got there at.
func strike(share: float) -> void:
	hold(share)
	var whole := _head_gone()
	if whole > HEAD_M:
		hold(0.0)
		var least := _head_gone()
		hold(share * clampf(inverse_lerp(least, whole, HEAD_M), 0.0, 1.0))
	for n: String in _from:
		var pb := _doll.bones[n] as PhysicalBone3D
		var was := (_from[n] as Transform3D) * pb.body_offset
		var v := (pb.global_position - was.origin) * 60.0
		_fast[n] = v.length()
		v.y *= SINKS_ON
		pb.linear_velocity = (v * GOES_ON).limit_length(FASTEST)
		pb.angular_velocity = (FallGuide._between(was.basis.orthonormalized(), pb.global_basis) * 60.0 * GOES_ON).limit_length(TURNS)
	# folded over it his head and back come forward, but all of him together never goes against the blow
	var on := 0.0
	var kg := 0.0
	for pb: PhysicalBone3D in _doll.bones.values():
		on += pb.linear_velocity.dot(_way) * pb.mass
		kg += pb.mass
	if on < 0.0:
		for pb: PhysicalBone3D in _doll.bones.values():
			pb.linear_velocity -= _way * on / kg


func _head_gone() -> float:
	var pb := _doll.bones["Head"] as PhysicalBone3D
	return (pb.global_transform * pb.body_offset.affine_inverse()).origin.distance_to((_from["Head"] as Transform3D).origin)


## What was hit is fastest when it is: whatever pushes it after that only keeps it going.
func slows(n: StringName) -> void:
	var pb := _doll.bones.get(String(n)) as PhysicalBone3D
	if pb and _fast.has(String(n)):
		pb.linear_velocity = pb.linear_velocity.limit_length(maxf(float(_fast[String(n)]) * KEEPS, SLOWEST))
		pb.angular_velocity = pb.angular_velocity.limit_length(TURNS * KEEPS)


## Which way it drives him (world, level, of length 1).
func way() -> Vector3:
	return _way


## `t` s after that: the pose the muscles aim for is bent the same way, joint after joint. False when over.
func run_on(t: float) -> bool:
	if t > float(PEAK["Hips"]) + FADE:
		return false
	var sk := _doll.skeleton
	var inv := sk.global_transform.affine_inverse()
	var legs := _legs(sk)
	for n in ORDER:
		_turn_to(sk, n, inv.basis * Basis(turn(n, share(n, t))) * sk.global_basis * _pose(sk, n).basis)
	_sweep_leg(sk, legs, 1.0 - smoothstep(0.0, float(PEAK["Hips"]) + FADE, t))
	_stand(sk, legs)
	return true


## The leg that was struck is not nailed to the floor: foot and knee go along with the thing.
func _sweep_leg(sk: Skeleton3D, legs: Dictionary, all: float) -> void:
	if _leg == "":
		return
	var off := sk.global_basis.inverse() * _way * LEG_HIT * _amount * all
	legs[_leg] = [(legs[_leg][0] as Transform3D).translated(off), (legs[_leg][1] as Vector3) + off]


## Both arms are left behind by a body that is knocked away under them.
func fling(t: float) -> void:
	for side: String in ["Left", "Right"]:
		_fling(_doll.skeleton, side, _amount * smoothstep(0.0, FLING_S, t))


func _fling(sk: Skeleton3D, side: String, w: float) -> void:
	var ahead := _pose(sk, "UpperChest").basis.z.slide(Vector3.UP).normalized()
	var out := ahead.cross(Vector3.UP) * (-1.0 if side == "Left" else 1.0)
	var way := out * _pick(Vector2(0.5, 1.5)) + ahead * 0.5 - sk.global_basis.inverse() * _way * 0.5 + Vector3.UP * _pick(Vector2(-0.5, -0.1))
	_arm(sk, side, _pose(sk, side + "UpperArm").origin + way.normalized() * ARM, w)


static func _arm(sk: Skeleton3D, side: String, hand: Vector3, w: float) -> void:
	var out := _pose(sk, "UpperChest").basis.x.slide(Vector3.UP).normalized() * (1.0 if side == "Left" else -1.0)
	LimbIK.solve(sk, sk.find_bone(side + "UpperArm"), sk.find_bone(side + "LowerArm"), sk.find_bone(side + "Hand"), hand, Vector3.DOWN + out * 0.7, null, w)


func _pick(v: Vector2) -> float:
	return _of(v, _high)


static func _of(v: Vector2, x: float) -> float:
	return lerpf(v.x, v.y, x)


## Where the feet and knees are, to stand on them again after the hips have moved.
static func _legs(sk: Skeleton3D) -> Dictionary:
	var out := {}
	for side: String in ["Left", "Right"]:
		out[side] = [_pose(sk, side + "Foot"), _pose(sk, side + "LowerLeg").origin]
	return out


static func _stand(sk: Skeleton3D, legs: Dictionary) -> void:
	var ahead := _pose(sk, "Hips").basis.z.slide(Vector3.UP).normalized()
	for side: String in legs:
		var foot: Transform3D = legs[side][0]
		var hip := _pose(sk, side + "UpperLeg").origin
		var pole := (legs[side][1] as Vector3) - (hip + foot.origin) * 0.5 + ahead * 0.1
		LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), sk.find_bone(side + "Foot"), foot.origin, pole, foot.basis.orthonormalized())


static func _pose(sk: Skeleton3D, bone: StringName) -> Transform3D:
	return sk.get_bone_global_pose(sk.find_bone(bone))


## Turns a bone in its joint until it stands as `to` (skeleton space).
static func _turn_to(sk: Skeleton3D, bone: String, to: Basis) -> void:
	var i := sk.find_bone(bone)
	var p := sk.get_bone_parent(i)
	var from := sk.get_bone_global_pose(p).basis if p >= 0 else Basis.IDENTITY
	sk.set_bone_pose_rotation(i, (from.orthonormalized().inverse() * to.orthonormalized()).get_rotation_quaternion())
