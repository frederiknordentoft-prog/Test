extends PropTrait
## It shoots where he points: at the arm, the leg or the head of a robot, at a thing, at what stands on a shelf. A shot is there on the
## tick he presses, goes through glass and one row of goods, and stops in the rest. Each is a blow like any other, so what breaks, comes
## off or is paid for does so by the same rules. Nobody loads it again: after the last one it clicks, and then it is a club.

## `shots` in it. `ns`: what one bullet does to a robot, `head` so many times that, `push`: what it moves him with, `thing`: what it does to
## everything else. `fan`: degrees to the side of each that goes at a time, and all of it is left until `near` m, `least` at `far`.
## `every`: ticks between two; `auto`: as long as the button is down. `kick`: how far the camera goes, m, `back`: and he, m/s. `slide`: how
## far that goes back, m, `racks`: and so many ticks after the shot when he has to do it himself. `hurls`: and off goes who gets all of it, m/s, `nails`: they sit where they went in,
## `tears`: how much more easily than its weight it takes a limb off when all of it goes into that one,
## `sweeps`: and so far to each side what stands on the same shelf comes down after it, m.
const GUNS := {
	&"pistol": {"shots": 8, "ns": 115.0, "head": 2.3, "push": 58.0, "thing": 95.0, "every": 12, "sound": "shot_pistol", "kick": 0.03, "back": 0.0, "slide": 0.055},
	&"shotgun": {"shots": 5, "ns": 47.0, "head": 1.9, "push": 28.0, "thing": 62.0, "fan": [0.0, 0.0, -1.5, 1.5, -5.0, 5.0, -11.0, 11.0], "near": 1.8, "far": 6.0, "least": 0.25,
		"every": 42, "sound": "shot_shotgun", "kick": 0.08, "back": 2.4, "slide": 0.11, "racks": 14, "tears": 2.8, "hurls": 7.5, "sweeps": 0.85, "big": 1.3, "case": Color(0.85, 0.1, 0.08)},
	&"nail_gun": {"shots": 60, "ns": 17.0, "head": 1.5, "push": 9.0, "thing": 30.0, "every": 8, "auto": true, "nails": true, "sound": "shot_nail", "kick": 0.006, "back": 0.0, "slide": 0.02, "big": 0.45},
}
const NOBODY := {"who": null, "bone": &"", "what": null}
const ONE: Array = [0.0]
const UP_DEG := 2.0                ## and every other of them so much higher or lower
const HURLS_FROM := 0.6            ## it takes so much of all of it to do that
const SHELF_M := 0.22               ## up and down from where it went in: that is one shelf
const ON_FLOOR_M := 0.6            ## what is hit lower than this may stand on the floor, and that does not jump
const JUMPS_KG := 15.0             ## and off it goes what weighs no more than this, so fast, m/s
const JUMPS_MS := 1.8
const RANGE_M := 16.0
const FROM_M := 1.25               ## the shot leaves him this high up, whatever his arms are doing
const REST := 0.5                  ## what is left of it behind the first row of goods, and the pane of glass before them
const THROUGH := 6                 ## it goes through no more things than this
const CONE_DEG := 16.0             ## with a controller: whoever stands so near the way he points is the one he means
const AIM_M := 1.15                ## and with nobody there it goes off level, this high up
const ARMS_M := 2.2                ## what is nearer than this he points past: or the barrel would turn in on it
const OUT_M := 0.45                ## the mouth is at least so far out before him, or the shot is drawn from there
const ROUND_DEG := 40.0            ## no further off than this the barrel points, and it goes off
const CLOTHES_M := 0.035             ## so far out over the shape that is struck he is drawn
const SHOWS := {1: "Head", 0: "UpperChest", -1: "LeftLowerLeg"}

var left := 0
var clicked := false               ## and he knows it
var shot_at := -999                ## the tick of the last one
var ends := Vector3.INF            ## where a shot would stop now, for the line that shows it
var open := true                  ## and that is what he points at
var up := false                   ## the barrel points there too: he can be on his way round to it
var gun: Dictionary
var _aims := Vector3.INF
var _slide: Node3D
var _hand := Vector3.ZERO


func setup() -> void:
	gun = GUNS.get(prop.def.id, GUNS[&"pistol"])
	left = gun["shots"]
	_slide = prop.get_node_or_null("Slide") as Node3D
	_hand = prop._grip_b.position if prop._grip_b else Vector3.ZERO


