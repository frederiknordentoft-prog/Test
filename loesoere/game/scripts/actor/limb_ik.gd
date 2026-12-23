class_name LimbIK
## Two-bone IK straight on the skeleton pose. Used for feet and hands, live and when baking key poses.


## Puts the end bone at `target` (skeleton space). The middle joint bends towards `pole` (a direction).
## `end_basis`: orthonormal basis for the end bone, or null to keep its rotation relative to the lower bone.
static func solve(sk: Skeleton3D, upper: int, lower: int, end: int, target: Vector3, pole: Vector3,
		end_basis: Variant = null, weight := 1.0) -> void:
	if weight <= 0.001:
		return
	var gu := sk.get_bone_global_pose(upper)
	var gl := sk.get_bone_global_pose(lower)
	var ge := sk.get_bone_global_pose(end)
	var goal := ge.origin.lerp(target, weight)
	var a := gu.origin.distance_to(gl.origin)
	var b := gl.origin.distance_to(ge.origin)
	var to := goal - gu.origin
	var d := clampf(to.length(), absf(a - b) + 0.01, (a + b) * 0.999)
	if to.length_squared() < 1e-8:
		return
	var dir := to.normalized()
	var bend := pole.slide(dir)
	if bend.length_squared() < 1e-6:
		bend = (gl.origin - gu.origin).slide(dir)
	if bend.length_squared() < 1e-6:
		bend = Vector3.UP.slide(dir) + Vector3(0.001, 0.0, 0.001)
	bend = bend.normalized()
	var along := (a * a + d * d - b * b) / (2.0 * d)
	var side := sqrt(maxf(a * a - along * along, 0.0))
	var mid := gu.origin + dir * along + bend * side
	var tip := gu.origin + dir * d
	var old_n := (gl.origin - gu.origin).cross(ge.origin - gl.origin)
	var new_n := (mid - gu.origin).cross(tip - mid)
	var up_basis := _turn(gl.origin - gu.origin, mid - gu.origin, old_n, new_n) * gu.basis
	var low_basis := _turn(ge.origin - gl.origin, tip - mid, old_n, new_n) * gl.basis
	var local_end := gl.basis.inverse() * ge.basis
	sk.set_bone_global_pose(upper, Transform3D(up_basis.orthonormalized(), gu.origin))
	sk.set_bone_global_pose(lower, Transform3D(low_basis.orthonormalized(), mid))
	var eb := (low_basis * local_end).orthonormalized()
	if end_basis != null:
		eb = eb.slerp(end_basis as Basis, weight)
	sk.set_bone_global_pose(end, Transform3D(eb, tip))


## Rotation taking direction `from` to `to` and the bend normal along with it, so hinges stay hinges.
static func _turn(from: Vector3, to: Vector3, n_from: Vector3, n_to: Vector3) -> Basis:
	var f := from.normalized()
	var t := to.normalized()
	if n_from.length_squared() < 1e-7 or n_to.length_squared() < 1e-7:
		return Basis(Quaternion(f, t))
	var nf := n_from.normalized()
	var nt := n_to.normalized()
	return Basis(t, nt, t.cross(nt)) * Basis(f, nf, f.cross(nf)).transposed()


## World-independent wrist transform for a hand holding `grip`: +Y of the grip runs along the handle towards the
## thumb, +Z from the palm into the thing. Works for either hand.
const PALM := Vector2(0.085, 0.03)

static func wrist_from_grip(grip: Transform3D, left: bool) -> Transform3D:
	var thumb := grip.basis.y.normalized()
	var palm := grip.basis.z.slide(thumb).normalized()
	var x := -thumb if left else thumb
	var b := Basis(x, palm.cross(x), palm)
	return Transform3D(b, grip.origin - b.y * PALM.x - b.z * PALM.y)


static func grip_from_wrist(wrist: Transform3D, left: bool) -> Transform3D:
	var b := wrist.basis.orthonormalized()
	var thumb := -b.x if left else b.x
	return Transform3D(Basis(thumb.cross(b.z), thumb, b.z), wrist.origin + b.y * PALM.x + b.z * PALM.y)
