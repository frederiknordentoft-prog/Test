extends PropTrait
## A pile: every throw sends the top one and he keeps the rest, until there is only one left. What is pushed and not
## thrown loses its top one to whoever it runs into. The pile itself gets lower in Prop._show_wear.

const ON := 6.0                     ## how fast it flies on from a trolley that is stopped, m/s


func launches(by: Actor, v: Vector3, w: Vector3) -> bool:
	if not _has_more():
		return false
	var piece := _send(by, v, w)
	piece.aimed_high = by is Player and (by as Player).zone > 0
	Events.prop_thrown.emit(piece, by)
	prop.wear()
	return true


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if thrown and prop.def.grip == Defs.Grip.PUSH and _has_more():
		_send(prop.instigator, e.direction * ON + Vector3.UP * 2.0, Vector3.UP * 6.0)      # the blow itself takes it off the pile


func _has_more() -> bool:
	return prop.hp > 1 and not prop.def.breaks_into.is_empty()


func _send(by: Node3D, v: Vector3, w: Vector3) -> Prop:
	var piece := PropRegistry.spawn(prop.def.breaks_into[0])
	prop.get_parent().add_child(piece)
	piece.global_transform = prop.global_transform
	if prop.def.grip == Defs.Grip.PUSH:
		piece.global_position += Vector3.UP * (prop.height * 0.5 + 0.15)
	piece.reset_physics_interpolation()
	for t in piece.traits:
		t.launches(by, v, w)
	piece.let_go(v, w, true)
	piece.instigator = by
	fired(piece.global_position)
	return piece
