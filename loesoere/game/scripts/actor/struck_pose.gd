class_name StruckPose
## What a blow has done to a standing body the moment it lands: the part that was hit is driven in, the rest has not
## come along yet. A blow in the belly folds him over it, one in the head or chest bends him back. The feet stand still.

## For the whole blow; a lighter one gets a share of it. x: in the belly, y: in the head.
const PUSH := Vector2(0.14, 0.13)           ## how far the place that was hit is driven along the blow, m
const HIPS_MOST := 0.2                      ## the hips go no further than this for it, m
const SINK := Vector2(0.07, 0.06)           ## and how far down the knees let them, m
const BEND := {                             ## tipped away along the blow (minus: over it), degrees in each joint
	"Hips": Vector2(-12.0, 14.0), "Spine": Vector2(-10.0, 12.0), "Chest": Vector2(0.0, 8.0),
	"UpperChest": Vector2(0.0, 8.0), "Head": Vector2(-16.0, 32.0),
}
const CHEST := 0.55                         ## from here up, of the way from the hips to the head, he is bent back
const TWIST := 2.4                          ## how much he turns for a blow beside the middle of him, radians per m
const TWIST_MAX := 0.45
const TWIST_SHARE := {"Hips": 0.4, "Spine": 0.25, "Chest": 0.15, "UpperChest": 0.2}
const ARM := Vector2(0.44, 0.34)            ## how far out from the shoulder the hands are thrown, m


## `amount`: 0 nothing, 1 the hardest blow. Puts every physical bone where it is then.
static func apply(ragdoll: ActiveRagdoll, e: HitEvent, amount: float) -> void:
	var sk := ragdoll.skeleton
	var inv := sk.global_transform.affine_inverse()
	var order: Array = ragdoll.bones.keys()
	order.sort_custom(func(a: String, b: String) -> bool: return sk.find_bone(a) < sk.find_bone(b))
	for n: String in order:
		var pb := ragdoll.bones[n] as PhysicalBone3D
		var at := inv * pb.global_transform * pb.body_offset.affine_inverse()
		if n == "Hips":
			sk.set_bone_pose_position(sk.find_bone(n), at.origin)
		_turn_to(sk, n, at.basis)
	var ankles := {}
	var knees := {}
	for side: String in ["Left", "Right"]:
		ankles[side] = _pose(sk, side + "Foot")
		knees[side] = _pose(sk, side + "LowerLeg").origin
	var d := (inv.basis * e.direction).slide(Vector3.UP).normalized()
	var over := Vector3.UP.cross(d)
	var hit := inv * e.point
	var hips := _pose(sk, "Hips").origin
	# he can only fold over what does not reach up in front of his chest
	var top := hit.y if e.prop == null else maxf(hit.y, (inv * (e.prop.global_transform * (e.prop as Prop).bounds())).end.y)
	var ahead := _pose(sk, "UpperChest").basis.z.slide(Vector3.UP).normalized()
	# from behind, the chest goes and the head stays: that way he bends over the blow wherever it lands
	var high := 0.0 if inverse_lerp(hips.y, _pose(sk, "Head").origin.y, top) < CHEST or d.dot(ahead) > 0.3 else 1.0
	var struck := _pose(sk, e.bone)
	var twist := clampf((hit - hips).dot(over) * -TWIST, -TWIST_MAX, TWIST_MAX)
	for n: String in BEND:
		var b: Vector2 = BEND[n]
		var turn := Quaternion(over, deg_to_rad(lerpf(b.x, b.y, high)) * amount) * Quaternion(Vector3.UP, twist * float(TWIST_SHARE.get(n, 0.0)) * amount)
		_turn_to(sk, n, Basis(turn) * _pose(sk, n).basis)
	# the rest of him follows from where that place ends up, so what struck him stays against it
	var moved := (_pose(sk, e.bone) * struck.affine_inverse() * hit - hit).dot(d)
	hips += (d * clampf(lerpf(PUSH.x, PUSH.y, high) - moved / amount, -HIPS_MOST, HIPS_MOST) + Vector3.DOWN * lerpf(SINK.x, SINK.y, high)) * amount
	sk.set_bone_pose_position(sk.find_bone("Hips"), hips)
	ahead = _pose(sk, "UpperChest").basis.z.slide(Vector3.UP).normalized()
	for side: String in ["Left", "Right"]:
		var foot: Transform3D = ankles[side]
		var hip := _pose(sk, side + "UpperLeg").origin
		var pole := (knees[side] as Vector3) - (hip + foot.origin) * 0.5 + ahead * 0.1
		LimbIK.solve(sk, sk.find_bone(side + "UpperLeg"), sk.find_bone(side + "LowerLeg"), sk.find_bone(side + "Foot"), foot.origin, pole, foot.basis.orthonormalized())
		# the arms are left behind when the chest goes: out towards where the blow came from, and wide
		var out := ahead.cross(Vector3.UP) * (-1.0 if side == "Left" else 1.0)
		var way := (ahead * 0.6 - d + out * lerpf(0.5, 1.6, high) + Vector3.UP * lerpf(-0.5, 0.2, high)).normalized()
		var hand := _pose(sk, side + "UpperArm").origin + way * lerpf(ARM.x, ARM.y, high)
		LimbIK.solve(sk, sk.find_bone(side + "UpperArm"), sk.find_bone(side + "LowerArm"), sk.find_bone(side + "Hand"), hand, Vector3.DOWN + out * 0.7, null, amount)
	for n: String in order:
		var pb := ragdoll.bones[n] as PhysicalBone3D
		pb.global_transform = (sk.global_transform * _pose(sk, n) * pb.body_offset).orthonormalized()


static func _pose(sk: Skeleton3D, bone: StringName) -> Transform3D:
	return sk.get_bone_global_pose(sk.find_bone(bone))


## Turns a bone in its joint until it stands as `to` (skeleton space).
static func _turn_to(sk: Skeleton3D, bone: String, to: Basis) -> void:
	var i := sk.find_bone(bone)
	var p := sk.get_bone_parent(i)
	var from := sk.get_bone_global_pose(p).basis if p >= 0 else Basis.IDENTITY
	sk.set_bone_pose_rotation(i, (from.orthonormalized().inverse() * to.orthonormalized()).get_rotation_quaternion())
