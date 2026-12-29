extends PropTrait
## It shoots where he points: at the arm, the leg or the head of a robot, at a thing, at what stands on a shelf. A shot is there on the
## tick he presses, goes through glass and one row of goods, and stops in the rest. Each is a blow like any other, so what breaks, comes
## off or is paid for does so by the same rules. Nobody loads it again: it clicks once, and then it is a club.

## `shots` in it. `ns`: what one bullet does to a robot, `head` so many times that, `push`: what it moves him with, `thing`: what it does to
## everything else. `pellets` at a time, `wide` degrees to each side; whole until `near` m, `least` of it is left at `far`. `every`: ticks
## between two; `auto`: as long as the button is down; `nails`: they stay, and do no more than shake him. `kick`: how far the camera goes, m,
## `back`: and he, m/s. `jumps`: ticks the thing jumps in his hands. `racks`: ticks after the shot that the slide goes back by hand.
const GUNS := {
	&"pistol": {"shots": 12, "ns": 115.0, "head": 2.3, "push": 58.0, "thing": 95.0, "every": 12, "sound": "shot_pistol", "kick": 0.03, "back": 0.0, "jumps": 12, "slide": 0.055},
}
const RANGE_M := 16.0
const FROM_M := 1.25               ## the shot leaves him this high up, whatever his arms are doing
const REST := 0.5                  ## what is left of it behind the first row of goods, and the pane of glass before them
const THROUGH := 6                 ## it goes through no more things than this
const CONE_DEG := 16.0             ## with a controller: whoever stands so near the way he points is the one he means
const AIM_M := 1.15                ## and with nobody there it goes off level, this high up
const OUT_M := 0.45                ## the mouth is at least so far out before him, or the shot is drawn from there
const SHOWS := {1: "Head", 0: "UpperChest", -1: "LeftLowerLeg"}

var left := 0
var clicked := false               ## and he knows it
var shot_at := -999                ## the tick of the last one
var ends := Vector3.INF            ## where a shot would stop now, for the line that shows it
var open := true                  ## and that is what he points at
var gun: Dictionary
var _aims := Vector3.INF
var _slide: Node3D


func setup() -> void:
	gun = GUNS.get(prop.def.id, GUNS[&"pistol"])
	left = gun["shots"]
	_slide = prop.get_node_or_null("Slide") as Node3D


## Loaded, or not yet known to be empty: the button is the trigger's.
func points() -> bool:
	return not clicked and prop.nozzle != null


func shots() -> int:
	return left


func auto() -> bool:
	return gun.has("auto")


func aims_at() -> Vector3:
	return _aims


## Ticks since the last shot.
func since() -> int:
	return Engine.get_physics_frames() - shot_at


func empty() -> void:
	left = 0
	clicked = true


func tick(_delta: float) -> void:
	if _slide and since() < 60:
		_slide.position = -_way_of() * float(gun["slide"]) * _slid()


## How far back the slide is, 0..1.
func _slid() -> float:
	var t := since()
	return clampf(t / 2.0, 0.0, 1.0) * (1.0 - smoothstep(4.0, 9.0, t))


## Which way the barrel points on the thing itself.
func _way_of() -> Vector3:
	return prop.nozzle.transform.basis.y.normalized()


## Every tick it is held up: where he points it, and where a shot would stop.
func sight(by: Actor) -> void:
	var to := _target(by)
	_aims = to["at"]
	var met := _way(by, to, _dir(by, _aims))
	ends = met[-1]["at"] if not met.is_empty() else _from(by) + _dir(by, _aims) * RANGE_M
	open = to["free"] or not met.is_empty() and met.any(func(m: Dictionary) -> bool: return _is_it(m, to))


## He presses. True when that was a shot, or the click that says there are no more.
func pull(by: Actor) -> bool:
	if since() < int(gun["every"]):
		return false
	shot_at = Engine.get_physics_frames()
	if left <= 0:
		clicked = true
		Events.heard.emit("click", prop.global_position, -2.0, 1.0)
		return true
	left -= 1
	var to := _target(by)
	_shoot(by, to, _dir(by, to["at"]))
	return true


