extends PropTrait
## A blow in time sends what is thrown at him back to the one who threw it. What lies about goes off faster than with
## anything else.

const REACH_M := 1.9             ## it is met when the blow lands, no further off than this
const NEAR_M := 0.85             ## or before that, when it would be on him first
const LEAST := 8.0               ## m/s
const STOP := 4                  ## ticks they hang together after the blow
const CHEST_M := 1.1
const MORE := 1.5


func on_swing(by: Actor, _heavy: bool) -> void:
	if by is Player and (by as Player).charge > 0:
		return                       # he holds the blow back: nothing comes of that yet
	var reach := REACH_M if by.runner.at_contact() else NEAR_M
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p == prop or p.state != Defs.PropState.THROWN or p.freeze or p.owns_hits or p.instigator == by:
			continue
		var to := (p.global_position - by.global_position).slide(Vector3.UP)
		if to.length() < reach and to.dot(by.facing()) > 0.0 and to.dot(p.linear_velocity) < 0.0:
			_send_back(p, by)


func _send_back(p: Prop, by: Actor) -> void:
	var speed := maxf(p.linear_velocity.length(), LEAST)
	var dir := -p.linear_velocity.slide(Vector3.UP).normalized()
	var up := 1.0
	if is_instance_valid(p.instigator):
		var to := p.instigator.global_position + Vector3.UP * CHEST_M - p.global_position
		dir = to.slide(Vector3.UP).normalized()
		var t := to.slide(Vector3.UP).length() / speed
		up = clampf(to.y / maxf(t, 0.01) + 0.5 * Actor.FALL_G * t, -2.0, speed * 0.6)
	p.launch(dir * speed + Vector3.UP * up, by)
	# it waits against the thing in his hands until the blow is there; what the blow itself would do to it is forgotten
	p.hold_still(by.runner.def.contact_tick() - by.runner.tick + STOP)
	ImpactFx.slap(room(), p.global_position, dir, 0.4)
	fired(p.global_position)


func on_contact(by: Actor, _hits: int, _heavy: bool) -> void:
	for who: Variant in by.sweep.found:
		if not is_instance_valid(who) or not who is Prop:
			continue
		var p := who as Prop
		if p.state == Defs.PropState.THROWN and not p.freeze and p.instigator == by:
			p.launch(p.linear_velocity * MORE, by)
			fired(p.global_position)
