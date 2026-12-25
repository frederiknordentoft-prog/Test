class_name Attached
extends Node
## A thing that sits on somebody for a while: over the head, stuck to the chest, round the legs. Then it falls off.

var prop: Prop
var who: Actor
var bone: StringName
var offset: Transform3D          ## of the thing, in the space of the bone
var left_s := 0.0
var then := Callable()
const SETTLE := 5.0              ## ticks to get from where it was into its place
var _from: Transform3D
var _t := 0


static func on(p: Prop, a: Actor, to_bone: StringName, at: Transform3D, seconds: float, afterwards := Callable()) -> Attached:
	if p == null or p.state == Defs.PropState.BROKEN or p.has_node("Attached"):
		return null
	var s := Attached.new()
	s.name = "Attached"
	s.prop = p
	s.who = a
	s.bone = to_bone
	s.offset = at
	s.left_s = seconds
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
	s.process_physics_priority = 50           # after the bodies have moved
	p.add_child(s)
	return s


func _physics_process(delta: float) -> void:
	if not is_instance_valid(who) or left_s <= 0.0:
		let_go()
		return
	left_s -= delta
	_t += 1
	prop.global_transform = _from.interpolate_with((who.bone_now(bone) * offset).orthonormalized(), smoothstep(0.0, SETTLE, _t))


func let_go() -> void:
	set_physics_process(false)
	name = "Gone"
	var v := Vector3.UP * 1.5 + (-who.facing() if is_instance_valid(who) else Vector3.ZERO) * 1.0
	prop.let_go(v, Vector3(2.0, 1.0, 1.0))
	if then.is_valid():
		then.call()
	queue_free()
