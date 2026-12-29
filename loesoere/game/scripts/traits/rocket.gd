extends PropTrait
## Full of gas. A hard blow, given or taken, or a throw that ends somewhere knocks the valve off it: it hisses and shakes for 0.8 s
## with a flame out of the top, shoots off bottom first the way it lies, and goes off at the first thing it meets (see Blast).
## In his hands it goes when the time is up, the way he looks.

const HISS_S := 0.8
const SPEED := 13.0
const FLY_S := 0.6
const HARD_NS := 45.0             ## a blow no harder than this only rings: a kick is, a quick jab is not
const BUMP_NS := 60.0
const LIES := 0.8                 ## steeper than this it does not go the way it points, but away from what struck it
const BACK_AT := 0.3              ## nor back at whoever sent it: then it goes on the way it was sent, or away from him when it has bounced
const HIGH_M := 0.55
const TURNS := 14.0
const MET := 0.6                  ## it has met something when it has less of its speed left than this
const HIS_OWN := 10               ## ticks before it can go off against whoever sent it
const SITS := 0.08                ## so much of its speed it loses a tick while it hisses: it stays about where it was struck to
const RATTLES := 5.0
const NEXT_M := 0.75               ## its flame lights another bottle, or a fuse, that stood no further off than this when it began,
const NEXT_S := 0.3                ## so long after
var lit := false
var _took := 0.0                  ## out of the player, by being swung or thrown at him
var _t := 0.0
var _way := Vector3.ZERO          ## it flies; which way
var _from := Vector3.ZERO         ## the way of the blow that set it off
var _flown := 0
var _flame: CPUParticles3D
var _next: Array[Prop] = []


## A light blow dents it, and the last one it can take sets it off as a hard one does: it never goes to pieces in his hands unwarned.
func on_hit(e: HitEvent, victim: Actor, thrown: bool) -> void:
	if victim is Player:
		_took += e.harm_ns()
	if thrown or lit or prop.hp <= 1 or (e.attacker as Actor).runner.heavy:
		prop.hp = maxi(prop.hp, 2)
		_light(e.direction)


func on_struck(e: HitEvent) -> bool:
	if e.impulse_ns >= HARD_NS:
		if e.attacker:
			prop.instigator = e.attacker
		_light(e.direction)
	return false


func on_ground_hit(_point: Vector3, impulse: float) -> void:
	if impulse > BUMP_NS and prop.instigator and _way == Vector3.ZERO:
		var way := prop._prev_v.slide(Vector3.UP).normalized()
		_light(way if way.dot(_to_him()) < BACK_AT else -_to_him())


func _to_him() -> Vector3:
	return (prop.instigator.global_position - prop.global_position).slide(Vector3.UP).normalized()


func _light(way: Vector3) -> void:
	if lit:
		return
	lit = true
	_from = way
	for p: Prop in prop.get_tree().get_nodes_in_group("props"):
		if p != prop and p.global_position.distance_to(prop.global_position) < NEXT_M and (p.has_trait(&"ROCKET") or p.has_trait(&"SALVO")):
			_next.append(p)
	_flame = ImpactFx.valve(prop, prop.nozzle.position if prop.nozzle else Vector3.UP * prop.height * 0.5)
	fired(prop.global_position)


func tick(delta: float) -> void:
	if not lit:
		return
	_t += delta
	if _t >= NEXT_S:
		for i in _next.size():
			if is_instance_valid(_next[i]):
				_next[i].struck(Fires.event(_next[i], _next[i].global_position, Fires.LIGHTS_NS, prop.instigator))
		_next.clear()
	if _way == Vector3.ZERO:
		if _t >= HISS_S:
			_go()
		elif prop.holder == null and not prop.freeze:
			prop.sleeping = false
			prop.linear_velocity -= prop.linear_velocity.slide(Vector3.UP) * SITS
			prop.angular_velocity += Vector3(sin(_t * 71.0), sin(_t * 53.0), sin(_t * 89.0)) * RATTLES * _t
		return
	_flown += 1
	if _flown > 1 and _meets() or _t >= HISS_S + FLY_S:
		PropBreaker.shatter(prop, _way * 2.0, prop.instigator)
		return
	var on := -prop.global_basis.y
	prop.sleeping = false
	prop.angular_velocity = on.cross(_way) * TURNS if on.dot(_way) > -0.9 else prop.global_basis.x * TURNS
	prop.linear_velocity = _way * SPEED + Vector3.UP * clampf((HIGH_M - prop.global_position.y) * 5.0, -1.5, 2.5)


## Out of his hands, off the wall or up from the floor.
func _go() -> void:
	var on := (-prop.global_basis.y).slide(Vector3.UP)
	_way = on.normalized() if on.length() > sqrt(1.0 - LIES * LIES) else _from.slide(Vector3.UP).normalized()
	if prop.holder:
		_way = (prop.holder as Actor).facing()
		(prop.holder as Actor).drop_item()
	elif prop.instigator and _way.dot(_to_him()) > BACK_AT:
		_way = _from.slide(Vector3.UP).normalized()
	if _way == Vector3.ZERO:
		_way = Vector3.BACK
	prop.come_loose()
	prop.owns_hits = true
	prop.launch(_way * SPEED, prop.instigator)


func _meets() -> bool:
	for b in prop.get_colliding_bodies():
		var who := (b.get_meta(&"actor") if b.has_meta(&"actor") else b) as Node3D
		if who is Actor and not (who as Actor).dead and (who != prop.instigator or _flown > HIS_OWN):
			return true
	for n in prop.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor          # the player has nothing that it touches
		if a is Player and (a != prop.instigator or _flown > HIS_OWN) and (a.global_position - prop.global_position).slide(Vector3.UP).length() < 0.45:
			return true
	return prop.linear_velocity.dot(_way) < SPEED * MET


func on_break(at: Vector3, _v: Vector3) -> void:
	Blast.off(room(), at, prop.instigator).took = _took
