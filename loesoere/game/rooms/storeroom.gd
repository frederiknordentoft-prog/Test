class_name Storeroom
extends TestRoom
## Legerummet: everything there is, sorted by where it comes from, with room to fight among it in the middle. StockPlan says where
## each thing is; here it is set down so it stays.

const IN := Vector3(3.3, 0.0, StockPlan.BACK + 0.6)   ## the door
const BACK_S := 240.0                ## as long as it takes to try out some others
const SKIRT := Vector2(0.02, 0.14)     ## how thick and how high
const SKIRTING := Color(0.2, 0.23, 0.27)
const RIGHT := Color(0.42, 0.47, 0.53) ## in the light it was as bright as the floor, and nobody saw where the one ended and the other began
const BREATHER_S := 3.0             ## from the last of a wave is out to the next one
const AWAY_M := 2.0                ## a beaten man this far off is not the next one he gets to
const SLOW := 0.25
const TICKS := 60
const WAVES: Array[Array] = [[&"vagt"], [&"kontormand", &"lagermand"], [&"vagt", &"bange", &"kontormand"], [&"kontormand", &"vagt", &"lagermand", &"bange"]]
const SWEEP_NS := 90.0
const SWEEP_M := 0.75
const SLAM_MS := 1.8              ## a body stopped this short of a rack shakes it
const MAN_NS := 55.0             ## and it is struck by him for so much, for each m/s that took off him
const STOPS := 14                 ## ticks that takes him at most, one limb after the other
const ROCK_DEG := 5.0             ## a rack struck by something heavy
const ROCK_SPEED := 0.36          ## radians a tick
const ROCK_DIES := 0.09
const ROCK_TICKS := 45
const NEAR_M := 0.6
const UPSETS_MS := 1.5            ## whoever comes down this fast sends off what stands in his way
const UPSETS_MOST := 6.0
const LIMB_KG := 20.0             ## what is behind the part of him that does it
const TIPS := 0.9                 ## radians a second it goes over with, for each m/s
const OFF_MS := 0.6                ## what stands on it comes off this fast, and faster the higher up it stands
const OFF_MOST := 2.2
const CARTONS_MS := 4.0            ## struck this hard the cartons come too
const CARTON_KG := 4.0
## What stands there: what it is called when it is taken off the debt, kr., and what it takes in all, see Harm.done.
const CARTON := ["Papkasse", 25, 90.0]
const TABLE := ["Bord", 600, 700.0]
const CUPBOARD := ["Skab", 900, 700.0]
const WALL := ["Skillevæg", 400, 600.0]
const RACK := ["Reol", 1200, 1500.0]
const PLINTH := ["Podie", 700, 600.0]
const STEPS := ["Flaskereol", 1100, 600.0]
const TILL := ["Kassebånd", 1800, 700.0]
const CASE_OF_GLASS := ["Glasmontre", 2500, 4.5]        ## a bare fist goes through these
const PANE := ["Rude", 1200, 4.5]
const NEON := ["Lysskilt", 900, 20.0]
const LEANS_M := 0.25              ## and what lies so near it can lean on it
const ON_TOP_M := 1.6              ## what stands so high on something comes down with it
const THROUGH := 0.55              ## what is thrown through a pane goes on with so much of its speed
const SWUNG_NS := 30.0             ## a rack that stops what is swung at it has this much of it for each m/s, times how hard that is, see Player
const KNOCKS_NS := 20.0            ## a blow no harder than this leaves a carton on its shelf
const SWEEPS_M := 0.13             ## what a swing meets goes the way of it, so far from where it struck, for each m/s it came with
const SHAKES_M := 0.21             ## and out to here it is shaken down in front; further off it stays
const PASSES := 30.0               ## ticks the blow takes to get a metre along the shelves
const FALLS_M := 0.4               ## off a shelf and this far down: what bears one blow has had it
const LIST := "res://data/objects.csv"
const RACK_D := 0.5
const SHAKES_NS := 40.0            ## a blow this hard on the wood of a rack shakes goods off it,
const SHAKES_OUT := 0.0035          ## so far to each side of it per Ns,
const SHAKEN := 8                  ## and no more than these
const HEAP_M := 0.36              ## goods on the top shelf are no higher than this,
const HEAP := 2                   ## and never more than so many on top of each other, or three times that of what is flat
const BOARD_M := 0.04
const GUARD_M := 0.2              ## a body that is thrown in gets no further than this under the shelves
const EDGE_M := 0.03              ## what is on a shelf stands so near the edge
const ASKEW_DEG := 14.0
const YELLOW := Color(0.68, 0.56, 0.24)
const CHALK := Color(0.97, 0.96, 0.92)
const INK := Color(0.3, 0.27, 0.22)
const CELL := 0.25                ## of the map the opponents find their way by, m
const MAN_M := 0.3
const KNEE_M := 0.4
const AHEAD := 6                  ## cells
const REACH_M := 1.05             ## in over a shelf or a table
const HIGH_M := 2.0
const BIG_KG := 3.0               ## what is this heavy and stands on the floor they go round, when there is a way
const ROUND := Vector2(3.0, 12.0) ## so many cells is that worth, for each cell under it: at least, and for what weighs HUGE_KG
const HUGE_KG := 15.0
const ROUND_M := 1.5
const OVER_M := 0.12              ## anything lower they step over
const LOOKS := 30                 ## ticks from one time it is seen where that stands to the next
const CARD: Array[Color] = [Color(0.63, 0.47, 0.31), Color(0.57, 0.42, 0.27), Color(0.68, 0.53, 0.37)]

var ledger := Ledger.new()
var hud: RoomHud
var goods := Goods.new()
var tests := TestLayer.new()       ## what a blow did, in words and numbers; only when it is asked for
var waves := 0                    ## he has asked for so many
var homes: Array[Array] = []
var racks: Array[Rect2] = []
var _frames: Array[Node3D] = []   ## what is seen of each rack
var _cartons: Array[Array] = []   ## the ones on each rack
var _loads: Array[Node3D] = []    ## and the ones on the pallets
var _parts: Array[Node3D] = []    ## all of the shop itself that can go to pieces
var _harm := {}                   ## carton or table -> how much of it is used up, 0..1
var _fallen := {}                 ## carton that came down, or a table in pieces -> how long until there is a new one, s
var _falling := {}                ## instance id of what was shaken off a shelf -> how high it stood
var _due := {}                    ## what stands on a rack that was swung at -> [ticks until the blow gets there, how fast it comes off]
var _rocks := {}                  ## rack -> [ticks since it was struck, how]
var _over := {}                   ## who fell over a thing: that one stays under him
var _was := {}                    ## who is flying or falling, and how fast he was lately
var blocks: Array[Rect2] = []     ## what stands there for good, on the floor plan
var _came := {}                   ## kind -> how many of them he has had
var _owes := false                ## he was knocked out: what he has paid stays paid
var _boxes := {}                  ## id -> how much room it takes
var _map := AStarGrid2D.new()
var _big := {}                    ## cell -> the middle of what stands in it just now, when that is in the way
var _looked := -1000
var _knee := PhysicsShapeQueryParameters3D.new()
var _things := {}                 ## id -> the thing itself, until it is known where it goes
var _by := RandomNumberGenerator.new()          ## whoever put it all there; always the same one
var _wood := _mat(Color(0.68, 0.55, 0.38), 0.8)
var _steel := _mat(Color(0.3, 0.33, 0.37), 0.5)
var _beam := _mat(Color(0.8, 0.4, 0.13), 0.6)
var _board := _mat(Color(0.58, 0.58, 0.56), 0.9)
var _tape := _mat(Color(0.8, 0.7, 0.5), 0.5)
var _cards: Array = CARD.map(func(c: Color) -> StandardMaterial3D: return _mat(c, 0.95))


