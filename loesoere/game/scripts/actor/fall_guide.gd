class_name FallGuide
extends RefCounted
## The first part of a fall, from the pose of the hit until he is too far over to save himself: the hips give, a foot goes
## out to catch him and does not, and he turns the way the blow turned him. After that physics has him, with the speed
## he has by then. What hit him decides how he goes down.

enum Why {
	HURLED,        ## something heavy: carried off along the blow faster than his feet can follow, and down on his back
	DRIVEN,        ## a bare blow: backwards over a late step, and down on his seat
	SPUN,          ## something light swept across him: round on the spot, and over on his side
	DROPPED,       ## something comes down on his head: the legs go, down on his knees where he stands, then over
	REELED,        ## something short swung at his head: it goes first and has him off his heels, away from the one who struck
	PRESSED,       ## something falls on him: straight down under it
}

## [s, hips along the way (m), hips above the floor (m), tipped along the way (deg), share of the turn, back bent (deg, minus: over the blow)]
const KEYS := {
	Why.HURLED: [[0.08, 0.36, 0.79, 10.0, 0.35, 8.0], [0.18, 0.8, 0.72, 24.0, 0.75, 2.0], [0.3, 1.2, 0.47, 46.0, 1.0, -8.0], [0.39, 1.42, 0.22, 60.0, 1.0, -14.0]],
	Why.DRIVEN: [[0.1, 0.22, 0.78, 14.0, 0.4, 8.0], [0.2, 0.44, 0.7, 14.0, 0.8, -10.0], [0.32, 0.68, 0.46, 12.0, 1.0, -26.0], [0.43, 0.84, 0.2, 32.0, 1.0, -24.0]],
	Why.SPUN: [[0.07, 0.24, 0.79, 18.0, 0.4, 10.0], [0.17, 0.6, 0.66, 32.0, 0.9, 4.0], [0.31, 1.0, 0.3, 62.0, 1.0, 0.0]],
	Why.DROPPED: [[0.07, 0.02, 0.72, 10.0, 0.1, -2.0], [0.2, -0.02, 0.47, 2.0, 0.5, -22.0], [0.32, 0.02, 0.43, 12.0, 0.8, -26.0], [0.5, 0.16, 0.28, 52.0, 1.0, -14.0]],
	Why.REELED: [[0.06, 0.2, 0.8, 12.0, 0.3, 14.0], [0.16, 0.62, 0.74, 24.0, 0.7, 10.0], [0.28, 1.0, 0.5, 42.0, 1.0, -4.0], [0.38, 1.22, 0.24, 58.0, 1.0, -12.0]],
	Why.PRESSED: [[0.07, 0.0, 0.7, 6.0, 0.0, -14.0], [0.17, 0.02, 0.4, 28.0, 0.5, -16.0], [0.29, 0.06, 0.14, 72.0, 1.0, -8.0]],
}
const STEP := {Why.HURLED: 0.72, Why.DRIVEN: 0.66, Why.SPUN: 0.58, Why.REELED: 0.66}     ## how far along the way the foot that should catch him lands, m
const STEP_S := 0.19
const LAG := 0.05               ## the blow reaches his hips this long after his head, s
const LAG_HURLED := 0.015       ## something heavy or a pole that takes him along has them already
const TRAIL := Vector2(0.62, 0.4)       ## hurled or reeling, a foot is pulled along when the hips are this far past it: the one left standing, the one that stepped, m
const TRAIL_LIFT := Vector2(0.3, 0.06) ## and comes this far off the floor
const REACH := Vector2(0.08, 0.25)     ## from when to when his arms turn from flying out to reaching for the floor, s
const STEP_LAG := 0.03          ## and his foot this long after them
const STEP_LIFT := 0.13
const STANCE := 0.11            ## that foot from the line he goes along, m
const HEAVY_KG := 8.0
const HIGH := 1.28              ## a blow this high above the floor is one on the head, guard or not
const TURN := 600.0             ## degrees he is turned per m the blow goes past where he stands
const TURN_MAX := 110.0
const NS := 110.0               ## the blow the keys are made for; harder ones send him further
const MAN_KG := 60.0            ## what weighs as much as he does goes down with him,
const MAN_FAR := 0.85           ## and he gets no further than this share of it
const PULL := 18.0              ## how fast the body is brought into the pose, 1/s
const HOLD := 0.6               ## and how firmly
const TAKES_OVER_S := 0.1       ## first he goes with the speed the blow left him; it is brought into the pose little by little over this long
const LET_GO_S := 0.1           ## the last of it is let go over this long
const FASTEST := 7.0            ## m/s
const LOST := 0.35              ## something is in the way when the hips are this far behind: physics has him, m
const WALL := 0.4               ## and when his hips come this near one, m
const TRUNK := {"Spine": 0.4, "Chest": 0.3, "UpperChest": 0.3, "Head": 0.5}

