class_name PoseClip
## Animations built from key poses (no clips exist for kicks, throws and furniture). A pose is what an animator
## would block in: where hips, feet and hands are and how hips and chest are turned. Between keys the *parameters* are
## interpolated and the limbs solved again, so planted feet stay planted.
##
## Pose keys (character space, facing +Z, metres and degrees; everything but `t` carries over from the last key):
##   t      time, s                      e      easing into this key: "lin" "in" "out" "io"
##   hips   position                     hr     hips rotation (pitch, yaw, roll)
##   cr     chest rotation on top        hd     head rotation (character space)
##   lf rf  ankle positions, y 0.1 = flat on the floor              lfr rfr  foot (pitch, yaw)
##   lh rh  wrist positions              lp rp  elbow direction
##   prop   hold-frame position          pr     hold-frame rotation; with a prop the hands follow its grips instead
##   arm    how far round (degrees), how high and how far out from the hips the prop is, so between keys it goes round him in an
##          arc and not straight across; prop must say the same
##   tip    where the far end points, instead of pr, for things held round a handle (one hand, long)

const FPS := 60.0
const STAND_ANKLE := 0.1035
const DEFAULTS := {
	"hips": Vector3(0, 0.88, 0), "hr": Vector3.ZERO, "cr": Vector3.ZERO, "hd": Vector3.ZERO,
	"lf": Vector3(0.14, 0.1, 0.13), "rf": Vector3(-0.14, 0.1, -0.2),
	"lfr": Vector2(0, 12), "rfr": Vector2(0, -25),
	"lh": Vector3(0.2, 1.3, 0.3), "rh": Vector3(-0.2, 1.3, 0.3),
	"lp": Vector3(0.6, -1, -0.3), "rp": Vector3(-0.6, -1, -0.3),
}
const MIRROR_PAIRS := {"lf": "rf", "rf": "lf", "lfr": "rfr", "rfr": "lfr", "lh": "rh", "rh": "lh", "lp": "rp", "rp": "lp"}


static func build(sk: Skeleton3D, idle: Animation, poses: Array) -> Animation:
	var keys := _fill(poses)
	var a := Animation.new()
	a.length = keys[-1]["t"]
	var count := sk.get_bone_count()
	for i in count:
		var t := a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(t, NodePath("%GeneralSkeleton:" + sk.get_bone_name(i)))
	var hips_track := a.add_track(Animation.TYPE_POSITION_3D)
	a.track_set_path(hips_track, NodePath("%GeneralSkeleton:Hips"))
	var has_prop: bool = keys[0].has("prop")
	var prop_pos := -1
	var prop_rot := -1
	if has_prop:
		prop_pos = a.add_track(Animation.TYPE_POSITION_3D)
		a.track_set_path(prop_pos, ^"Prop")
		prop_rot = a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(prop_rot, ^"Prop")
	var base: Array[Quaternion] = []
	for i in count:
		base.append(sk.get_bone_rest(i).basis.get_rotation_quaternion())
	for k in idle.get_track_count():
		var bone := sk.find_bone(idle.track_get_path(k).get_concatenated_subnames())
		if bone >= 0 and idle.track_get_type(k) == Animation.TYPE_ROTATION_3D and not _is_trunk(sk.get_bone_name(bone)):
			base[bone] = idle.rotation_track_interpolate(k, 0.0)
	var by_tip := has_prop and keys[0].has("tip")
	var tip_frame := Basis.IDENTITY
	if by_tip:
		tip_frame = Basis(Quaternion(Vector3.UP, (keys[0]["tip"] as Vector3).normalized()))
	for f in int(roundf(a.length * FPS)) + 1:
		var time := minf(f / FPS, a.length)
		var p := _at(keys, time)
		_pose(sk, base, p)
		for i in count:
			a.rotation_track_insert_key(i, time, sk.get_bone_pose_rotation(i))
		a.position_track_insert_key(hips_track, time, sk.get_bone_pose_position(sk.find_bone("Hips")))
		if has_prop:
			a.position_track_insert_key(prop_pos, time, p["prop"])
			if by_tip:
				# carried along without rolling, so the frame never flips
				tip_frame = Basis(Quaternion(tip_frame.y.normalized(), (p["tip"] as Vector3).normalized())) * tip_frame
			a.rotation_track_insert_key(prop_rot, time, (tip_frame.orthonormalized() if by_tip else _euler(p["pr"])).get_rotation_quaternion())
	sk.reset_bone_poses()
	return a


