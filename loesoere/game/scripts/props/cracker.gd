class_name Cracker
extends Node3D
## One ball out of a box of fireworks: it flies with a tail behind it, and bursts at the first thing it meets, or when it is burnt out.

const SIZE := 0.36                 ## of the blast of a gas bottle
const FALLS := 4.0
const HIGH_M := 2.8                ## no higher: it is to be seen from above, and not to be in front of all the rest
const SAFE := 8                    ## ticks before it can burst against whoever sent it, or against the box it came out of
const MEETS := Layers.WORLD | Layers.PROPS | Layers.GOODS | Layers.RAGDOLL | Layers.ACTOR
const COLORS: Array[Array] = [
	[Color(1.0, 0.25, 0.35), Color(1.0, 0.45, 0.2), Color(0.85, 0.1, 0.3)], [Color(0.2, 0.9, 0.5), Color(0.1, 0.65, 0.45), Color(0.6, 0.95, 0.25)],
	[Color(1.0, 0.8, 0.15), Color(1.0, 0.6, 0.1), Color(0.95, 0.4, 0.05)], [Color(0.7, 0.35, 1.0), Color(0.95, 0.3, 0.85), Color(0.45, 0.25, 0.9)],
]
var v := Vector3.ZERO
var by: Node3D
var out_of: Prop
var colors: Array[Color] = []
var _left := 0
var _t := 0
var _but: Array[RID] = []


static func fire(room: Node3D, from: Vector3, way: Vector3, who: Node3D, box: Prop, ticks: int, n: int) -> Cracker:
	var c := Cracker.new()
	c.v = way
	c.by = who
	c._left = ticks
	c.colors.assign(COLORS[n % COLORS.size()])
	c.out_of = box
	c._but = [box.get_rid()]
	if who == box.holder and who is Player:
		c._but.append((who as CollisionObject3D).get_rid())
	elif who == box.holder and who is Opponent and (who as Opponent).ragdoll:
		for b: PhysicalBone3D in (who as Opponent).ragdoll.bones.values():
			c._but.append(b.get_rid())
	c.add_to_group("blasts")
	c.position = room.global_transform.affine_inverse() * from
	var ball := MeshInstance3D.new()
	var m := BoxMesh.new()
	m.size = Vector3.ONE * 0.12
	var paint := StandardMaterial3D.new()
	paint.albedo_color = c.colors[0]
	paint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.material = paint
	ball.mesh = m
	ball.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	c.add_child(ball)
	room.add_child(c)
	ImpactFx.tail(c, c.colors)
	return c


func _physics_process(delta: float) -> void:
	_t += 1
	if _t == SAFE:
		_but.clear()
	v.y -= FALLS * delta
	var to := global_position + v * delta
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(global_position, to, MEETS, _but))
	if hit.is_empty() and _t < _left and (to.y < HIGH_M or v.y < 0.0):
		global_position = to
		return
	var b := Blast.off(get_parent() as Node3D, (hit["position"] as Vector3) - v.normalized() * 0.05 if hit else to, by if is_instance_valid(by) else null, SIZE, colors)
	if is_instance_valid(out_of):
		b.spares(out_of)
	queue_free()