## Up as long as there is something in it, and until the last shot is over.
func points() -> bool:
	return not clicked and prop.nozzle != null


func shots() -> int:
	return left


## What one press does to a head or, `things`, to a thing, N·s, when most of it goes where it should.
static func worth(id: StringName, things := false) -> float:
	var of: Dictionary = GUNS.get(id, GUNS[&"pistol"])
	return (float(of["thing"]) if things else float(of["ns"]) * float(of["head"])) * maxf((of.get("fan", ONE) as Array).size() * 0.6, 1.0)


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
	if left <= 0 and not clicked and since() >= int(gun["every"]):
		clicked = true
		Events.heard.emit("click", prop.global_position, -2.0, 1.0)
	if _slide == null or clicked or since() > 60:
		return
	var off := -_way_of() * float(gun["slide"]) * _slid()
	_slide.position = off
	if gun.has("racks"):
		prop._grip_b.position = _hand + off               # his hand is on it
		if since() == int(gun["racks"]) and prop.holder:
			Events.heard.emit("pump", prop.global_position, 0.0, 1.0)
			_throws_out(prop.holder as Actor)


## How far back the slide is, 0..1.
func _slid() -> float:
	var t := float(since() - int(gun.get("racks", 0)))
	return smoothstep(0.0, 5.0, t) * (1.0 - smoothstep(9.0, 16.0, t)) if gun.has("racks") else clampf(t / 2.0, 0.0, 1.0) * (1.0 - smoothstep(4.0, 9.0, t))


## So far into the jump in his hands he is, s. See Player._points.
func jump_s() -> float:
	return since() / 60.0


## The barrel is round where he points, or as good as: a shot that is seen to leave it goes the way it points.
func is_round(by: Actor) -> bool:
	return prop.mouth().basis.y.slide(Vector3.UP).angle_to(((_target(by)["at"] as Vector3) - _from(by)).slide(Vector3.UP)) < deg_to_rad(ROUND_DEG)


func _throws_out(by: Actor) -> void:
	var out := by.global_basis.x * (1.0 if by.main_left else -1.0)
	ImpactFx.casing(room(), prop.mouth().origin - prop.mouth().basis.y * 0.25, out, gun.get("case", ImpactFx.BRASS), Vector3(0.028, 0.028, 0.065) * (1.5 if gun.has("case") else 1.0))


## Which way the barrel points on the thing itself.
func _way_of() -> Vector3:
	return prop.nozzle.transform.basis.y.normalized()


## Every tick it is held up: where he points it, and where a shot would stop.
func sight(by: Actor) -> void:
	var to := _target(by)
	var dir := _dir(by, to["at"])
	_aims = _from(by) + dir * maxf(_from(by).distance_to(to["at"]), ARMS_M)
	var met := _way(by, to, dir)
	up = is_round(by)
	ends = met[-1]["at"] if not met.is_empty() else _from(by) + dir * RANGE_M
	open = to["free"] or not met.is_empty() and met.any(func(m: Dictionary) -> bool: return _is_it(m, to))


## He presses. True when that was a shot.
func pull(by: Actor) -> bool:
	if left <= 0 or since() < int(gun["every"]):
		return false
	shot_at = Engine.get_physics_frames()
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
		var below := StringName(Limbs.below(part))
		return below if not o.limbs.lacks(below) else &"UpperChest" if o.limbs.lacks(Limbs.bones_of(part)[0]) else StringName(Limbs.bones_of(part)[0])
	var shows := StringName(SHOWS[1 if zone > 0 else 0 if part == Limbs.BODY else zone])
	return shows if not o.limbs.lacks(shows) else &"UpperChest"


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


# --- in somebody else's hands: see Marksman -------------------------------------------------------------------------------

const FOE_NS := 50.0               ## of the 220 he can take
const FOE_PUSH := 45.0
const FOE_M := 0.32                ## he is hit when he stands no further than this from the line


func dir_to(by: Actor, at: Vector3) -> Vector3:
	return _dir(by, at)