## The same poses for the other hand. Without `legs` he stays on the same front foot: hand after hand there is no time to change.
static func mirrored(poses: Array, legs := true) -> Array:
	var out: Array = []
	for p: Dictionary in poses:
		var m := {}
		for k: String in p:
			var v: Variant = p[k]
			var to: String = MIRROR_PAIRS.get(k, k)
			if not legs and k in ["lf", "rf", "lfr", "rfr"]:
				m[k] = v
				continue
			if v is Vector2:
				m[to] = Vector2((v as Vector2).x, -(v as Vector2).y)
			elif v is Vector3 and k in ["hr", "cr", "hd", "pr"]:
				m[to] = Vector3((v as Vector3).x, -(v as Vector3).y, -(v as Vector3).z)
			elif v is Vector3:
				m[to] = Vector3(-(v as Vector3).x, (v as Vector3).y, (v as Vector3).z)
			else:
				m[to] = v
		out.append(m)
	return out


## A captured clip for the other hand: every frame reflected in the character's own plane.
static func mirror_clip(sk: Skeleton3D, clip: Animation) -> Animation:
	var a := Animation.new()
	a.length = clip.length
	a.loop_mode = clip.loop_mode
	var count := sk.get_bone_count()
	var rest: Array[Quaternion] = []
	var twin: Array[int] = []
	for i in count:
		rest.append(sk.get_bone_global_rest(i).basis.get_rotation_quaternion())
		var n := sk.get_bone_name(i)
		var other := n.replace("Left", "#").replace("Right", "Left").replace("#", "Right")
		twin.append(sk.find_bone(other))
		var t := a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(t, NodePath("%GeneralSkeleton:" + n))
	var hips_track := a.add_track(Animation.TYPE_POSITION_3D)
	a.track_set_path(hips_track, NodePath("%GeneralSkeleton:Hips"))
	var hips := sk.find_bone("Hips")
	for f in int(roundf(a.length * 30.0)) + 1:
		var time := minf(f / 30.0, a.length)
		sk.reset_bone_poses()
		for k in clip.get_track_count():
			var bone := sk.find_bone(clip.track_get_path(k).get_concatenated_subnames())
			if bone < 0:
				continue
			if clip.track_get_type(k) == Animation.TYPE_ROTATION_3D:
				sk.set_bone_pose_rotation(bone, clip.rotation_track_interpolate(k, time))
			elif clip.track_get_type(k) == Animation.TYPE_POSITION_3D and bone == hips:
				sk.set_bone_pose_position(bone, clip.position_track_interpolate(k, time))
		var g: Array[Quaternion] = []
		for i in count:
			g.append(_reflect(sk.get_bone_global_pose(twin[i]).basis.get_rotation_quaternion())
				* _reflect(rest[twin[i]]).inverse() * rest[i])
		var hp := sk.get_bone_pose_position(hips)
		for i in count:
			var parent := sk.get_bone_parent(i)
			var local := (g[parent].inverse() if parent >= 0 else Quaternion.IDENTITY) * g[i]
			a.rotation_track_insert_key(i, time, local.normalized())
		a.position_track_insert_key(hips_track, time, Vector3(-hp.x, hp.y, hp.z))
	sk.reset_bone_poses()
	return a


static func _reflect(q: Quaternion) -> Quaternion:
	return Quaternion(q.x, -q.y, -q.z, q.w)


static func _is_trunk(n: String) -> bool:
	return n in ["Hips", "Spine", "Chest", "UpperChest", "Neck", "Head"]


static func _euler(deg: Vector3) -> Basis:
	return Basis.from_euler(deg * PI / 180.0)


static func _fill(poses: Array) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	var last := DEFAULTS.duplicate()
	for p: Dictionary in poses:
		last = last.duplicate()
		last.erase("e")
		last.merge(p, true)
		if last.has("prop") and not last.has("pr"):
			last["pr"] = Vector3.ZERO
		out.append(last)
	return out