var why: Why
var _doll: ActiveRagdoll
var _t := 0.0
var _way := Vector3.BACK        ## where he falls
var _turn := 0.0
var _far := 1.0
var _floor := 0.0
var _room := INF               ## how far his hips can go that way before there is a wall
var _hips := Transform3D.IDENTITY
var _back := {}                 ## trunk bone -> how it is turned in its joint at the hit
var _foot := {}                 ## side -> its ankle at the hit
var _step := ""                 ## side of the foot that goes out
var _was := {}
var _struck: StruckPose         ## the blow still on its way through his back
var _braces := false
var _lag := 0.0


static func reason(e: HitEvent, floor_y: float) -> Why:
	if e.kg <= 0.0:
		return Why.DRIVEN
	if is_instance_valid(e.prop) and (e.prop as Prop).owns_hits:
		return Why.PRESSED
	if e.kg >= HEAVY_KG:
		return Why.HURLED
	if e.bone == &"Head" or e.point.y - floor_y > HIGH:
		return Why.REELED if e.across else Why.DROPPED
	return Why.SPUN


## From where the body is now. The ragdoll has been let go already.
func _init(doll: ActiveRagdoll, e: HitEvent, floor_y: float, struck: StruckPose = null) -> void:
	_doll = doll
	_floor = floor_y
	why = reason(e, floor_y)
	_struck = struck if why != Why.PRESSED else null
	_lag = LAG_HURLED if why in [Why.HURLED, Why.SPUN] else LAG
	_t = -_lag if _struck else 0.0
	var push := (e.swing.slide(Vector3.UP).normalized() + e.direction * 0.4).normalized()
	_way = push
	_far = clampf(e.impulse_ns * e.into_him / e.power / NS, 0.85, 1.25) * sqrt(e.power)
	if e.kg >= MAN_KG:
		_far = MAN_FAR
	_hips = _bone("Hips")
	for n: String in TRUNK:
		_back[n] = _bone(_doll.physical_parent(n)).basis.inverse() * _bone(n).basis
	for side: String in ["Left", "Right"]:
		_foot[side] = _bone(side + "Foot")
	# about his feet: the hit has already driven the rest of him out of line
	var stands := (_foot["Left"] as Transform3D).origin.lerp((_foot["Right"] as Transform3D).origin, 0.5)
	_turn = clampf((e.point - stands).slide(Vector3.UP).cross(push).y * TURN, -TURN_MAX, TURN_MAX)
	if STEP.has(why):
		# spun, he steps out with the leg on the side he goes to; driven back, with the one behind
		var out := (_hips.basis.x.rotated(Vector3.UP, deg_to_rad(_turn)) if why == Why.SPUN else
			(_foot["Left"] as Transform3D).origin - (_foot["Right"] as Transform3D).origin).dot(_way)
		_step = "Left" if out > 0.0 else "Right"
	var end := _hips.origin + _way * 3.0
	var hit := doll.skeleton.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(_hips.origin, end, Layers.WORLD))
	if not hit.is_empty():
		_room = _hips.origin.distance_to(hit["position"]) - WALL
	_braces = _doll._brace > 0.0
	_doll._live = true              # the muscles work towards the pose below too
	if _struck:
		# and he is off that way at once, the hips and what stands on them, his legs dragged after
		var off := _way * minf(float(KEYS[why][0][1]) * _far / float(KEYS[why][0][0]), FASTEST)
		for n: String in ["Hips", "Spine", "Chest", "UpperChest", "Head"]:
			var pb := _doll.bones[n] as PhysicalBone3D
			pb.linear_velocity += _way * maxf(off.length() - pb.linear_velocity.dot(_way), 0.0)