func extent() -> Vector2: return StockPlan.ROOM
func door() -> Vector3: return IN
func kerb() -> float: return 0.3
func refill_s() -> float: return BACK_S
func joints() -> int: return 4
func things() -> Array: return homes


func _ready() -> void:
	add_child(ledger)
	goods.ledger = ledger
	add_child(goods)
	var ball := SphereShape3D.new()
	ball.radius = MAN_M * 0.8
	_knee.shape = ball
	_knee.collision_mask = Layers.WORLD | Layers.RACK
	super()
	Events.hit_landed.connect(_swept)
	Events.rack_struck.connect(_rock)
	Events.fixed_struck.connect(_on_fixed)
	Events.prop_state_changed.connect(_lets_down)
	Events.actor_tripped.connect(func(a: Node3D) -> void: _over[a] = true)
	hud = RoomHud.new(self)
	add_child(hud)
	add_child(tests)


func _exit_tree() -> void:
	_run_at(1.0)


## Everything is counted in ticks, each of them a sixtieth of a second to whoever is in the room. Slower, there are fewer of
## them on the clock, and they are drawn as many times as ever: a blow is as slow as what it sends flying.
func _run_at(speed: float) -> void:
	Engine.time_scale = speed
	Engine.physics_ticks_per_second = roundi(TICKS * speed)


func _fill() -> void:
	waves = 0
	_came.clear()
	_due.clear()
	for c: Node3D in _fallen.keys() + _harm.keys():
		_stand(c, true)
	goods.stand_again()
	super()
	if _owes:
		ledger.again()
	else:
		ledger.open(homes.map(func(h: Array) -> StringName: return h[0]), goods.worth + _parts.reduce(func(sum: int, c: Node3D) -> int: return sum + (c.get_meta(&"kr") as PropDef).price_kr, 0))
	_owes = false


func again() -> void:
	_owes = ledger.left > 0
	restart()


func put(id: StringName, at: Vector3, rot := Vector3.ZERO) -> Prop:
	var p := super(id, at, rot)
	p.set_deferred("sleeping", true)
	return p


## Who comes flying into a shelf, or swings something heavy through it, takes the neighbours along.
func _swept(e: HitEvent) -> void:
	if not e.victim is Prop or e.impulse_ns < SWEEP_NS:
		return
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p != e.victim and not _due.has(p) and p.sleeping and p.state == Defs.PropState.LOOSE and p.global_position.distance_to(e.point) < SWEEP_M:
			p.sleeping = false
			p.apply_central_impulse((e.direction * 2.2 + Vector3.UP * 0.8) * minf(p.mass, 8.0))


func _physics_process(delta: float) -> void:
	super(delta)
	_relieve()
	_step_rocks()
	_step_due()
	_step_falling()
	for c: Node3D in _fallen.keys():
		_fallen[c] -= delta
		if _fallen[c] <= 0.0 and not _in_the_picture(c.global_position, 0.8) and _room_for(c) and not _gone_at(c.global_position, c):
			_stand(c, true)
	for n in get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		if o.is_down() and o.ragdoll and not o.carrier:
			if not _over.has(o) and o._flung == null:
				_upset(o)
			var v := o.ragdoll.root_velocity()
			goods.fell_in(o, o.hips(), v)
			if v.length() > Goods.MAN_MS:
				_through_glass(o.hips(), v)
			var had: Array = _was.get_or_add(o, [])
			had.append(v.slide(Vector3.UP))
			if had.size() > STOPS:
				had.pop_front()
			var push := _into_a_rack(o.hips(), had)
			if push != Vector3.ZERO or _into_a_piece(o, had):
				had.clear()
			if push != Vector3.ZERO:
				Events.rack_struck.emit(o, o.hips(), push)
		else:
			_was.erase(o)
			_over.erase(o)
			goods.up_again(o)


## Knocked down among the furniture he takes it with him: the bin goes over and empties, the chair rolls off, and whoever they
## hit has had it from the player.
func _upset(o: Opponent) -> void:
	if not o.ragdoll.bones.values().any(func(pb: PhysicalBone3D) -> bool: return pb.linear_velocity.slide(Vector3.UP).length() >= UPSETS_MS):
		return                      # he lies still, and there are 125 things to ask
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p.state != Defs.PropState.LOOSE or p.freeze or p.linear_velocity.length() > UPSETS_MS or p.global_position.distance_squared_to(o.hips()) > 2.5:
			continue
		var box := p.bounds().grow(0.09)
		var inv := p.global_transform.affine_inverse()
		for pb: PhysicalBone3D in o.ragdoll.bones.values():
			var v := pb.linear_velocity.slide(Vector3.UP)
			if v.length() < UPSETS_MS or v.dot(p.global_position - pb.global_position) < 0.0 or not box.has_point(inv * pb.global_position):
				continue
			v = v.limit_length(UPSETS_MOST) * LIMB_KG / (LIMB_KG + p.mass)
			p.launch(v + Vector3.UP * v.length() * 0.3, player)
			p.angular_velocity = Vector3.UP.cross(v) * TIPS
			p._hits[o] = p._tick
			if p.has_trait(&"SPILL"):
				p.get_trait(&"SPILL").on_ground_hit(p.global_position, p.mass * v.length())
			break


## How fast he came into a rack that has just taken most of it from him, there at `at`; zero when none has. `had`: his speed until now.
func _into_a_rack(at: Vector3, had: Array) -> Vector3:
	for i in racks.size():
		var r := racks[i]
		if not _fallen.has(_frames[i]) and r.grow(NEAR_M).has_point(Vector2(at.x, at.z)):
			var side := signf(r.get_center().y - at.z)
			var most: Vector3 = had.reduce(func(a: Vector3, b: Vector3) -> Vector3: return a if a.z * side > b.z * side else b)
			var now: float = had[-1].z * side
			if most.z * side - now > SLAM_MS and now < most.z * side * 0.5:
				return most
	return Vector3.ZERO


