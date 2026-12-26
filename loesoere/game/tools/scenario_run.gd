class_name ScenarioRun
extends RefCounted
## Sets a scenario up in the room and plays the player's part.

const START := Vector3(0.0, 0.0, 1.0)
var room: TestRoom
var s: Dictionary
var _aim_at_foe := true


func _init(r: TestRoom, scenario: Dictionary) -> void:
	room = r
	s = scenario


func prepare(tree: SceneTree) -> void:
	if s.has("ved_vaeg") and tree.get_nodes_in_group("props").all(func(n: Node) -> bool: return (n as Prop).def.id != s["ved_vaeg"]):
		room.put(s["ved_vaeg"], Vector3(0.0, 1.45, -TestRoom.SIZE.y * 0.5 + 0.03))
	for n in tree.get_nodes_in_group("props"):
		if s.has("ved_vaeg") and (n as Prop).def.id == s["ved_vaeg"]:
			continue
		n.remove_from_group("props")
		n.queue_free()
	var p := room.player
	p.global_position = START
	p.yaw = PI
	if s.has("fra"):
		p.global_position = s["fra"]
	if s.has("ved_vaeg"):
		for n in tree.get_nodes_in_group("props"):
			if (n as Prop).def.id == s["ved_vaeg"] and not n.is_queued_for_deletion():
				p.global_position = Vector3((n as Prop).global_position.x, 0.0, (n as Prop).global_position.z + 0.75)
	p.rotation.y = PI
	p.reset_physics_interpolation()
	p.body.snap()
	var kinds: Array = s.get("slags", [])
	for i in (s.get("flere", []) as Array).size():
		var o := room.spawn_opponent(START + (s["flere"][i] as Vector3), kinds[i + 1] if kinds.size() > i + 1 else OpponentKind.OFFICE)
		o.passive = true
		o._cool = 300
	for t: Array in s.get("ting", []):
		var pr := room.put(t[0], START + (t[1] as Vector3), Vector3(0, t[2], 0)) if t.size() < 4 else _with(t[0], t[3], START + (t[1] as Vector3))
		if t[0] == &"bookshelf":
			pr.anchor.rest = pr.global_transform
	if s.has("modstander"):
		var o := room.spawn_opponent(START + (s["modstander"] as Vector3), kinds[0] if not kinds.is_empty() else OpponentKind.OFFICE)
		o.passive = true
		o._cool = 0
		o.taken_ns = o.max_ns * float(s.get("slidt", 0.0))
		if s.has("hans"):
			await tree.physics_frame
			var his := _with(s["hans"], [], o.global_position + Vector3.UP * 1.2)
			his.come_loose()
			ScenarioRun.arm(o, his)
	if s.has("hold"):
		var h := _with(s["hold"], s.get("traek", []), p.global_position + Vector3(0, 1, -0.5), int(s.get("holder_til", 9)))
		await tree.physics_frame
		if h.anchor and h.anchor.mount:
			h.anchor.mount.free()
			h.anchor.mount = null
		h.come_loose()
		p._hold(h)
	if s.has("ogsaa"):
		p.spare = room.put(s["ogsaa"], START + Vector3(0, 1, -0.5))
		p.spare.take(p)
		p.body.spare = p.spare
	for i in 24:
		_aim()
		await tree.physics_frame
	p.body.guard = 1.0


## Puts `p` in his hands, carried the way he carries things.
static func arm(o: Opponent, p: Prop) -> void:
	p.take(o)
	o.held = p
	o.body.prop = p
	o.body.carry_as = Brain.carried(o, p)
	if o.body.carry_as == "guard_wide":
		p.back_out()
	o.brain.means_to_throw = o.kind.throws >= 1.0


## A thing, with `traits` instead of its own if there are any, and then good for `lasts` blows; one that sprays gets a nozzle.
func _with(id: StringName, traits: Array, at: Vector3, lasts := 9) -> Prop:
	var h := PropRegistry.spawn(id)
	if not traits.is_empty():
		h.def = h.def.duplicate() as PropDef
		h.def.traits = Array(traits, TYPE_STRING_NAME, &"", null)        # its own: a duplicate shares the list with all the others
		h.def.durability_hits = lasts
		if traits.has(&"SPRAY") and not h.has_node("Horn") and not h.has_node("Nozzle"):
			var n := Marker3D.new()
			n.name = "Nozzle"
			n.position = Vector3(0, 0.1, 0.05)
			n.rotation.x = PI * 0.5
			h.add_child(n)
	h.position = at
	room.add_child(h)
	return h


func step(tick: int) -> void:
	var p := room.player
	var g: Dictionary = s["goer"]
	if g.has(tick):
		for k: String in g[tick]:
			p.intent.set(k, g[tick][k])
	if (s.get("sker", {}) as Dictionary).has(tick):
		(s["sker"][tick] as Callable).call(room)
	_aim()
	if s.get("vred", false) and tick == 0:       # not before, or the sheet begins when his windup is over
		for n in p.get_tree().get_nodes_in_group("opponents"):
			(n as Opponent).passive = false
			(n as Opponent).takes_things = s.has("tager")
			(n as Opponent).brain._next = 0
			(n as Opponent)._cool = mini((n as Opponent)._cool, 40 + n.get_index() % 30)
	if s.has("kommer") and tick == int(s["kommer"][1]):
		_comes(s["kommer"][0])
	if s.has("slag_ns") and tick == 6:
		var e := HitEvent.new()
		e.attacker = p
		e.victim = room.opponent
		e.bone = &"UpperChest"
		e.point = room.opponent.global_position + Vector3.UP * 1.3
		e.direction = Vector3(0, 0, -1)
		e.impulse_ns = s["slag_ns"]
		e.hitstop = 8
		Events.hit_landed.emit(e)


## Somebody has thrown `id` at him: from beside the opponent, at his chest.
func _comes(id: StringName) -> void:
	var from := room.opponent.global_position + Vector3(0, 1.3, 0.7)
	var h := room.put(id, from)
	var way := (START - from).slide(Vector3.UP)
	var t := way.length() / 9.0
	h.let_go(way / t + Vector3.UP * (4.9 * t - 0.1 / t), Vector3.ZERO, true)
	h.instigator = room.opponent


func _aim() -> void:
	var p := room.player
	if s.has("sigt"):
		p.intent.aim = (s["sigt"] as Vector3).normalized()
	elif s.has("modstander") and room.opponent:
		p.intent.aim = (room.opponent.global_position - p.global_position).slide(Vector3.UP).normalized()
	elif p.intent.move == Vector3.ZERO:
		p.intent.aim = p.facing()
	else:
		p.intent.aim = p.intent.move.normalized()


func look_at() -> Vector3:
	if s.has("midt"):
		return START + (s["midt"] as Vector3)
	var a := room.player.global_position + Vector3.UP * 0.95
	if room.opponent and is_instance_valid(room.opponent) and s.has("modstander"):
		var b := room.opponent.hips() if room.opponent.is_physical() else room.opponent.global_position + Vector3.UP * 0.95
		return a.lerp(Vector3(b.x, 0.95, b.z), 0.45)
	return a