## One tick on. False when physics has him.
func step(delta: float) -> bool:
	_t += delta
	var keys: Array = KEYS[why]
	var last: Array = keys[-1]
	if _t > float(last[0]) or (_t > 0.05 and _was.has("Hips") and (_was["Hips"] as Transform3D).origin.distance_to((_doll.bones["Hips"] as Node3D).global_position) > LOST):
		return false
	var now := _at(keys)
	if float(now[0]) * _far > _room:
		return false
	var sk := _doll.skeleton
	var root := sk.get_bone_pose(sk.find_bone("Hips"))
	_pose(now)
	if _struck:
		# his arms fly out first; only then does he reach for the floor
		_struck.fling(_t + _lag)
		if _braces:
			_doll._brace = smoothstep(REACH.x, REACH.y, _t)
	var w := HOLD * clampf((float(last[0]) - _t) / LET_GO_S, 0.0, 1.0) * (smoothstep(0.0, TAKES_OVER_S, _t + _lag) if _struck else 1.0)
	for n: String in _doll.bones:
		if "Arm" in n:
			continue
		var pb := _doll.bones[n] as PhysicalBone3D
		var to := (sk.global_transform * StruckPose._pose(sk, n) * pb.body_offset).orthonormalized()
		var was: Transform3D = _was.get(n, to)
		_was[n] = to
		var v := (to.origin - was.origin) / delta + (to.origin - pb.global_position) * PULL
		pb.linear_velocity = pb.linear_velocity.lerp(v.limit_length(FASTEST), w)
		var spin := _between(was.basis, to.basis) / delta + _between(pb.global_basis.orthonormalized(), to.basis) * PULL
		pb.angular_velocity = pb.angular_velocity.lerp(spin.limit_length(16.0), w)
	# the muscles only read how each bone stands to the next; hips left out there would drag him off when he gets up
	sk.set_bone_pose(sk.find_bone("Hips"), root)
	return true


## [along, height, tip, turn, bend] at this moment.
func _at(keys: Array) -> Array:
	if _t <= 0.0:
		return [0.0, _hips.origin.y - _floor, 0.0, 0.0, 0.0]
	var a := [0.0, 0.0, _hips.origin.y - _floor, 0.0, 0.0, 0.0]
	for i in keys.size():
		var b: Array = keys[i]
		if _t <= float(b[0]):
			var before: Array = a if i == 0 else keys[i - 1]
			var after: Array = b if i + 1 == keys.size() else keys[i + 1]
			var older: Array = before if i <= 1 else keys[i - 2]
			if i == 1:
				older = a
			var x := inverse_lerp(float(before[0]), float(b[0]), _t)
			var out := []
			for k in range(1, 6):
				out.append(cubic_interpolate_in_time(before[k], b[k], older[k], after[k], x, float(b[0]) - float(before[0]),
					float(older[0]) - float(before[0]) if older != before else -0.1, float(after[0]) - float(before[0]) if after != b else float(b[0]) - float(before[0]) + 0.1))
			return out
	return (keys[-1] as Array).slice(1)