## The same for a table, a cupboard, a plinth: that has the blow of him, as of anything else.
func _into_a_piece(o: Opponent, had: Array) -> bool:
	var most: Vector3 = had.reduce(func(a: Vector3, b: Vector3) -> Vector3: return a if a.length() > b.length() else b)
	var lost := most.length() - (had[-1] as Vector3).length()
	if lost < SLAM_MS or lost < most.length() * 0.5:
		return false
	var mid := o.hips()
	for c in _parts:
		var size: Vector3 = c.get_meta(&"size")
		if _fallen.has(c) or c.has_meta(&"glass") or c in _frames or c in _loads:
			continue
		var at := c.global_transform * (c.global_transform.affine_inverse() * mid).clamp(size * -0.5, size * 0.5)
		if at.distance_to(mid) > NEAR_M or (at - mid).slide(Vector3.UP).dot(most) < 0.0:
			continue
		var bodies: Array = c.find_children("*", "StaticBody3D", true, false).filter(func(n: Node) -> bool: return n.has_meta(&"whole"))
		if bodies.is_empty():
			continue
		var e := HitEvent.new()
		e.attacker = player
		e.victim = bodies[0]
		e.kg = HeldBody.KG
		e.point = at
		e.direction = most.normalized()
		e.impulse_ns = lost * MAN_NS
		Events.fixed_struck.emit(e)
		return true
	return false


## Something heavy came against a rack: it goes over backwards, falls to and shivers. A man who goes in empties it, over him or out
## on the far side when there is no wall, the cartons too when it was hard. What is swung at it takes what it meets along.
func _rock(who: Node3D, at: Vector3, push: Vector3) -> void:
	for i in racks.size():
		if _fallen.has(_frames[i]) or not racks[i].grow(NEAR_M).has_point(Vector2(at.x, at.z)):
			continue
		var out := push if racks[i].position.y > StockPlan.BACK else -push
		if racks[i].grow(0.1).has_point(Vector2(at.x, at.z)):
			if not _rocks.has(i) or push.length() > (_rocks[i][1] as Vector3).length():
				_rocks[i] = [0, push]
			ImpactFx.chips(self, at, -push.normalized(), Defs.Mat.WOOD, 14, 3.0)
		if who is Prop:
			_swing_at(i, at, push)
			goods.strike(at, push.normalized(), push.length() * SWUNG_NS)
			_hurt(_frames[i], push.length() * SWUNG_NS * (who as Prop).def.bite, Defs.Mat.WOOD, _wood.albedo_color, at, push.normalized())
			continue
		for n in get_tree().get_nodes_in_group("props"):
			var p := n as Prop
			var q := p.global_position
			var v := _off(q, at, out)
			if not p.freeze and p.state in [Defs.PropState.LOOSE, Defs.PropState.THROWN] and racks[i].has_point(Vector2(q.x, q.z)) and p.linear_velocity.length() < v.length():
				p.launch(v, player)
				_falling[p.get_instance_id()] = q.y
		_hurt(_frames[i], push.length() * MAN_NS * Harm.FIST, Defs.Mat.WOOD, _wood.albedo_color, at, push.normalized())
		if _fallen.has(_frames[i]):
			continue
		for c: Node3D in _cartons[i] if push.length() > CARTONS_MS else []:
			if not _fallen.has(c):
				_drop(c, _off(c.global_position, at, out))
		goods.strike(at, out.normalized(), push.length() * SWUNG_NS)
		if push.length() > CARTONS_MS:
			var r := racks[i]
			goods.let_fall(AABB(Vector3(r.position.x, 0.0, r.position.y), Vector3(r.size.x, (_frames[i].get_meta(&"size") as Vector3).y + ON_TOP_M, r.size.y)), out.normalized() * 2.2)
			_goes_out(_frames[i].get_meta(&"sign"), out.normalized())


## How fast what stands at `from` comes off a rack that is struck at `at`, out the way `out` says.
func _off(from: Vector3, at: Vector3, out: Vector3) -> Vector3:
	return (out.normalized() * minf(OFF_MS + from.y * 1.6, OFF_MOST) + Vector3.UP * 0.8) * minf(out.length() / 4.0, 1.4) * (1.0 - 0.15 * absf(from.x - at.x))


## The blow is where it struck, and goes on along the shelves from there.
func _swing_at(i: int, at: Vector3, push: Vector3) -> void:
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if _stands_on(p, i):
			_due[p] = _knocked(p.global_position, at, push, racks[i].position.y <= StockPlan.BACK)
	for c: Node3D in _cartons[i]:
		if not _fallen.has(c) and _reach(c.global_position, at) < SWEEPS_M * push.length():
			_due[c] = _knocked(c.global_position, at, push, racks[i].position.y <= StockPlan.BACK)


func _stands_on(p: Prop, i: int) -> bool:
	return not p.freeze and p.state in [Defs.PropState.LOOSE, Defs.PropState.THROWN] and racks[i].has_point(Vector2(p.global_position.x, p.global_position.z))


## How far from the blow that is: another shelf counts double.
func _reach(from: Vector3, at: Vector3) -> float:
	return Vector2(from.x - at.x, (from.y - at.y) * 2.0).length()


## When what stands at `from` feels a blow at `at`, and how fast it comes off then: along with it, down in front, or not at all.
func _knocked(from: Vector3, at: Vector3, push: Vector3, wall: bool) -> Array:
	var far := _reach(from, at) / push.length()
	var k := minf(push.length() / 4.0, 1.4)
	if far < SWEEPS_M:
		return [0, push * Vector3(1.0, 0.0, -0.4 if wall else 1.0) * (1.0 - 0.4 * far / SWEEPS_M) + Vector3.UP * k]
	var way := push.normalized()
	return [roundi(absf(from.x - at.x) * PASSES), Vector3(way.x * 0.6, 0.6, -way.z) * k if far < SHAKES_M else Vector3.ZERO]


func _step_due() -> void:
	for n: Variant in _due.keys():
		_due[n][0] -= 1
		if _due[n][0] >= 0:
			continue
		var v: Vector3 = _due[n][1]
		_due.erase(n)
		if not is_instance_valid(n):
			continue
		if not n is Prop:
			_drop(n, v)
		elif range(racks.size()).any(func(i: int) -> bool: return _stands_on(n, i)) and (n as Prop).linear_velocity.length() < v.length():
			_falling[(n as Prop).get_instance_id()] = (n as Prop).global_position.y
			(n as Prop).launch(v, player)
			(n as Prop).angular_velocity = Vector3.UP.cross(v) * TIPS


## It is nobody's: it hurts no one, he walks it aside, and it is cleared away with the other bits.
func _drop(c: Node3D, v: Vector3) -> void:
	var b := RigidBody3D.new()
	b.mass = CARTON_KG
	b.collision_layer = Layers.DEBRIS
	b.collision_mask = Layers.WORLD | Layers.PROPS | Layers.DEBRIS | Layers.RAGDOLL | Layers.ACTOR
	for n in c.find_children("*", "MeshInstance3D", true, false) + c.find_children("*", "CollisionShape3D", true, false):
		b.add_child(n.duplicate())
	_stand(c, false)
	add_child(b)
	b.global_transform = c.global_transform
	b.reset_physics_interpolation()
	b.linear_velocity = v
	b.angular_velocity = Vector3.UP.cross(v) * 1.5
	DebrisBudget.add(b)


func _stand(c: Node3D, on: bool) -> void:
	c.visible = on
	if c.has_meta(&"left"):
		(c.get_meta(&"left") as Node3D).visible = not on
	for b: Node in c.get_meta(&"bodies") if c.has_meta(&"bodies") else [c]:
		(b.find_children("*", "CollisionShape3D", true, false)[0] as CollisionShape3D).set_deferred("disabled", not on)
	for n in c.find_children("Scar*", "MeshInstance3D", false, false):
		n.queue_free()
	_harm.erase(c)
	if on:
		_fallen.erase(c)
	else:
		_fallen[c] = BACK_S
		var size: Vector3 = c.get_meta(&"size")
		DebrisBudget.wake((c.global_transform * AABB(size * Vector3(-0.5, 0.0 if c in _frames else -0.5, -0.5), size + Vector3.UP * ON_TOP_M)).grow(LEANS_M))
		ledger.fell(c.get_meta(&"kr"))


