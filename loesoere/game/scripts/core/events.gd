extends Node
@warning_ignore_start("unused_signal")
signal hit_landed(e: HitEvent)
signal fixed_struck(e: HitEvent)     ## what stands there for good was struck; the victim is its body, see TestRoom.is_of
signal goods_struck(e: HitEvent, at: Array[Vector3])     ## a blow went through what stands by the row, at these places
signal goods_went(mat: Defs.Mat, at: Vector3, many: int, burst: bool)      ## off their shelf, in pieces or whole
signal goods_landed(mat: Defs.Mat, at: Vector3, speed: float)
signal sign_out(at: Vector3)                       ## a lit sign went dark
signal fixed_broken(mat: Defs.Mat, at: Vector3, size: float)       ## part of the shop itself went to pieces
signal crashed(e: HitEvent)          ## a robot flew into something: the victim is himself, and it is what that cost him
signal limb_broken(actor: Node3D, part: StringName, at: Vector3, way: Vector3)      ## see Limbs; `way`: where the blow went
signal limb_torn(actor: Node3D, part: StringName, at: Vector3, way: Vector3)        ## and this one came right off him: the head too
signal prop_state_changed(prop: Node3D, from: Defs.PropState, to: Defs.PropState)
signal prop_broken(prop: Node3D, by: Node3D)
signal prop_lost(prop: Node3D)       ## out of the room, whole
signal prop_bumped(prop: Node3D, point: Vector3, impulse_ns: float)
signal rack_struck(who: Node3D, at: Vector3, push: Vector3)     ## something heavy was swung against it, or a man came flying; `push`: how hard, m/s
signal trait_fired(prop: Node3D, id: StringName, at: Vector3)
signal heard(bank: String, at: Vector3, db: float, pitch: float)      ## what makes a sound of its own, see ImpactAudio
signal blasted(at: Vector3)          ## something went off
signal cracked(at: Vector3)          ## and something small
signal lit(at: Vector3)              ## a fuse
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
	RobotParts.clear()
	LooseLimb.clear()
	Harm.clear()
	Fires.clear()
	AimMark.clear()
