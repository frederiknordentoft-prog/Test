class_name WorldHips
extends SkeletonModifier3D
## The simulator hands over the bodies as the character saw them before he moved this tick. Seen from where he is now the hips
## are here, and the rest hangs from them; or somebody lying is drawn metres away for a picture when he starts to get up.

var _hips: PhysicalBone3D
var _bone := -1


func _init(ragdoll: ActiveRagdoll) -> void:
	_hips = ragdoll.bones["Hips"]
	_bone = ragdoll.skeleton.find_bone("Hips")


func _process_modification_with_delta(_delta: float) -> void:
	if _hips.is_simulating_physics():
		var sk := get_skeleton()
		sk.set_bone_global_pose(_bone, sk.global_transform.affine_inverse() * _hips.global_transform * _hips.body_offset.affine_inverse())