# --- where to -----------------------------------------------------------------------------------------------------------

func _from(by: Actor) -> Vector3:
	return by.global_position + Vector3.UP * FROM_M


func _dir(by: Actor, at: Vector3) -> Vector3:
	return (at - _from(by)).normalized()


## What he points at: {at, who, bone, what, free}. `free`: at nothing that a shot has to get to.
func _target(by: Actor) -> Dictionary:
	var from := _from(by)
	var i := (by as Player).intent if by is Player else null
	var out := {"at": Vector3.INF, "who": null, "bone": &"", "what": null, "free": false}
	var who := i.who if i and is_instance_valid(i.who) and not i.who.is_down() else null
	if who == null and i and i.on == null and not is_instance_valid(i.stands) and not i.spot.is_finite():
		who = _before(by, i.aim if i.aim != Vector3.ZERO else by.facing())
	if who:
		out["who"] = who
		out["bone"] = _bone(who, i.part if i.who else &"", i.zone)
		out["at"] = _middle(who, out["bone"])
	elif i and is_instance_valid(i.on):
		out["what"] = i.on
		out["at"] = i.on.global_transform * (i.on as Prop).center_of_mass
	elif i and is_instance_valid(i.stands):
		out["what"] = i.stands
		out["at"] = i.at
	elif i and i.spot.is_finite() and (i.spot - from).slide(Vector3.UP).length() > 0.3:
		out["at"] = i.spot
		out["free"] = true
	else:
		out["at"] = Vector3(from.x, by.global_position.y + AIM_M, from.z) + (i.aim if i and i.aim != Vector3.ZERO else by.facing()) * 6.0
		out["free"] = true
	return out


## With a stick he only points a way: the one nearest to it.
func _before(by: Actor, way: Vector3) -> Opponent:
	var best: Opponent = null
	var least := deg_to_rad(CONE_DEG)
	for n in prop.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var to := (o.body_at() - by.global_position).slide(Vector3.UP)
		if o.is_down() or not o.can_be_hit() or to.length() > RANGE_M:
			continue
		var off := maxf(way.angle_to(to) - atan2(0.25, to.length()), 0.0) + to.length() * 0.004
		if off < least:
			least = off
			best = o
	return best


func _bone(o: Opponent, part: StringName, zone: int) -> StringName:
	if part in Limbs.ALL:
		return StringName(Limbs.below(part))
	return StringName(SHOWS[1 if zone > 0 else 0 if part == Limbs.BODY else zone])


func _middle(o: Opponent, bone: StringName) -> Vector3:
	var c := o.ragdoll._capsule(o.ragdoll.bones[String(bone)])
	return ((c[0] as Vector3) + (c[1] as Vector3)) * 0.5


func _is_it(m: Dictionary, to: Dictionary) -> bool:
	return m["body"] == to["what"] or to["who"] and m["who"] == to["who"]


## All that a bullet from him along `dir` meets, in order, until it stops: {body, who, bone, at}. Whoever he points at takes it where he
## points: an arm he has up before it does not have it instead.
func _way(by: Actor, to: Dictionary, dir: Vector3, far := RANGE_M) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	var q := PhysicsRayQueryParameters3D.create(_from(by), _from(by) + dir * far, Layers.WORLD | Layers.PROPS | Layers.GOODS | Layers.RAGDOLL | Layers.FLUNG)
	q.exclude = [prop.get_rid()]
	var goods := false
	for n in THROUGH:
		var hit := prop.get_world_3d().direct_space_state.intersect_ray(q)
		if hit.is_empty():
			break
		var body := hit["collider"] as CollisionObject3D
		var met := {"body": body, "who": null, "bone": &"", "at": hit["position"], "n": hit["normal"]}
		q.exclude = q.exclude + [body.get_rid()]
		if body is PhysicalBone3D:
			var o := body.get_meta(&"actor") as Opponent
			if o == null or not o.can_be_hit():
				continue
			met["who"] = o
			met["bone"] = StringName((body as PhysicalBone3D).bone_name)
			if o == to["who"] and to["bone"]:
				met["bone"] = to["bone"]
				met["at"] = _skin(o, to["bone"], dir)
			out.append(met)
			break
		out.append(met)
		var row := body.collision_layer == Layers.GOODS
		if not (row and not goods or body.has_meta(&"glass")):
			break
		goods = goods or row
	return out


