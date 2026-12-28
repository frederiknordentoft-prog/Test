class_name HitSweep
extends RefCounted
## Finds what a swing passes through. Held things have no collision of their own; their shapes are swept between where
## they were and where they are, so a fast swing cannot jump past anybody.

const STEPS := 4
const APART_M := 0.3           ## a long swing sends off goods in several places, so far from each other,
const PLACES := 3              ## and in no more than these
const FAT := 1.12              ## things hit a little wider than they look

## actor or prop -> {"bone", "point", "swing"}, collected over the ticks of one swing
var found := {}
var fixed: Node3D              ## what stands there for good that it met first, see TestRoom.is_of, and where
var fixed_at := Vector3.ZERO
var goods: Array[Vector3] = []  ## where it went through what stands by the row, and how fast
var goods_way := Vector3.ZERO
var drag := 0                  ## ticks what he strikes with drags for it, when it is not somebody it struck
var back := 0.0                ## how hard what it struck is, that is not somebody: that goes into what it was struck with
var _params := PhysicsShapeQueryParameters3D.new()
var _ball := SphereShape3D.new()


func reset() -> void:
	found.clear()
	fixed = null
	goods.clear()
	goods_way = Vector3.ZERO
	back = 0.0
	drag = 0


func sweep_prop(world: World3D, prop: Prop, from: Transform3D, to: Transform3D, attacker: Node3D) -> void:
	for c in prop.shapes:
		_params.shape = c.shape
		for i in range(1, STEPS + 1):
			var xf := _between(from, to, i / float(STEPS)) * c.transform
			xf.basis = xf.basis.orthonormalized() * Basis.from_scale(Vector3.ONE * FAT)
			_query(world, xf, attacker, prop, from * to.affine_inverse())


func sweep_ball(world: World3D, from: Vector3, to: Vector3, radius: float, attacker: Node3D) -> void:
	_ball.radius = radius
	_params.shape = _ball
	for i in range(1, STEPS + 1):
		_query(world, Transform3D(Basis.IDENTITY, from.lerp(to, i / float(STEPS))), attacker, null)


func _between(a: Transform3D, b: Transform3D, x: float) -> Transform3D:
	return Transform3D(Basis(a.basis.get_rotation_quaternion().slerp(b.basis.get_rotation_quaternion(), x)), a.origin.lerp(b.origin, x))


func _query(world: World3D, xf: Transform3D, attacker: Node3D, own: Prop, back := Transform3D.IDENTITY) -> void:
	_params.transform = xf
	# a wall has the blow only when there is nothing before it that can go to pieces
	if (fixed == null or not fixed.has_meta(&"whole")) and attacker is Player:
		_params.collision_mask = Layers.WORLD
		for hit in world.direct_space_state.intersect_shape(_params, 8):
			var body := hit["collider"] as Node3D
			if body.has_meta(&"stuff") and (fixed == null or body.has_meta(&"whole")):
				fixed = body
				var box := ((body.get_child(0) as CollisionShape3D).shape as BoxShape3D).size * 0.5
				fixed_at = body.global_transform * (body.global_transform.affine_inverse() * xf.origin).clamp(-box, box)
				break
	if Goods.one and goods.size() < PLACES:
		_params.collision_mask = Layers.GOODS
		for hit in world.direct_space_state.intersect_shape(_params, 2):
			goods_at(hit["collider"], xf.origin)
			if goods_way == Vector3.ZERO:
				goods_way = (xf.origin - back * xf.origin) * 60.0
	_params.collision_mask = Layers.RAGDOLL | Layers.ACTOR | Layers.PROPS
	for hit in world.direct_space_state.intersect_shape(_params, 24):
		var c := hit["collider"] as Node3D
		var who: Node3D = c.get_meta(&"actor") if c is PhysicalBone3D and c.has_meta(&"actor") else c
		if who == null or who == attacker or who == own or own is HeldBody and who == (own as HeldBody).man:
			continue
		var bone: StringName = c.get("bone_name") if c is PhysicalBone3D else &""
		if who is CharacterBody3D and bone == &"" and (who as Node).has_method("is_physical") and who.call("is_physical"):
			continue          # an opponent is hit on the body, not on the capsule it walks with
		var at := c.global_position
		if who is CharacterBody3D and bone == &"":
			at.y = xf.origin.y          # its place is between its feet, but it is hit where the blow is
		var d := at.distance_squared_to(xf.origin)
		if not found.has(who) or d < float(found[who]["d"]):
			var point := at.lerp(xf.origin, 0.4)
			found[who] = {"bone": bone, "point": point, "d": d, "swing": (point - back * point) * 60.0}


## The place in the still box `body` nearest to `from`.
func goods_at(body: Node3D, from: Vector3) -> void:
	var half := ((body.get_child(0) as CollisionShape3D).shape as BoxShape3D).size * 0.5
	var at := body.global_position + (from - body.global_position).clamp(-half, half)
	if goods.all(func(g: Vector3) -> bool: return g.distance_to(at) > APART_M):
		goods.append(at)
