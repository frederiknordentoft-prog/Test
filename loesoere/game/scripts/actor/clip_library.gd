class_name ClipLibrary
## All clips ready for sampling, built once and shared by every actor: captured clips from the mannequin, key poses from
## PoseLib, and both of them mirrored for the other hand.

class Clip:
	var anim: Animation
	var length := 0.0
	var loop := false
	var rot := PackedInt32Array()     ## bone -> rotation track or -1
	var hips := -1
	var prop_pos := -1
	var prop_rot := -1
	## Retargeted clips store the hips for a skeleton of height 1; key poses are in metres.
	var hips_scale := 1.0

	func sample(time: float, out: Array[Quaternion], bones: PackedInt32Array) -> Vector3:
		var t := fposmod(time, length) if loop else clampf(time, 0.0, length)
		for b in bones:
			if rot[b] >= 0:
				out[b] = anim.rotation_track_interpolate(rot[b], t)
		return anim.position_track_interpolate(hips, t) * hips_scale

	func has_prop() -> bool:
		return prop_pos >= 0

	func prop(time: float) -> Transform3D:
		var t := clampf(time, 0.0, length)
		return Transform3D(Basis(anim.rotation_track_interpolate(prop_rot, t)), anim.position_track_interpolate(prop_pos, t))

const CAPTURED: Array[String] = ["Idle", "Walk", "Roll", "Punch_Jab", "Punch_Cross", "Punch_Enter", "Sword_Attack",
	"Sword_Idle", "Hit_Chest", "Hit_Head", "Death01", "PickUp_Table", "Push"]
const GETUP := preload("res://assets/mannequin/getup.glb")
const RunClip := preload("res://scripts/actor/run_clip.gd")
const GetUpFront := preload("res://scripts/actor/getup_front.gd")

static var _clips := {}
static var _left := {}
static var fist: Array[Quaternion] = []
static var open_hand: Array[Quaternion] = []


static func clear() -> void:
	_clips.clear()
	_left.clear()
	fist.clear()
	open_hand.clear()


static func ready(sk: Skeleton3D, player: AnimationPlayer) -> void:
	if not _clips.is_empty():
		return
	var idle := player.get_animation("Idle")
	for n in CAPTURED:
		_add(sk, n, player.get_animation(n))
	_add(sk, "Run", RunClip.build(sk, player.get_animation("Jog_Fwd")))
	var g := GETUP.instantiate()
	_add(sk, "GetUp", (g.find_child("AnimationPlayer", true, false) as AnimationPlayer).get_animation("LayToIdle"))
	g.free()
	_add(sk, "GetUpFront", GetUpFront.build(sk, idle))
	var poses := PoseLib.all()
	for n: String in poses:
		_clips[n] = _wrap(sk, PoseClip.build(sk, idle, poses[n]))
		_left[n] = _wrap(sk, PoseClip.build(sk, idle, PoseClip.mirrored(poses[n])))
	for i in sk.get_bone_count():
		fist.append(sk.get_bone_rest(i).basis.get_rotation_quaternion())
		open_hand.append(fist[i])
	var all := PackedInt32Array(range(sk.get_bone_count()))
	get_clip("Punch_Enter").sample(0.8, fist, all)
	get_clip("Idle").sample(0.0, open_hand, all)
	sk.reset_bone_poses()


static func get_clip(n: String, left := false) -> Clip:
	return (_left if left else _clips)[n]


static func has_clip(n: String) -> bool:
	return _clips.has(n)


static func _add(sk: Skeleton3D, n: String, a: Animation) -> void:
	_clips[n] = _wrap(sk, a)
	_clips[n].hips_scale = sk.motion_scale
	_left[n] = _wrap(sk, PoseClip.mirror_clip(sk, a)) if n in ["Sword_Attack", "Punch_Jab", "Punch_Cross", "Sword_Idle"] else _clips[n]
	_left[n].hips_scale = sk.motion_scale


static func _wrap(sk: Skeleton3D, a: Animation) -> Clip:
	var c := Clip.new()
	c.anim = a
	c.length = a.length
	c.loop = a.loop_mode != Animation.LOOP_NONE
	c.rot.resize(sk.get_bone_count())
	c.rot.fill(-1)
	for k in a.get_track_count():
		var path := a.track_get_path(k)
		if path == ^"Prop":
			if a.track_get_type(k) == Animation.TYPE_POSITION_3D:
				c.prop_pos = k
			else:
				c.prop_rot = k
			continue
		var b := sk.find_bone(path.get_concatenated_subnames())
		if b < 0:
			continue
		if a.track_get_type(k) == Animation.TYPE_ROTATION_3D:
			c.rot[b] = k
		elif a.track_get_type(k) == Animation.TYPE_POSITION_3D and sk.get_bone_name(b) == "Hips":
			c.hips = k
	return c
