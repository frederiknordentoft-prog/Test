extends Node
@warning_ignore_start("unused_signal")
signal hit_landed(e: HitEvent)
signal fixed_struck(e: HitEvent)     ## what stands there for good was struck; the victim is its body, see TestRoom.is_of
signal crashed(e: HitEvent)          ## a robot flew into something: the victim is himself, and it is what that cost him
signal limb_broken(actor: Node3D, part: StringName, at: Vector3, way: Vector3)      ## see Limbs; `way`: where the blow went
signal prop_state_changed(prop: Node3D, from: Defs.PropState, to: Defs.PropState)
signal prop_broken(prop: Node3D, by: Node3D)
signal prop_lost(prop: Node3D)       ## out of the room, whole
signal prop_bumped(prop: Node3D, point: Vector3, impulse_ns: float)
signal rack_struck(who: Node3D, at: Vector3, push: Vector3)     ## something heavy was swung against it, or a man came flying; `push`: how hard, m/s
signal trait_fired(prop: Node3D, id: StringName, at: Vector3)
signal blasted(at: Vector3)          ## something went off
signal prop_thrown(prop: Node3D, by: Node3D)
signal prop_torn(prop: Node3D, by: Node3D)
signal swing_started(actor: Node3D, heavy: bool)
signal cocked(actor: Node3D)       ## as hard as it gets: now is the moment
signal actor_down(actor: Node3D)
signal actor_tripped(actor: Node3D)
signal body_landed(actor: Node3D, at: Vector3, speed: float)
signal actor_up(actor: Node3D)
@warning_ignore_restore("unused_signal")


## Shared tables let go of their resources, so nothing is left behind at exit.
func _exit_tree() -> void:
	ClipLibrary.clear()
	ActorBody.clear()
	AttackLib.clear()
	PropTrait.clear()
	ImpactFx.clear()
	Dizzy.clear()
	Contour.clear()
	HeldBody.clear()
	OpponentKind.clear()
	Clothes.clear()
	Harm.clear()
