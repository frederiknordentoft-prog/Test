class_name Nails
extends RefCounted
## Nails that sit where they went in: in a robot, a thing, a wall. Each hangs on what it is in and goes with it; past MOST the oldest
## is used again, so there is never more to draw than that.

const MOST := 90
const LONG_M := 0.17                        ## longer and thicker than they are: seen from fourteen metres
const STRAY_M := 0.1
const IN := 0.15                            ## so much of it has gone in
const STEEL := Color(0.86, 0.88, 0.93)

static var _all: Array = []                 ## what has not gone with a thing that broke
static var _next := 0
static var _mesh: CylinderMesh


## On that bone of his, as his clothes are, so it goes where they go.
static func stick_in(o: Opponent, bone: StringName, at: Vector3, dir: Vector3) -> void:
	var s := o.body.skeleton
	var turn := _next * 2.4
	var aside := dir.cross(Vector3.UP).normalized()
	var off := (aside * cos(turn) + aside.cross(dir) * sin(turn)) * STRAY_M * sqrt((_next % 7 + 1) / 7.0)      # no two in the same hole
	stick(Clothes._on(o, bone), at + off, (dir - off * 2.0).normalized(), s.global_transform * s.get_bone_global_pose(s.find_bone(bone)))


static func stick(on: Node3D, at: Vector3, dir: Vector3, base := Transform3D()) -> void:
	if _mesh == null:
		_mesh = CylinderMesh.new()
		_mesh.top_radius = 0.021
		_mesh.bottom_radius = 0.009
		_mesh.height = LONG_M
		_mesh.radial_segments = 6
		_mesh.rings = 0
		var m := StandardMaterial3D.new()
		m.albedo_color = STEEL
		m.metallic = 0.2
		m.roughness = 0.35
		_mesh.material = m
	if _all.size() < MOST:
		_all.append(null)
	_next = _next % MOST
	if is_instance_valid(_all[_next]):
		(_all[_next] as Node).queue_free()
	var n := MeshInstance3D.new()
	n.name = "Nail"
	n.mesh = _mesh
	n.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	n.add_to_group("torn")                  # goes when the room starts again
	on.add_child(n)
	var turned := Basis(Quaternion(Vector3.DOWN, dir)) if dir.y < 0.999 else Basis(Vector3.RIGHT, PI)
	n.transform = (on.global_transform if base == Transform3D() else base).affine_inverse() * Transform3D(turned, at - dir * LONG_M * (0.5 - IN))
	n.reset_physics_interpolation()
	_all[_next] = n
	_next += 1


## All those that sit in him.
static func out_of(o: Node) -> void:
	for n: Variant in _all:
		if is_instance_valid(n) and o.is_ancestor_of(n):
			(n as Node).queue_free()


static func count() -> int:
	return _all.filter(func(n: Variant) -> bool: return is_instance_valid(n) and not (n as Node).is_queued_for_deletion()).size()