static func _at(keys: Array[Dictionary], time: float) -> Dictionary:
	var i := 0
	while i < keys.size() - 1 and float(keys[i + 1]["t"]) < time:
		i += 1
	if i >= keys.size() - 1:
		return keys[-1]
	var a := keys[i]
	var b := keys[i + 1]
	var x := clampf(inverse_lerp(float(a["t"]), float(b["t"]), time), 0.0, 1.0)
	match String(b.get("e", "io")):
		"in": x = x * x
		"out": x = 1.0 - (1.0 - x) * (1.0 - x)
		"io": x = x * x * (3.0 - 2.0 * x)
	var out := {}
	for k: String in a:
		if a[k] is Vector3:
			out[k] = (a[k] as Vector3).lerp(b[k], x)
		elif a[k] is Vector2:
			out[k] = (a[k] as Vector2).lerp(b[k], x)
	if out.has("arm"):
		out["prop"] = arm_end(out["hips"], out["arm"])
	# a foot that moves between two keys on the floor is lifted: a step, not a slide
	for foot: String in ["lf", "rf"]:
		var step := Vector2(a[foot].x - b[foot].x, a[foot].z - b[foot].z).length()
		if step > 0.05:
			out[foot] += Vector3.UP * sin(x * PI) * minf(0.05 + step * 0.12, 0.12)
	return out


static func arm_end(hips: Vector3, arm: Vector3) -> Vector3:
	return Vector3(hips.x, 0.0, hips.z) + Vector3(0.0, arm.y, arm.z).rotated(Vector3.UP, deg_to_rad(arm.x))


static var _flat := {}

## Foot basis pointing straight ahead and ankle height for a foot standing flat, with the ball 1.5 cm up as in the
## captured clips. The model's rest pose stands on its toes and is no use for this.
static func _flat_foot(sk: Skeleton3D, side: String) -> Transform3D:
	if _flat.has(side):
		return _flat[side]
	var foot := sk.get_bone_global_rest(sk.find_bone(side + "Foot"))
	var ball := sk.get_bone_global_rest(sk.find_bone(side + "Toes")).origin
	var along := ball - foot.origin
	var length := along.length()
	var down := STAND_ANKLE - 0.015
	var ahead := sqrt(length * length - down * down)
	var x := Vector3.UP.cross(along).normalized()
	var from := Basis(x, along.normalized(), x.cross(along.normalized()))
	var to_y := Vector3(0.0, -down, ahead) / length
	var to := Basis(Vector3.RIGHT, to_y, Vector3.RIGHT.cross(to_y))
	_flat[side] = Transform3D(to * from.transposed() * foot.basis, Vector3(0.0, STAND_ANKLE, 0.0))
	return _flat[side]


static func _pose(sk: Skeleton3D, base: Array[Quaternion], p: Dictionary) -> void:
	for i in sk.get_bone_count():
		sk.set_bone_pose_position(i, sk.get_bone_rest(i).origin)
		sk.set_bone_pose_rotation(i, base[i])
	var hips := sk.find_bone("Hips")
	var hb := _euler(p["hr"])
	sk.set_bone_pose_position(hips, p["hips"])
	sk.set_bone_pose_rotation(hips, hb.get_rotation_quaternion())
	var third := Quaternion.IDENTITY.slerp(_euler(p["cr"]).get_rotation_quaternion(), 1.0 / 3.0)
	for n: String in ["Spine", "Chest", "UpperChest"]:
		sk.set_bone_pose_rotation(sk.find_bone(n), third)
	var chest := sk.get_bone_global_pose(sk.find_bone("UpperChest")).basis.get_rotation_quaternion()
	var head := _euler(p["hd"]).get_rotation_quaternion()
	var local_head := chest.inverse() * head
	var half := Quaternion.IDENTITY.slerp(local_head, 0.5)
	sk.set_bone_pose_rotation(sk.find_bone("Neck"), half)
	sk.set_bone_pose_rotation(sk.find_bone("Head"), half.inverse() * local_head)
	for side: String in ["Left", "Right"]:
		var s := "l" if side == "Left" else "r"
		var fr: Vector2 = p[s + "fr"]
		var foot := sk.find_bone(side + "Foot")
		var turn := Basis(Vector3.UP, deg_to_rad(fr.y))
		var flat := _flat_foot(sk, side)
		var foot_basis := turn * Basis(Vector3.RIGHT, deg_to_rad(fr.x)) * flat.basis
		var ankle: Vector3 = p[s + "f"] + Vector3.UP * (flat.origin.y - 0.1)
		var knee := turn * Vector3(0.0, 0.25, 1.0) + hb.z * 0.5
		LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), foot, ankle, knee, foot_basis)
		var wrist: Vector3 = p[s + "h"]
		if p.has("prop"):
			wrist = p["prop"] + Vector3(0.2 if s == "l" else -0.2, 0.0, -0.05)
		LimbIK.solve(sk, sk.find_bone(side + "UpperArm"), sk.find_bone(side + "LowerArm"), sk.find_bone(side + "Hand"), wrist, p[s + "p"])