## A carton or a table, struck again and again, goes to pieces, and what stood on it comes down. A carton on a shelf is knocked off
## it before that.
func _on_fixed(e: HitEvent) -> void:
	var c := e.victim.get_meta(&"whole") as Node3D if e.victim.has_meta(&"whole") else null
	if c == null or _fallen.has(c):
		return
	var stuff: Array = e.victim.get_meta(&"stuff")
	_hurt(c, e.impulse_ns * Harm.hardness(e), stuff[0], stuff[1], e.point, e.direction)
	var i := _frames.find(c)
	if i >= 0 and e.impulse_ns > SHAKES_NS and not _fallen.has(c):       # what stands on the shelves near by jumps off, out towards him
		var wide := e.impulse_ns * SHAKES_OUT
		goods.let_fall(AABB(Vector3(e.point.x - wide, 0.0, racks[i].position.y), Vector3(wide * 2.0, (c.get_meta(&"size") as Vector3).y + ON_TOP_M, RACK_D)), -e.direction * 1.8, SHAKEN)
	if c.has_meta(&"holds") and c.has_meta(&"glass") and _fallen.has(c):       # and on into what was behind the glass
		goods.strike(e.point, e.direction, e.impulse_ns)
	var p := e.prop as Prop
	if p and p.state == Defs.PropState.THROWN and c.has_meta(&"glass") and _fallen.has(c):
		p._sent_off.call_deferred(e.direction * e.impulse_ns / p.mass * THROUGH if e.impulse_ns / p.mass < 12.0 else e.direction * 12.0 * THROUGH)


func _hurt(c: Node3D, hard: float, mat: Defs.Mat, color: Color, at: Vector3, way: Vector3) -> void:
	var paper := mat == Defs.Mat.PAPER
	var much := Harm.done(hard, mat, c.get_meta(&"takes"))
	var had: float = _harm.get(c, 0.0) + much
	var size: Vector3 = c.get_meta(&"size")
	var rack := _frames.find(c)
	var box := AABB(size * Vector3(-0.5, 0.0 if rack >= 0 else -0.5, -0.5), size)
	if had >= 1.0:
		if mat == Defs.Mat.GLASS:
			_shatters(c, size, color, at, way)
		else:
			Harm.to_bits(self, c.global_transform.translated(Vector3.UP * box.get_center().y), size, color, 6 if paper else 12, way * 2.5)
			ImpactFx.chips(self, c.global_transform * box.get_center(), Vector3.UP, mat, 18, 4.5, color, 1.6)
		Events.fixed_broken.emit(mat, c.global_transform * box.get_center(), size.length())
		if c.has_meta(&"left"):
			Events.sign_out.emit(c.global_position)
		_stand(c, false)
	elif paper and hard > KNOCKS_NS and not c in _loads:
		_drop(c, -way * 1.3 + Vector3.UP * 0.8)
	else:
		_harm[c] = had
		if much > 0.0:
			Harm.scar(c, at, -way, color, minf(much * 2.0, 1.0))
		return
	if rack >= 0:
		_empties(rack, way)
	if c.has_meta(&"holds"):
		goods.let_fall(c.get_meta(&"holds"), way)
	_come_down(c.global_transform * box)


## A thing that is taken, sent off or in pieces does not hold up what lies on it any more.
func _lets_down(p: Prop, _from: Defs.PropState, to: Defs.PropState) -> void:
	if to != Defs.PropState.LOOSE:
		DebrisBudget.wake((p.global_transform * p.bounds()).grow(LEANS_M))


## A rack in pieces has nothing left to hold what was on it, or what hung behind it.
func _empties(i: int, way: Vector3) -> void:
	_rocks.erase(i)
	_frames[i].basis = Basis.IDENTITY
	var over := _frames[i].get_meta(&"sign") as Node3D
	_goes_out(over, way)
	(over.get_meta(&"left") as Node3D).visible = false      # nothing left for it to hang on
	for c: Node3D in _cartons[i]:
		if not _fallen.has(c):
			_drop(c, way * 0.8 + Vector3.UP * 0.5)
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if racks[i].grow(0.05).has_point(Vector2(p.global_position.x, p.global_position.z)) and p.can_grab():
			p.come_loose()
			_falling[p.get_instance_id()] = p.global_position.y
			p.launch(way * 0.8, player)


## A sheet of glass, or a sign with a tube in it: in small pieces all over, most of them from where it was struck.
func _shatters(c: Node3D, size: Vector3, color: Color, at: Vector3, way: Vector3) -> void:
	for i in Goods.SHARDS:
		var on := c.global_transform * (size * Vector3(_by.randf_range(-0.45, 0.45), _by.randf_range(-0.45, 0.45), _by.randf_range(-0.45, 0.45)))
		goods.shard(on.lerp(at, 0.3), way * 2.2, color, 1.6)
	ImpactFx.chips(self, at, way, Defs.Mat.GLASS, 26, 5.0, color.lightened(0.2), 1.5)
	if c.has_meta(&"left"):
		ImpactFx.sparks(self, c.global_position + Vector3.BACK * 0.1, 0.22)


func _goes_out(sign: Node3D, way: Vector3) -> void:
	if not _fallen.has(sign):
		_hurt(sign, 1000.0, Defs.Mat.GLASS, sign.get_meta(&"color"), sign.global_position, way)


## A man thrown at a pane goes through it.
func _through_glass(at: Vector3, v: Vector3) -> void:
	for c in _parts:
		if c.has_meta(&"glass") and not _fallen.has(c) and AABB((c.get_meta(&"size") as Vector3) * -0.5, c.get_meta(&"size")).grow(Goods.MAN_M).has_point(c.global_transform.affine_inverse() * at):
			_hurt(c, Goods.MAN_NS, Defs.Mat.GLASS, c.get_meta(&"color"), at, v.normalized())


## What stood on something that is gone.
func _come_down(box: AABB) -> void:
	goods.let_fall(AABB(Vector3(box.position.x, box.end.y - 0.03, box.position.z), Vector3(box.size.x, ON_TOP_M, box.size.z)))
	var over := AABB(Vector3(box.position.x, box.end.y - 0.05, box.position.z), Vector3(box.size.x, 0.12, box.size.z)).grow(-0.01)
	for c in _loads:
		var its := c.global_transform * AABB((c.get_meta(&"size") as Vector3) * -0.5, c.get_meta(&"size"))
		if not _fallen.has(c) and its.position.y > box.end.y - 0.05 and over.intersects(its):
			_drop(c, Vector3.UP * 0.2)
			_come_down(its)
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		var its := p.global_transform * p.bounds()
		if p.can_grab() and (over.intersects(its) or p.is_anchored() and box.grow(0.06).intersects(its)):
			p.come_loose()
			p.sleeping = false