## Where it would stop now, or in the player.
func ends_at(by: Actor, dir: Vector3) -> Vector3:
	var met := _way(by, NOBODY, dir)
	var p := (by as Opponent).enemy
	var far := _along(by, p, dir)
	var end: Vector3 = met[-1]["at"] if not met.is_empty() else _from(by) + dir * RANGE_M
	return end if far == INF or _from(by).distance_to(end) < far else _from(by) + dir * far


## How far along it he stands. INF: beside it.
func _along(by: Actor, p: Actor, dir: Vector3) -> float:
	var to := (p.global_position - by.global_position).slide(Vector3.UP)
	var flat := dir.slide(Vector3.UP).normalized()
	return to.dot(flat) if to.dot(flat) > 0.0 and to.slide(flat).length() < FOE_M else INF


## An opponent's shot, that way and no other: into whoever is in it, the player too.
func fires(by: Actor, dir: Vector3) -> void:
	shot_at = Engine.get_physics_frames()
	left -= 1
	clicked = left == 0
	var p := (by as Opponent).enemy
	var far := _along(by, p, dir)
	var hits := far < INF and p.can_be_hit()
	var took := {}
	for m in _way(by, NOBODY, dir):
		if hits and _from(by).distance_to(m["at"]) > far:
			break
		_adds(took, [m] as Array[Dictionary], _from(by))
		if m["who"] or not ((m["body"] as CollisionObject3D).collision_layer == Layers.GOODS or (m["body"] as Node).has_meta(&"glass")):
			hits = false                   # it stopped in that
	var end := _from(by) + dir * far if hits else ends_at(by, dir)
	ImpactFx.shot(room(), prop.mouth().origin, end, dir)
	_lands(by, took, dir, 1)
	if hits:
		var e := _event(by, p, end - dir * 0.15, dir, FOE_PUSH, FOE_NS)
		e.bone = &"UpperChest"
		Events.hit_landed.emit(e)
	fired(prop.mouth().origin)
	Events.heard.emit(gun["sound"], prop.mouth().origin, 0.0, 1.0)
	_throws_out(by)


# --- what it does --------------------------------------------------------------------------------------------------------

func _shoot(by: Actor, to: Dictionary, dir: Vector3) -> void:
	var mouth := prop.mouth().origin
	if (mouth - by.global_position).dot(dir) < OUT_M:      # he is still on his way round
		mouth = _from(by) + dir * OUT_M
	var took := {}
	var n := 0
	for deg: float in gun.get("fan", ONE):
		var way := dir.rotated(Vector3.UP, deg_to_rad(deg))
		if deg != 0.0:
			way = way.rotated(way.cross(Vector3.UP).normalized(), deg_to_rad(UP_DEG * (1.0 if n % 4 < 2 else -1.0)))
		var met := _way(by, to if deg == 0.0 else {"who": null, "bone": &""}, way)
		_adds(took, met, _from(by))
		var stop: Vector3 = met[-1]["at"] if not met.is_empty() else _from(by) + way * RANGE_M
		if n == 0:
			ImpactFx.shot(room(), mouth, stop, dir, gun.get("big", 1.0))
		else:
			ImpactFx.trace(room(), mouth, stop)
		n += 1
	_lands(by, took, dir, n)
	_sweeps(took, dir, n)
	fired(mouth)
	Events.heard.emit(gun["sound"], mouth, 2.0, 1.0)
	if not gun.has("racks") and not gun.has("nails"):
		Events.heard.emit("casing", by.global_position, -8.0, 1.0)
		_throws_out(by)
	if float(gun["back"]) > 0.0:
		by.velocity -= dir.slide(Vector3.UP).normalized() * float(gun["back"])
	if by is Player and room() is TestRoom and (room() as TestRoom).camera:
		(room() as TestRoom).camera.kick(-dir, gun["kick"])


## What one of them meets is put with what the others brought to the same place: a row, a thing, or that part of him.
func _adds(took: Dictionary, met: Array[Dictionary], from: Vector3) -> void:
	var share := 1.0
	for m in met:
		var key: Variant = m["body"]
		if m["who"]:
			var part := Limbs.part_of(m["bone"])
			key = [m["who"], part if part else &"Head" if m["bone"] == &"Head" else Limbs.BODY]
		var near := float(gun.get("near", RANGE_M))
		var left_of_it := share * lerpf(1.0, float(gun.get("least", 1.0)), clampf(inverse_lerp(near, float(gun.get("far", RANGE_M + 1.0)), from.distance_to(m["at"])), 0.0, 1.0))
		if not took.has(key):
			took[key] = m.merged({"share": 0.0, "all": [] as Array[Vector3]})
		took[key]["share"] += left_of_it
		(took[key]["all"] as Array[Vector3]).append(m["at"])
		if m["who"] == null:
			share *= REST


