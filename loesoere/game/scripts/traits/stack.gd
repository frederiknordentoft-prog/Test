extends PropTrait
## A pile: every throw sends the top one and he keeps the rest, until there is only one left. What is pushed and not
## thrown loses its top one to whoever it runs into, and the rest slide off when it goes over. The pile itself gets lower in Prop._show_wear.

const ON := 6.0                     ## how fast it flies on from a trolley that is stopped, m/s
const TIPS := 0.93                 ## leaning further than this (its own up against that of the world) nothing stays on it
const EVERY := 4                    ## ticks between one and the next
const OFF := Vector3(1.2, 1.2, 2.2) ## how fast they go: to each end of it, up, and down the slope, m/s
var _next := 0
var _thrown_off := false           ## the last one it ran into sent it over


func launches(by: Actor, v: Vector3, w: Vector3) -> bool:
	if not _has_more():
		return false
	var piece := _send(by, v, w)
	piece.aimed_high = by is Player and (by as Player).zone > 0
	Events.prop_thrown.emit(piece, by)
	prop.wear()
	return true


func tick(_delta: float) -> void:
	var up := prop.global_basis.y
	if not _thrown_off or prop.freeze_ticks > 0 or up.y > TIPS or not _has_more():
		return
	_next -= 1
	if _next > 0:
		return
	_next = EVERY
	var slope := up.slide(Vector3.UP).normalized()
	var along := slope.cross(Vector3.UP) * (1.0 if prop.hp % 2 == 0 else -1.0)
	_send(prop.instigator, prop.linear_velocity + along * OFF.x + Vector3.UP * OFF.y + slope * OFF.z, along * 6.0)
	prop.wear()


func on_hit(e: HitEvent, _victim: Actor, thrown: bool) -> void:
	if thrown and prop.def.grip == Defs.Grip.PUSH and _has_more():
		_thrown_off = e.into_him < 1.0
		_send(prop.instigator, e.direction * ON + Vector3.UP * 2.0, Vector3.UP * 6.0)      # the blow itself takes it off the pile


func _has_more() -> bool:
	return prop.hp > 1 and not prop.def.breaks_into.is_empty()


func _send(by: Node3D, v: Vector3, w: Vector3) -> Prop:
	var piece := PropRegistry.spawn(prop.def.breaks_into[0])
	prop.get_parent().add_child(piece)
	piece.global_transform = prop.global_transform
	if prop.def.grip == Defs.Grip.PUSH:
		piece.global_position += prop.global_basis.y * (prop.height * 0.5 + 0.15)
	piece.reset_physics_interpolation()
	for t in piece.traits:
		t.launches(by, v, w)
	piece.let_go(v, w, true)
	piece.instigator = by
	fired(piece.global_position)
	return piece