## What held it up is not there itself.
func _gone_at(at: Vector3, but: Node3D = null) -> bool:
	for c: Node3D in _fallen:
		var size: Vector3 = c.get_meta(&"size")
		if c != but and c.get_meta(&"bears") and absf(at.x - c.global_position.x) < size.x * 0.5 + 0.15 and absf(at.z - c.global_position.z) < size.z * 0.5 + 0.15:
			return true
	return false


## Nothing has come to lie where it stood.
func _room_for(c: Node3D) -> bool:
	var q := PhysicsShapeQueryParameters3D.new()
	var s := BoxShape3D.new()
	s.size = (c.get_meta(&"size") as Vector3) * 0.9
	q.shape = s
	q.transform = c.global_transform.translated(Vector3.UP * s.size.y * 0.55 if c in _frames else Vector3.ZERO)
	q.collision_mask = Layers.PROPS | Layers.ACTOR | Layers.RAGDOLL
	return get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()


## However softly it is caught by what lies there already: glass that comes down from a shelf is broken.
func _step_falling() -> void:
	for id: int in _falling.keys():
		var p := instance_from_id(id) as Prop
		if p == null or p.state != Defs.PropState.THROWN:
			_falling.erase(id)
		elif not p.freeze and _falling[id] - p.global_position.y > FALLS_M and p.linear_velocity.y > -0.5:
			_falling.erase(id)
			if p.def.durability_hits == 1:
				p.break_after(1)


func _step_rocks() -> void:
	for i: int in _rocks.keys():
		_rocks[i][0] += 1
		var t: int = _rocks[i][0]
		var push: Vector3 = _rocks[i][1]
		var a := deg_to_rad(ROCK_DEG) * push.length() / 5.0 * sin(t * ROCK_SPEED) * exp(-t * ROCK_DIES)
		var on := push.normalized()
		if racks[i].position.y <= StockPlan.BACK and on.z * a < 0.0:
			on.z = -on.z       # against the wall it can only come out from it
		_frames[i].basis = Basis(Vector3(on.z, 0.0, -on.x * 0.4).normalized(), a) if t < ROCK_TICKS else Basis.IDENTITY
		if t >= ROCK_TICKS:
			_rocks.erase(i)


## `at`, or something within `r` of it.
func _in_the_picture(at: Vector3, r: float) -> bool:
	return camera.get_frustum().all(func(side: Plane) -> bool: return side.distance_to(at) < r)


## Nothing and nobody where it stood, and nobody looking: it does not pop up out of nowhere. Bits of something that lie there are swept away.
func _free_for(home: Array) -> bool:
	var box: AABB = _boxes[home[0]]
	if _gone_at(home[1]):
		return false
	if _in_the_picture((home[1] as Vector3) + Vector3.UP * box.size.y * 0.5, box.size.length() * 0.5 + 0.3):
		return false
	var q := PhysicsShapeQueryParameters3D.new()
	var s := BoxShape3D.new()
	s.size = box.size * 0.95
	q.shape = s
	q.transform = Transform3D(Basis.from_euler((home[2] as Vector3) * PI / 180.0), home[1]) * Transform3D(Basis.IDENTITY, box.get_center())
	q.collision_mask = Layers.PROPS | Layers.ACTOR | Layers.RAGDOLL
	var there := get_world_3d().direct_space_state.intersect_shape(q, 8).map(func(hit: Dictionary) -> Prop: return hit["collider"] as Prop)
	if there.any(func(p: Prop) -> bool: return p == null or _boxes.has(p.def.id) or p.linear_velocity.length() > 0.3):
		return false
	for p: Prop in there:
		p.queue_free()
	return true


# --- the keys of the room --------------------------------------------------------------------------------------------

func _input(event: InputEvent) -> void:
	if player and player.source is HumanInput:
		(player.source as HumanInput).note(event)
	if not event.is_pressed() or event.is_echo():
		return
	var key := event as InputEventKey
	var pad := event as InputEventJoypadButton
	if key and key.physical_keycode == KEY_N or pad and pad.button_index == JOY_BUTTON_DPAD_UP:
		next_wave()
	elif key and key.physical_keycode == KEY_T or pad and pad.button_index == JOY_BUTTON_DPAD_DOWN:
		_run_at(SLOW if Engine.time_scale == 1.0 else 1.0)
	elif key and key.physical_keycode == KEY_P or pad and pad.button_index == JOY_BUTTON_DPAD_LEFT:
		foes_paused = not foes_paused
	elif key and key.physical_keycode == KEY_M or pad and pad.button_index == JOY_BUTTON_DPAD_RIGHT:
		toggle_dummy()
	elif key and key.physical_keycode == KEY_F1 or pad and pad.button_index == JOY_BUTTON_BACK:
		tests.visible = not tests.visible


## All of them out: he gets his breath back, and as many as last time are at the door.
func _on_out(o: Opponent) -> void:
	super(o)
	if with_opponent and _in_waves and standing() == 0 and _coming.is_empty():
		_next = BREATHER_S


## Also when they come one at a time: hardly able to stand, and sent flying by something or up in his arms, the last one is out
## of it for a while, and the next one comes in meanwhile. There is somebody to go on with, and somebody to throw him at.
func _relieve() -> void:
	if with_opponent and not foes_paused and not _in_waves and _next <= 0.0 and standing() == 1 \
			and get_tree().get_nodes_in_group("opponents").any(func(o: Opponent) -> bool: return o.weak() and not o.kind.dummy and (o.carrier != null or o.body_at().distance_to(player.global_position) > AWAY_M)):
		_next = NEXT_S


func _send_next() -> void:
	if _in_waves:
		waves -= 1
		next_wave()
	else:
		super()


## One more than last time, up to all four; the kinds there are fewest of first.
func next_wave() -> void:
	if standing() + _coming.size() < WAVE:
		var kinds: Array[StringName] = []
		kinds.assign(WAVES[mini(waves, WAVES.size() - 1)])
		var here := {}
		for k: StringName in _coming + get_tree().get_nodes_in_group("opponents").filter(func(o: Opponent) -> bool: return not o.dead).map(func(o: Opponent) -> StringName: return o.kind.id):
			here[k] = int(here.get(k, 0)) + 1
		var many := func(k: StringName) -> int: return int(here.get(k, 0)) * 1000 + int(_came.get(k, 0))
		kinds.sort_custom(func(a: StringName, b: StringName) -> bool: return many.call(a) < many.call(b))
		for k: StringName in kinds.slice(0, WAVE - standing() - _coming.size()):
			_came[k] = int(_came.get(k, 0)) + 1
		wave(kinds)
		waves += 1


# --- laying it out ---------------------------------------------------------------------------------------------------

