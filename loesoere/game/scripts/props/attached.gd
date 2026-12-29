class_name Attached
extends Node
## A thing that sits on somebody for a while: over the head, stuck to the chest, round the legs. Then it falls off.

var prop: Prop
var who: Actor
var bone: StringName
var offset: Transform3D          ## of the thing, in the space of the bone
var left_s := 0.0
var then := Callable()
const SKULL := Vector3(0.0, 0.14, -0.042)   ## the middle of his head, from the joint; it is longer behind that than ahead of it
const CROWN_M := 0.3             ## and so high up is the bottom of what is down over it, m
const SETTLE := 5.0              ## ticks to get from where it was into its place
var _from: Transform3D
var _t := 0
const PAST_HIM := 40             ## ticks it falls past him before it is solid to him again: else it can come to rest on his shoulders


static func on(p: Prop, a: Actor, to_bone: StringName, at: Transform3D, seconds: float, afterwards := Callable()) -> Attached:
	if p == null or p.state == Defs.PropState.BROKEN or p.has_node("Attached"):
		return null
	var s := Attached.new()
	s.name = "Attached"
	s.prop = p
	s.who = a
	s.bone = to_bone
	s.offset = at
	s.left_s = minf(seconds, a.wears_s)
	s.then = afterwards
	s._from = p.global_transform
	var had := p.holder as Actor
	if had and had.held == p:
		had.lose_item()
	p.freeze_ticks = 0
	p.holder = a
	p.freeze = true
	p._solid(false)
	p.set_state(Defs.PropState.HELD)
	if to_bone == &"Head" and p.has_trait(&"HOOD"):
		a.hood = p
	s.process_physics_priority = 50           # after the bodies have moved
	p.add_child(s)
	return s


## How a thing with its opening upwards sits down over a head.
static func over_head(p: Prop) -> Transform3D:
	return Transform3D(Basis(Vector3.RIGHT, PI), Vector3(0.0, CROWN_M + p.bounds().position.y, SKULL.z))


func _physics_process(delta: float) -> void:
	if not is_instance_valid(who) or left_s <= 0.0 or who is Opponent and (who as Opponent).limbs.lacks(bone):
		let_go()
		return
	left_s -= delta
	_t += 1
	prop.global_transform = _from.interpolate_with((who.bone_now(bone) * (who.body.tug() if bone == &"Head" else Transform3D.IDENTITY) * offset).orthonormalized(), smoothstep(0.0, SETTLE, _t))


func let_go() -> void:
	set_physics_process(false)
	name = "Gone"
	if is_instance_valid(who) and who.hood == prop:
		who.hood = null
	var v := Vector3.UP * 1.5
	if is_instance_valid(who):
		var side := (prop.global_transform * prop.bounds().get_center() - who.bone_now(bone).origin).slide(Vector3.UP)
		v += side.normalized() if side.length() > 0.12 else -who.facing()      # off on the side it sits, not through him
	prop.let_go(v, Vector3(2.0, 1.0, 1.0))
	if then.is_valid():
		then.call()
	if is_instance_valid(who) and not who.is_down() and prop.state == Defs.PropState.LOOSE:
		prop.collision_layer = 0
		prop.collision_mask &= ~Layers.RAGDOLL
		for i in PAST_HIM:
			await get_tree().physics_frame
		if prop.holder == null:
			prop._solid(true)
	queue_free()