## Where on that bone it goes in.
func _skin(o: Opponent, bone: StringName, dir: Vector3) -> Vector3:
	var c := o.ragdoll._capsule(o.ragdoll.bones[String(bone)])
	return ((c[0] as Vector3) + (c[1] as Vector3)) * 0.5 - dir * float(c[2])


# --- what it does --------------------------------------------------------------------------------------------------------

func _shoot(by: Actor, to: Dictionary, dir: Vector3) -> void:
	var mouth := prop.mouth().origin
	if (mouth - by.global_position).dot(dir) < OUT_M:      # he is still on his way round
		mouth = _from(by) + dir * OUT_M
	var met := _way(by, to, dir)
	var stop: Vector3 = met[-1]["at"] if not met.is_empty() else _from(by) + dir * RANGE_M
	ImpactFx.shot(room(), mouth, stop, dir)
	_lands(by, met, dir, 1.0)
	fired(mouth)
	Events.heard.emit(gun["sound"], mouth, 2.0, 1.0)
	Events.heard.emit("casing", by.global_position, -8.0, 1.0)
	ImpactFx.casing(room(), mouth - dir * 0.2, by.global_basis.x * (1.0 if by.main_left else -1.0))
	if float(gun["back"]) > 0.0:
		by.velocity -= dir.slide(Vector3.UP).normalized() * float(gun["back"])
	if by is Player and room() is TestRoom and (room() as TestRoom).camera:
		(room() as TestRoom).camera.kick(-dir, gun["kick"])


## `share`: so much of a bullet.
func _lands(by: Actor, met: Array[Dictionary], dir: Vector3, share: float) -> void:
	for m in met:
		if m["who"]:
			_hits(by, m, dir, float(gun["ns"]) * share, float(gun["push"]) * share)
		elif is_instance_valid(m["body"]):
			_strikes(by, m, dir, share)
			share *= REST


func _event(by: Actor, victim: Node3D, at: Vector3, dir: Vector3, push: float, harm: float) -> HitEvent:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = victim
	e.prop = prop
	e.shot = true
	e.point = at
	e.touch = at
	e.direction = dir.slide(Vector3.UP).normalized()
	e.impulse_ns = push
	e.hurt = harm / push
	return e


func _hits(by: Actor, m: Dictionary, dir: Vector3, harm: float, push: float) -> void:
	var o := m["who"] as Opponent
	var head: bool = m["bone"] == &"Head"
	var e := _event(by, o, m["at"], dir, push, harm * (float(gun["head"]) if head else 1.0))
	e.bone = m["bone"]
	e.aimed_high = head
	e.meant = true
	e.met = o.held if o._guards(e) else null
	Events.hit_landed.emit(e)


func _strikes(by: Actor, m: Dictionary, dir: Vector3, share: float) -> void:
	var body := m["body"] as CollisionObject3D
	var e := _event(by, body, m["at"], dir, float(gun["push"]) * share, float(gun["thing"]) * share)
	if body is Prop:
		Events.hit_landed.emit(e)
		(body as Prop).struck(e)
	elif body.collision_layer == Layers.GOODS:
		Events.goods_struck.emit(e, [e.point] as Array[Vector3])
	elif body.has_meta(&"stuff"):
		Events.fixed_struck.emit(e)