func _build_shell() -> void:
	super()
	for n in get_children():
		if n is MeshInstance3D and (n as Node3D).position.x < -extent().x * 0.5:
			# turned away from the light, and its shadow over the whole left side: the blue one can hardly be seen there
			var m := _mat(Color(0.66, 0.66, 0.65), 0.95)
			m.emission_enabled = true
			m.emission = Color(0.34, 0.31, 0.25)
			(n as MeshInstance3D).material_override = m
		elif n is MeshInstance3D and (n as Node3D).position.x > extent().x * 0.5:
			(n as MeshInstance3D).material_override = _mat(RIGHT, 0.95)
	for s: float in [-1.0, 1.0]:
		_mesh(Vector3(SKIRT.x, SKIRT.y, extent().y), Vector3(s * (extent().x - SKIRT.x) * 0.5, SKIRT.y * 0.5, 0.0), _mat(SKIRTING, 0.8))
	for run: Vector2 in [Vector2(-extent().x * 0.5, IN.x - 0.63), Vector2(IN.x + 0.63, extent().x * 0.5)]:
		_mesh(Vector3(run.y - run.x, SKIRT.y, SKIRT.x), Vector3((run.x + run.y) * 0.5, SKIRT.y * 0.5, (SKIRT.x - extent().y) * 0.5), _mat(SKIRTING, 0.8))
	_by.seed = 7
	for z: Array in StockPlan.ZONES.values():
		var r: Rect2 = z[2]
		_flat(r, z[1] * 0.85)
		_sign(z[0], z[3], INK if z[1].get_luminance() > 0.6 else CHALK, z[4] if z.size() > 4 else 1.0)
	for l: Rect2 in StockPlan.LINES:
		_flat(l, YELLOW, 0.005)
	for l in FileAccess.get_file_as_string(LIST).strip_edges().split("\n").slice(1):
		_bring(StringName(l.get_slice(";", 0)))
	for w: Array in StockPlan.WALLS:
		var before := get_child_count()
		_solid_box(w[0], w[1], _board)
		_one_piece(before, w[0], w[1], WALL, _board.albedo_color)
	for t: Array in StockPlan.TABLES:
		_table(t[0], t[1])
	for c: Array in StockPlan.CUPBOARDS:
		_cupboard(c[0], c[1], _mat(c[2], 0.6))
	for l: Array in StockPlan.LOADS:
		_load(l[0], l[1])
	ShopFit.build(self)
	for r: Array in StockPlan.RACKS:
		_rack(r[0], r[1], r[2])
	ShopFit.signs(self)
	goods.show_all()
	for t: Array in StockPlan.STANDS:
		_set_down(t[0], t[1], t[2])
	for t: Array in StockPlan.MORE:
		_bring(t[0])
		_set_down(t[0], t[1], t[2])
	for t: Array in StockPlan.LEANS:
		_home(_things[t[0]], t[1], Basis.from_euler((t[2] as Vector3) * PI / 180.0))
	for t: Array in StockPlan.HANGS:
		_hang(t[0], t[1], t[2], t[3])
	_map.region = Rect2i(Vector2i.ZERO, Vector2i(StockPlan.ROOM / CELL))
	_map.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	_map.update()
	for b in blocks:
		var r := b.grow(MAN_M)
		var from := _cell(r.position)
		_map.fill_solid_region(Rect2i(from, _cell(r.end) - from + Vector2i.ONE))


func _bring(id: StringName) -> void:
	var p := PropRegistry.spawn(id)
	add_child(p)                           # it knows its size when it is in the room
	remove_child(p)
	_things[id] = p


## With its middle over `at`, standing as it comes to rest there.
func _set_down(id: StringName, at: Vector3, round: float) -> void:
	if not is_instance_valid(_things[id]):
		_fetch(id)
	var p: Prop = _things[id]
	var turn := _settled(p, Basis(Vector3.UP, deg_to_rad(round)) * _turned(id))
	var b := _box(p, turn)
	_home(p, at - Vector3(b.get_center().x, b.position.y, b.get_center().z), turn)


func _turned(id: StringName) -> Basis:
	return Basis.from_euler((StockPlan.TURNED.get(id, Vector3.ZERO) as Vector3) * PI / 180.0)


## The room it takes up when it is turned like that.
func _box(p: Prop, turn: Basis) -> AABB:
	var b := AABB(turn * p.shapes[0].position, Vector3.ZERO)
	for v in _corners(p):
		b = b.expand(turn * v)
	return b


func _corners(p: Prop) -> PackedVector3Array:
	var out := PackedVector3Array()
	for c in p.shapes:
		out.append_array(c.transform * c.shape.get_debug_mesh().get_faces())
	return out


## How it comes to rest when it is set down like that: over it goes, until its middle is above what it stands on.
func _settled(p: Prop, turn: Basis) -> Basis:
	var corners := _corners(p)
	for i in 400:
		var low := INF
		for v in corners:
			low = minf(low, (turn * v).y)
		var foot := PackedVector2Array()
		for v in corners:
			var at := turn * v
			if at.y < low + 0.003:
				foot.append(Vector2(at.x, at.z))
		foot = Geometry2D.convex_hull(foot)
		var mid := Vector2((turn * p.center_of_mass).x, (turn * p.center_of_mass).z)
		var over := Vector2.INF
		for k in foot.size():
			var on := mid - Geometry2D.get_closest_point_to_segment(mid, foot[k - 1], foot[k])
			over = on if on.length() < over.length() else over
		if over.length() < 0.001 or foot.size() > 3 and Geometry2D.is_point_in_polygon(mid, foot):
			break
		turn = Basis(Vector3.UP.cross(Vector3(over.x, 0.0, over.y)).normalized(), 0.01) * turn
	return turn.orthonormalized()


## By its own bracket on the wall behind `z`, the bottom of it so `high`.
func _hang(id: StringName, x: float, high: float, z: float) -> void:
	var p: Prop = _things[id]
	var b := p.bounds()
	var deep := minf(b.position.z, (p.get_node("Mount") as MeshInstance3D).mesh.get_aabb().position.z)
	_home(p, Vector3(x - b.get_center().x, high - b.position.y, z - deep), Basis.IDENTITY)


func _home(p: Prop, at: Vector3, turn: Basis) -> void:
	_boxes[p.def.id] = p.bounds()
	homes.append([p.def.id, at, turn.get_euler() * 180.0 / PI])
	p.free()


# --- what stands there for good --------------------------------------------------------------------------------------

func _solid_box(r: Rect2, high: float, m: Material, from := 0.0) -> StaticBody3D:
	blocks.append(r)
	return _block(Vector3(r.size.x, high - from, r.size.y), Vector3(r.get_center().x, (high + from) * 0.5, r.get_center().y), m)