func _pose(p: Array) -> void:
	var sk := _doll.skeleton
	var inv := sk.global_transform.affine_inverse()
	var over := Vector3.UP.cross(_way)
	var turned := Basis(Vector3.UP, deg_to_rad(_turn * float(p[3])))
	# upright first, whichever way the hit had bent him; then tipped the way he falls
	var ahead := _hips.basis.z.slide(Vector3.UP).normalized()
	var upright := Basis(Vector3.UP.cross(ahead), Vector3.UP, ahead)
	var early := smoothstep(0.0, 0.15, _t)
	var hips := (turned * _hips.basis).slerp(Basis(over, deg_to_rad(float(p[2]))) * turned * upright, early)
	var at := _hips.origin + _way * float(p[0]) * _far
	at.y = _floor + float(p[1])
	sk.set_bone_pose_position(sk.find_bone("Hips"), inv * at)
	StruckPose._turn_to(sk, "Hips", inv.basis * hips)
	for n: String in TRUNK:
		var up := (sk.global_transform * StruckPose._pose(sk, _doll.physical_parent(n))).basis.orthonormalized()
		var rest := _rest(n)
		var to := Basis(over, deg_to_rad(float(p[4]) * float(TRUNK[n]))) * up * rest
		to = (up * (_back[n] as Basis)).slerp(to, early)
		if _struck:
			# what he was bent by it when it landed is in there already, less and less of it
			to = Basis(_struck.turn(n, _struck.share(n, _t + _lag) - _struck.share(n, -1.0) * (1.0 - early))) * to
		StruckPose._turn_to(sk, n, inv.basis * to)
	for side: String in ["Left", "Right"]:
		var foot: Transform3D = _foot[side]
		var left := 1.0 if side == "Left" else -1.0
		if side == _step:
			var x := smoothstep(0.0, 1.0, (_t - (STEP_LAG if _struck else 0.0)) / STEP_S)
			var out := (Basis(Vector3.UP, deg_to_rad(_turn)) * upright.x * left).slide(_way).slide(Vector3.UP).normalized()
			var down := _hips.origin + _way * float(STEP[why]) * _far + out * STANCE
			down.y = foot.origin.y
			foot = Transform3D(turned * foot.basis, foot.origin.lerp(down, x) + Vector3.UP * sin(PI * x) * STEP_LIFT)
		elif why == Why.DROPPED:
			# up on his toes as the knees come down in front of them
			foot.basis = Basis(ahead.cross(Vector3.DOWN).normalized(), deg_to_rad(-55.0) * smoothstep(0.05, 0.2, _t)) * foot.basis
			foot.origin += (Vector3.UP * 0.04 + _way * 0.1) * smoothstep(0.05, 0.2, _t)
		else:
			foot.basis = Basis(Vector3.UP, deg_to_rad(_turn * float(p[3]) * 0.6)) * foot.basis
		if why in [Why.HURLED, Why.REELED]:
			# nothing holds him: his feet leave the floor and come after the hips, toes up
			var last := side != _step
			var off := smoothstep(0.06, 0.3, _t)
			var behind := (at - foot.origin).dot(_way) - (TRAIL.x if last else TRAIL.y)
			foot.origin += _way * maxf(behind, 0.0) + Vector3.UP * (TRAIL_LIFT.x if last else TRAIL_LIFT.y) * off
			foot.basis = Basis(over, deg_to_rad(float(p[2]) * (1.0 if last else 0.6)) * off) * foot.basis
		var knee := (hips.z.slide(Vector3.UP).normalized() + Vector3.UP * 0.3 + hips.x * left * 0.2)
		LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), sk.find_bone(side + "Foot"), inv * foot.origin, inv.basis * knee, (inv.basis * foot.basis).orthonormalized())


func _rest(n: String) -> Basis:
	var sk := _doll.skeleton
	var a := sk.get_bone_global_rest(sk.find_bone(_doll.physical_parent(n))).basis.orthonormalized()
	return a.inverse() * sk.get_bone_global_rest(sk.find_bone(n)).basis.orthonormalized()


## Where a bone is in the world, from its body.
func _bone(n: String) -> Transform3D:
	var pb := _doll.bones[n] as PhysicalBone3D
	return (pb.global_transform * pb.body_offset.affine_inverse()).orthonormalized()


## The turn from one to the other, as axis * angle.
static func _between(a: Basis, b: Basis) -> Vector3:
	var q := (b * a.inverse()).get_rotation_quaternion()
	if q.w < 0.0:
		q = -q
	return q.get_axis() * q.get_angle() if q.w < 0.99999 else Vector3.ZERO