## The worst of it last: that is the blow he goes down from. All of it pushes him, wherever it went in.
func _lands(by: Actor, took: Dictionary, dir: Vector3, many: int) -> void:
	var all := {}
	var those := took.values()
	those.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["share"] < b["share"])
	for m: Dictionary in those:
		if m["who"]:
			all[m["who"]] = float(all.get(m["who"], 0.0)) + float(m["share"])
	for m: Dictionary in those:
		if m["who"]:
			_hits(by, m, dir, float(m["share"]), float(all[m["who"]]), many)
		elif is_instance_valid(m["body"]):
			_strikes(by, m, dir, float(m["share"]))


## Enough of it in one shelf and the board jumps: what the shot itself left there comes down.
func _sweeps(took: Dictionary, dir: Vector3, many: int) -> void:
	if not gun.has("sweeps"):
		return
	var all := 0.0
	var at := Vector3.INF
	var on_shelf := false
	for m: Dictionary in took.values():
		if m["who"] or not is_instance_valid(m["body"]):
			continue
		var row := (m["body"] as CollisionObject3D).collision_layer == Layers.GOODS
		if row or m["body"] is Prop:
			all += float(m["share"])
			at = m["at"] if not at.is_finite() else at
			on_shelf = on_shelf or row or (m["at"] as Vector3).y > ON_FLOOR_M
	if not on_shelf or all < HURLS_FROM * many * REST:
		return
	var half := dir.cross(Vector3.UP).normalized().abs() * float(gun["sweeps"]) + Vector3(0.3, SHELF_M, 0.3)
	var box := AABB(at - half, half * 2.0)
	if Goods.one:
		Goods.one.let_fall(box, -dir)
	for n in prop.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p.state == Defs.PropState.LOOSE and p.mass <= JUMPS_KG and box.has_point(p.global_transform * p.center_of_mass):
			p.launch(-dir.slide(Vector3.UP).normalized() * JUMPS_MS + Vector3.UP * JUMPS_MS * 0.7, prop.holder)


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


## `share`: so many bullets on this part of him, and `all` on the whole of him.
func _hits(by: Actor, m: Dictionary, dir: Vector3, share: float, all: float, many: int) -> void:
	var o := m["who"] as Opponent
	var head: bool = m["bone"] == &"Head"
	var e := _event(by, o, m["at"], dir, float(gun["push"]) * all, float(gun["ns"]) * share * (float(gun["head"]) if head else 1.0))
	e.bone = m["bone"]
	e.aimed_high = head
	e.meant = true
	e.tears = lerpf(1.0, float(gun.get("tears", 1.0)), minf(share / many * 2.0, 1.0))
	e.hurls = float(gun.get("hurls", 0.0)) * all / many if all >= HURLS_FROM * many else 0.0
	e.grinds = gun.has("nails")
	e.met = o.held if o._guards(e) else null
	Events.hit_landed.emit(e)
	if gun.has("nails"):
		if e.met:
			Nails.stick(e.met as Node3D, e.point, dir)
		else:
			Nails.stick_in(o, e.bone, e.point - dir * CLOTHES_M, dir)


func _strikes(by: Actor, m: Dictionary, dir: Vector3, share: float) -> void:
	var body := m["body"] as CollisionObject3D
	var e := _event(by, body, m["at"], dir, float(gun["push"]) * share, float(gun["thing"]) * share)
	e.grinds = gun.has("nails")
	if e.grinds and body.collision_layer != Layers.GOODS and not body.has_meta(&"glass"):
		Nails.stick(body, m["at"], dir)
	if body is Prop:
		Events.hit_landed.emit(e)
		(body as Prop).struck(e)
	elif body.collision_layer == Layers.GOODS:
		# each of them takes its own out of the row
		e.impulse_ns = float(gun["push"]) * share / (m["all"] as Array).size()
		for at: Vector3 in m["all"]:
			Events.goods_struck.emit(e, [at] as Array[Vector3])
	elif body.has_meta(&"stuff"):
		Events.fixed_struck.emit(e)