## Steel uprights, a board on beams for each shelf, and on it what `shelves` says, as near the edge as somebody left it.
func _rack(at: Vector2, wide: float, shelves: Array) -> void:
	var top: float = shelves[-1][0]
	racks.append(Rect2(at, Vector2(wide, RACK_D)))
	blocks.append(racks[-1])
	_cartons.append([])
	var before := get_child_count()
	var frame := Node3D.new()
	frame.position = Vector3(at.x + wide * 0.5, 0.0, at.y + RACK_D * 0.5)
	_is_a(frame, RACK, Vector3(wide, top, RACK_D))
	for x: float in [0.0, wide]:
		for z: float in [0.03, RACK_D - 0.03]:
			is_of(_block(Vector3(0.06, top + 0.05, 0.05), Vector3(at.x + x, (top + 0.05) * 0.5, at.y + z), _steel), Defs.Mat.METAL, _steel.albedo_color, frame)
	_guard(Vector3(wide, top, RACK_D - GUARD_M), Vector3(at.x + wide * 0.5, top * 0.5, at.y + (RACK_D - GUARD_M) * 0.5), Layers.RACK)
	_guard(Vector3(wide, top, RACK_D), Vector3(at.x + wide * 0.5, top * 0.5, at.y + RACK_D * 0.5), Layers.CASE)
	for n in shelves.size():
		var s: Array = shelves[n]
		var y: float = s[0]
		var thick := BOARD_M if y > 0.2 else y            # nothing gets in under the lowest one
		is_of(_block(Vector3(wide, thick, RACK_D), Vector3(at.x + wide * 0.5, y - thick * 0.5, at.y + RACK_D * 0.5), _wood), Defs.Mat.WOOD, _wood.albedo_color, frame)
		_mesh(Vector3(wide, 0.06, 0.02), Vector3(at.x + wide * 0.5, y - 0.035, at.y + RACK_D + 0.005), _beam)
		var above: float = shelves[n + 1][0] - BOARD_M if n + 1 < shelves.size() else y + HEAP_M
		_fill_shelf(Vector3(at.x + 0.05, y, at.y + RACK_D), wide - 0.1, s[1], StockPlan.SOLD[_frames.size()][n], above - y)
	ShopFit.tags(self, at, wide, shelves)
	frame.set_meta(&"holds", AABB(Vector3(at.x, 0.0, at.y), Vector3(wide, top + ON_TOP_M, RACK_D)))
	_frames.append(frame)
	var all := get_children().slice(before)
	frame.set_meta(&"bodies", all.filter(func(n: Node) -> bool: return n is StaticBody3D))
	var seen := all.filter(func(n: Node) -> bool: return not n is StaticBody3D and not n in _cartons[-1])
	add_child(frame)
	for n: Node in seen:
		n.reparent(frame)


## `kind`: what is sold in the places for cartons, `high` m at most.
func _fill_shelf(from: Vector3, wide: float, lot: Array, kind: StringName, high: float) -> void:
	var turns := {}
	var left := wide
	for t: Variant in lot:
		if t is StringName:
			var askew := deg_to_rad(_by.randf_range(-ASKEW_DEG, ASKEW_DEG)) * float(not StockPlan.TURNED.has(t) and _things[t].bounds().size.x < 0.45)
			turns[t] = _settled(_things[t], Basis(Vector3.UP, askew) * _turned(t))
			left -= _box(_things[t], turns[t]).size.x
		else:
			left -= absi(t) * 0.01
	if left < 0.0:
		push_error("der er %.2f m for lidt til %s" % [-left, lot])
	var x := from.x
	var gaps := lot.map(func(_t: Variant) -> float: return _by.randf_range(0.6, 1.4))
	var all: float = gaps.reduce(func(a: float, b: float) -> float: return a + b)
	for i in lot.size():
		x += left * gaps[i] / all * 0.5
		if lot[i] is StringName:
			var b := _box(_things[lot[i]], turns[lot[i]])
			_home(_things[lot[i]], Vector3(x, from.y, from.z - minf(b.size.z + EDGE_M, RACK_D - 0.01)) - b.position, turns[lot[i]])
			x += b.size.x
		else:
			var w := absi(lot[i]) * 0.01
			if int(lot[i]) > 0 and kind:
				var size: Vector3 = Goods.KINDS[kind][4] + Vector3(0.012, 0.0, 0.012)
				goods.rows(kind, Vector3(x + w * 0.5, from.y, from.z - EDGE_M), int(w / size.x), mini(int((high - 0.02) / size.y), HEAP if size.y > 0.05 else HEAP * 3), clampi(int((RACK_D - 0.08) / size.z), 1, 2))
			elif int(lot[i]) > 0:
				_cartons[-1].append(_carton(Vector3(w, _by.randf_range(0.26, 0.42), _by.randf_range(0.3, 0.4)), Vector3(x + w * 0.5, from.y, from.z - 0.24), _by.randf_range(-3.0, 3.0)))
			x += w
		x += left * gaps[i] / all * 0.5


## Only bodies feel it: things and hands go in between the shelves.
func _guard(size: Vector3, at: Vector3, layer: int) -> void:
	_block(size, at, null)
	(get_child(-1) as StaticBody3D).collision_layer = layer


## A closed box with tape over it, standing on `at`.
func _carton(size: Vector3, at: Vector3, askew := 0.0) -> Node3D:
	var on := Node3D.new()
	on.position = at + Vector3.UP * size.y * 0.5
	on.rotation_degrees.y = askew
	add_child(on)
	var card: StandardMaterial3D = _cards[_by.randi() % _cards.size()]
	_mesh(size, Vector3.ZERO, card, on)
	_mesh(Vector3(0.05, size.y * 0.3, size.z + 0.004), Vector3(0.0, size.y * 0.35 + 0.002, 0.0), _tape, on)
	var b := StaticBody3D.new()
	b.collision_layer = Layers.WORLD
	b.collision_mask = 0
	var c := CollisionShape3D.new()
	c.shape = BoxShape3D.new()
	(c.shape as BoxShape3D).size = size
	b.add_child(c)
	on.add_child(b)
	_is_a(on, CARTON, size)
	is_of(b, Defs.Mat.PAPER, card.albedo_color, on)
	return on


## A pallet with cartons packed on it as they came, the top layer not quite full.
func _load(r: Rect2, high: float) -> void:
	var foot := 0.12
	is_of(_solid_box(r, foot, _wood), Defs.Mat.WOOD, _wood.albedo_color)
	for i in 3:
		_mesh(Vector3(r.size.x, 0.05, 0.03), Vector3(r.get_center().x, 0.05, r.position.y + (0.02 + i * 0.5) * r.size.y), _steel)
	var layers := maxi(roundi((high - foot) / 0.38), 1)
	var tall := (high - foot) / layers
	for l in layers:
		var across := 2 + (l % 2)
		var deep := 3 - (l % 2)
		if layers == 1:
			across = 2
			deep = 1
		for i in across * deep:
			var w := Vector2(r.size.x / across, r.size.y / deep)
			_loads.append(_carton(Vector3(w.x - 0.015, tall - 0.004, w.y - 0.015), Vector3(r.position.x + (i % across + 0.5) * w.x, foot + l * tall, r.position.y + (i / across + 0.5) * w.y), 0.0))


## A table top on legs; nothing gets in under it.
func _table(r: Rect2, high: float) -> void:
	var before := get_child_count()
	_solid_box(r, high, null)
	var mid := Vector3(r.get_center().x, 0.0, r.get_center().y)
	_mesh(Vector3(r.size.x, 0.04, r.size.y), mid + Vector3.UP * (high - 0.02), _wood)
	for x: float in [-0.5, 0.5]:
		for z: float in [-0.5, 0.5]:
			_mesh(Vector3(0.05, high - 0.04, 0.05), mid + Vector3(x * (r.size.x - 0.05), (high - 0.04) * 0.5, z * (r.size.y - 0.05)), _steel)
	_one_piece(before, r, high, TABLE, _wood.albedo_color)


