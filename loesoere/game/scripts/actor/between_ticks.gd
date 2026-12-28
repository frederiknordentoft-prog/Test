class_name BetweenTicks
extends SkeletonModifier3D
## A physical body moves once a tick. In slow motion, or on a screen faster than the ticks, there are more pictures than that,
## and here it is drawn on its way from the last tick to this, as everything else in the room is.

const JUMPS_M := 1.5             ## further than this in a tick it did not go there, it was put there
const FINGERS: Array[String] = ["Thumb", "Index", "Middle", "Ring", "Little", "Toe"]

var _many: PackedInt32Array = []   ## the bones it goes for: nobody sees where a finger was in the middle of a tick
var _at_was: PackedVector3Array = []
var _at: PackedVector3Array = []
var _turned_was: Array[Quaternion] = []
var _turned: Array[Quaternion] = []
var _hips_was: Transform3D       ## in the world: the skeleton itself is drawn between ticks too
var _hips: Transform3D
var _bone := -1
var _tick := -1


func _process_modification_with_delta(_delta: float) -> void:
	if Engine.is_in_physics_frame():
		return                     # nobody sees it, and what asks where he is means now
	var sk := get_skeleton()
	if Engine.get_physics_frames() != _tick:
		if _bone < 0:
			_bone = sk.find_bone("Hips")
			for i in sk.get_bone_count():
				if i != _bone and not FINGERS.any(func(f: String) -> bool: return sk.get_bone_name(i).contains(f)):
					_many.append(i)
		_tick = Engine.get_physics_frames()
		_hips_was = _hips
		_hips = sk.global_transform * sk.get_bone_global_pose(_bone)
		_at_was = _at
		_turned_was = _turned
		_at = PackedVector3Array()
		_turned = []
		for i in _many:
			_at.append(sk.get_bone_pose_position(i))
			_turned.append(sk.get_bone_pose_rotation(i))
		if _at_was.is_empty() or _hips.origin.distance_to(_hips_was.origin) > JUMPS_M:
			_at_was = _at
			_turned_was = _turned
			_hips_was = _hips
	var f := Engine.get_physics_interpolation_fraction()
	for k in _many.size():
		if _at_was[k] != _at[k]:
			sk.set_bone_pose_position(_many[k], _at_was[k].lerp(_at[k], f))
		if _turned_was[k] != _turned[k]:
			sk.set_bone_pose_rotation(_many[k], _turned_was[k].slerp(_turned[k], f))
	sk.set_bone_global_pose(_bone, sk.get_global_transform_interpolated().affine_inverse() * _hips_was.interpolate_with(_hips, f))
