class_name BetweenTicks
extends SkeletonModifier3D
## A physical body moves once a tick. In slow motion there are four pictures to a tick, and here it is drawn on its way from
## the last one to this, as everything else is. At full speed it does nothing.

var _was: Array[Transform3D] = []
var _now: Array[Transform3D] = []
var _tick := -1


func _process_modification_with_delta(_delta: float) -> void:
	if Engine.time_scale >= 1.0:
		_tick = -1
		return
	var sk := get_skeleton()
	var many := sk.get_bone_count()
	if Engine.get_physics_frames() != _tick:
		var on := _tick >= 0
		_tick = Engine.get_physics_frames()
		_was = _now
		_now = []
		for i in many:
			_now.append(sk.get_bone_pose(i))
		if not on:
			_was = _now
	var f := Engine.get_physics_interpolation_fraction()
	for i in many:
		sk.set_bone_pose_position(i, _was[i].origin.lerp(_now[i].origin, f))
		sk.set_bone_pose_rotation(i, _was[i].basis.get_rotation_quaternion().slerp(_now[i].basis.get_rotation_quaternion(), f))