## Doors with a dark line between them.
func _cupboard(r: Rect2, high: float, m: StandardMaterial3D) -> void:
	var before := get_child_count()
	_solid_box(r, high, m)
	var doors := maxi(roundi(r.size.x / 0.5), 1)
	for i in doors:
		var w := r.size.x / doors
		_mesh(Vector3(0.012, high - 0.1, 0.01), Vector3(r.position.x + (i + 1) * w - 0.006, high * 0.5, r.end.y), _steel)
		_mesh(Vector3(0.14, 0.02, 0.03), Vector3(r.position.x + (i + 0.5) * w, high - 0.12, r.end.y + 0.01), _steel)
	_one_piece(before, r, high, CUPBOARD, m.albedo_color)


## All that was set down since `before` is one piece of furniture, and goes to pieces as one.
func _one_piece(before: int, r: Rect2, high: float, kind: Array, color: Color) -> void:
	var parts := get_children().slice(before)
	var whole := Node3D.new()
	whole.position = Vector3(r.get_center().x, high * 0.5, r.get_center().y)
	_is_a(whole, kind, Vector3(r.size.x, high, r.size.y))
	add_child(whole)
	for n: Node3D in parts:
		n.reparent(whole)
		if n is StaticBody3D:
			is_of(n, Defs.Mat.WOOD, color, whole)


func _is_a(c: Node3D, kind: Array, size: Vector3) -> void:
	_parts.append(c)
	c.set_meta(&"size", size)
	c.set_meta(&"takes", kind[2])
	c.set_meta(&"bears", not kind in [CARTON, PANE, CASE_OF_GLASS, NEON])
	var d := PropDef.new()
	d.id = StringName("%s@%d" % [kind[0], c.get_instance_id()])
	d.display_name = kind[0]
	d.price_kr = kind[1]
	c.set_meta(&"kr", d)


func _flat(r: Rect2, c: Color, high := 0.003) -> void:
	_mesh(Vector3(r.size.x, high, r.size.y), Vector3(r.get_center().x, 0.0, r.get_center().y), _mat(c, 0.95))


## Painted on the floor, where nothing stands on it and no wall cuts it off.
func _sign(text: String, at: Vector2, c: Color, size := 1.0) -> void:
	var l := Label3D.new()
	l.text = text
	l.font_size = 160
	l.pixel_size = 0.0036 * size
	l.outline_size = 0
	l.modulate = c
	l.position = Vector3(at.x, 0.006, at.y)
	l.rotation.x = -PI * 0.5
	add_child(l)


# --- finding the way -------------------------------------------------------------------------------------------------

func _cell(at: Vector2) -> Vector2i:
	return Vector2i((at + StockPlan.ROOM * 0.5) / CELL).clamp(Vector2i.ZERO, _map.region.size - Vector2i.ONE)


## The nearest one somebody can stand in.
func _free_cell(at: Vector3) -> Vector2i:
	var c := _cell(Vector2(at.x, at.z))
	for r in 6:
		for x in range(-r, r + 1):
			for y in range(-r, r + 1):
				var n := c + Vector2i(x, y)
				if maxi(absi(x), absi(y)) == r and _map.is_in_boundsv(n) and not _map.is_point_solid(n):
					return n
	return c


func _spot(c: Vector2) -> Vector3:
	var at := (c + Vector2(0.5, 0.5)) * CELL - StockPlan.ROOM * 0.5
	return Vector3(at.x, 0.0, at.y)


## Straight on when nothing that stands there for good and nothing big is in the way, else along the map round it.
func way(from: Vector3, to: Vector3) -> Vector3:
	_note_big()
	if _open(from, to):
		return super(from, to)
	var path := _map.get_point_path(_free_cell(from), _free_cell(to))
	for i in range(mini(AHEAD, path.size() - 1), 0, -1):
		if i == 1 or _open(from, _spot(path[i])):
			return super(from, _spot(path[i]))
	return super(from, to)


## What lies on a shelf he takes from close by it, on the side he comes from, with nothing solid in between.
func beside(from: Vector3, at: Vector3, near := Brain.PICK_M) -> Vector3:
	_note_big()
	var spot := super(from, at, near)
	if _room_at(_cell(Vector2(spot.x, spot.z)), at) and _in_reach(spot, at):
		return spot
	var c := _cell(Vector2(at.x, at.z))
	var best := Vector3.INF
	var least := INF
	for i in 81:
		var n := c + Vector2i(i % 9 - 4, i / 9 - 4)
		if not _map.is_in_boundsv(n) or not _room_at(n, at):
			continue
		var on := _spot(n)
		var off := (at - on).slide(Vector3.UP).length()
		var far := absf(off - near) + on.distance_to(from) * 0.3
		if off >= REACH_M or far >= least or not _in_reach(on, at):
			continue
		far += 0.0 if _open(from, on) else ROUND_M      # not on the far side when there is room on this one
		if far < least:
			least = far
			best = on
	return best


## Somebody can stand there, right up against nothing but what he is after, at `at`.
func _room_at(c: Vector2i, at: Vector3) -> bool:
	return not _map.is_point_solid(c) and (not _big.has(c) or (_big[c] as Vector3).distance_to(at) < 0.1)


## Nothing solid between his hands and it, and not too high up for him.
func _in_reach(from: Vector3, at: Vector3) -> bool:
	var y := maxf(at.y, 0.05)
	return y < HIGH_M and get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(from.x, y, from.z), Vector3(at.x, y, at.z), Layers.WORLD)).is_empty()


func _open(from: Vector3, to: Vector3) -> bool:
	_knee.transform.origin = Vector3(from.x, KNEE_M, from.z)
	_knee.motion = (to - from).slide(Vector3.UP)
	return get_world_3d().direct_space_state.cast_motion(_knee)[0] >= 1.0 and not _past_big(from, to)


## Whether something big stands on the way there. What he is right up against already, or it is about, does not count.
func _past_big(from: Vector3, to: Vector3) -> bool:
	var on := (to - from).slide(Vector3.UP)
	for i in range(2, int((on.length() - MAN_M) / CELL)):
		if _big.has(_cell(Vector2(from.x, from.z) + Vector2(on.x, on.z).normalized() * CELL * i)):
			return true
	return false


## Where the fridge and the like stand now, or lie.
func _note_big() -> void:
	if Engine.get_physics_frames() < _looked + LOOKS:
		return
	_looked = Engine.get_physics_frames()
	for c: Vector2i in _big:
		_map.set_point_weight_scale(c, 1.0)
	_big.clear()
	for n in get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p.def.mass_kg < BIG_KG or p.holder != null or not _boxes.has(p.def.id):
			continue
		var b := p.global_transform * (_boxes[p.def.id] as AABB)
		if b.position.y > KNEE_M or b.end.y < OVER_M:
			continue
		var r := Rect2(b.position.x, b.position.z, b.size.x, b.size.z)
		for x in range(_cell(r.position).x, _cell(r.end).x + 1):
			for y in range(_cell(r.position).y, _cell(r.end).y + 1):
				var c := Vector2i(x, y)
				if not _map.is_point_solid(c):
					_big[c] = p.global_position
					_map.set_point_weight_scale(c, ROUND.y if p.def.mass_kg >= HUGE_KG else maxf(ROUND.x, _map.get_point_weight_scale(c)))
