extends RefCounted
## The run, made from the captured jog. That one is a leap at 6 m/s: a foot is down for an eighth of the cycle and the
## hips fall and rise 23 cm. Here the foot is on the floor long enough to carry him at 4.2 m/s, the rest of the cycle is
## still spent in the air, and the hips move half as much. Trunk, arms and the paths of the feet are the captured ones.

const DOWN := Vector2(0.04, 0.17)     ## the left foot is on the floor from here to here in the jog, share of the cycle
const STANCE := 0.25                  ## and for this share of the cycle in the run, from 0
const BOB := 0.5                      ## how much of the jog's rise and fall is left
const HIPS_M := 0.84                  ## round this height
const KEYS := 48


static func build(sk: Skeleton3D, jog: Animation) -> Animation:
	var a := Animation.new()
	a.length = jog.length
	a.loop_mode = Animation.LOOP_LINEAR
	var hips := sk.find_bone("Hips")
	var hips_track := -1
	for k in jog.get_track_count():
		a.add_track(jog.track_get_type(k))
		a.track_set_path(k, jog.track_get_path(k))
		if jog.track_get_type(k) == Animation.TYPE_POSITION_3D and _bone(sk, jog, k) == hips:
			hips_track = k
	for f in KEYS + 1:
		var from := _jog_time(f / float(KEYS)) * jog.length
		var to := a.length * f / KEYS
		sk.reset_bone_poses()
		for k in jog.get_track_count():
			var b := _bone(sk, jog, k)
			if b >= 0 and jog.track_get_type(k) == Animation.TYPE_ROTATION_3D:
				sk.set_bone_pose_rotation(b, jog.rotation_track_interpolate(k, from))
		var at := jog.position_track_interpolate(hips_track, from) * sk.motion_scale
		sk.set_bone_pose_position(hips, at)
		var feet := {}
		for side: String in ["Left", "Right"]:
			feet[side] = sk.get_bone_global_pose(sk.find_bone(side + "Foot"))
		at.y = lerpf(HIPS_M, at.y, BOB)
		sk.set_bone_pose_position(hips, at)
		for side: String in feet:
			var upper := sk.find_bone(side + "UpperLeg")
			var lower := sk.find_bone(side + "LowerLeg")
			var knee := sk.get_bone_global_pose(lower).origin
			var pole := knee - (sk.get_bone_global_pose(upper).origin + sk.get_bone_global_pose(sk.find_bone(side + "Foot")).origin) * 0.5
			LimbIK.solve(sk, upper, lower, sk.find_bone(side + "Foot"), (feet[side] as Transform3D).origin, pole + Vector3(0.0, 0.0, 0.03), (feet[side] as Transform3D).basis)
		for k in jog.get_track_count():
			var b := _bone(sk, jog, k)
			if k == hips_track:
				a.position_track_insert_key(k, to, at / sk.motion_scale)
			elif b >= 0 and jog.track_get_type(k) == Animation.TYPE_ROTATION_3D:
				a.rotation_track_insert_key(k, to, sk.get_bone_pose_rotation(b))
	sk.reset_bone_poses()
	return a


## Where in the jog the run is at `p` (both 0..1), the same for either foot.
static func _jog_time(p: float) -> float:
	var half := floorf(p * 2.0) * 0.5
	var x := p - half
	if x < STANCE:
		return fposmod(half + lerpf(DOWN.x, DOWN.y, x / STANCE), 1.0)
	# in the air it goes quicker, but not at once: it leaves and meets the floor at the pace of the ground
	var pace := (DOWN.y - DOWN.x) / STANCE * (0.5 - STANCE) / 3.0
	return fposmod(half + bezier_interpolate(DOWN.y, DOWN.y + pace, DOWN.x + 0.5 - pace, DOWN.x + 0.5, (x - STANCE) / (0.5 - STANCE)), 1.0)


static func _bone(sk: Skeleton3D, a: Animation, k: int) -> int:
	return sk.find_bone(a.track_get_path(k).get_concatenated_subnames())
