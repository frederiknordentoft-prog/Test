class_name RoomRun
extends ScenarioRun
## A scenario in the storeroom, played as the game is played: the things that stand there, the game's camera, what the player
## reads on the screen. Only the hands on the keys and the mouse are scripted, and where everybody is when it begins.
## "fra": where he stands. "ser": what he looks at. "hold": a thing of the room he has in his hands already. "ting": things of the room
## that have been left somewhere else: [id, where, how far round]. "folk": [kind, where, {"hans": id, "slidt": 0..1, "vred": true}].
## "spil": one step after the other, each until "indtil" (ticks, a name in _is, or a Callable that gets this). In a step: "goer": keys of
## Intent, "peger" (id, "mod" for the other one, a place, null for straight ahead) and "gaar_til" (the same), kept until the next step says otherwise; "bot": [style, seed];
## "sker": a Callable; "naert" and "stort": pictures so many ticks into it, close by and from the game's camera.

const MOST := 480                ## no step takes longer, ticks
const BUTTONS: Array[String] = ["attack", "kick", "grab", "dodge", "parry"]      ## let go of unless a step says it is held
const ALONE := 12.0               ## degrees across the height for one man
const PITCH := deg_to_rad(CameraRig.PITCH)
var mouse := ScriptedInput.new()
var hits := 0                    ## on somebody, since the step began
var over := false
var tick := -1
var _step := -1
var _t := 0
var _goal: Variant
var _points: Variant             ## what the mouse is on
var _near := 0.0


func prepare(tree: SceneTree) -> void:
	var p := room.player
	mouse.camera = room.camera
	p.source = mouse
	room._in_waves = true
	p.global_position = s.get("fra", p.global_position)
	var look := ((s.get("ser", p.global_position + Vector3.FORWARD) as Vector3) - p.global_position).slide(Vector3.UP)
	p.yaw = atan2(look.x, look.z)
	p.rotation.y = p.yaw
	mouse._yaw = p.yaw
	p.reset_physics_interpolation()
	p.body.snap()
	if not s.get("taster", false):
		(room as Storeroom).hud._keys_s = 0.0      # he has been here for a while and knows the keys
	for t: Array in s.get("ting", []):
		var pr := thing(t[0])
		pr.come_loose()
		pr.global_transform = Transform3D(Basis(Vector3.UP, deg_to_rad(t[2])), t[1])
		pr.linear_velocity = Vector3.ZERO
		pr.angular_velocity = Vector3.ZERO
		pr.reset_physics_interpolation()
	for f: Array in s.get("folk", []):
		var o := room.spawn_opponent(f[1], f[0])
		var how: Dictionary = f[2] if f.size() > 2 else {}
		o.yaw = atan2(p.global_position.x - o.position.x, p.global_position.z - o.position.z)
		o.rotation.y = o.yaw
		o.passive = not how.get("vred", false)
		o.taken_ns = o.max_ns * float(how.get("slidt", 0.0))
		if how.has("hans"):
			await tree.physics_frame
			var his := thing(how["hans"])
			his.come_loose()
			his.global_position = o.global_position + Vector3.UP * 1.2
			ScenarioRun.arm(o, his)
	if s.has("hold"):
		var h := thing(s["hold"])
		h.come_loose()
		p._hold(h)
	Events.hit_landed.connect(_count)
	for i in 30:
		await tree.physics_frame
	room.camera.jump_to(p.global_position + p.intent.aim * CameraRig.LEAD_M)


func finish() -> void:
	Events.hit_landed.disconnect(_count)


func _count(e: HitEvent) -> void:
	hits += int(e.victim is Actor)


## The one there is of them in the room, the nearest if there are more.
func thing(id: StringName) -> Prop:
	var best: Prop = null
	for n in room.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p.def.id == id and (best == null or p.global_position.distance_to(room.player.global_position) < best.global_position.distance_to(room.player.global_position)):
			best = p
	return best


func _what(v: Variant) -> Variant:
	if v is StringName:
		return thing(v)
	return foe() if v is String else v


## The one it is about: the nearest on his feet, else the nearest.
func foe() -> Opponent:
	var best: Opponent = null
	var least := INF
	for n in room.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var d := o.body_at().distance_to(room.player.global_position) + (100.0 if o.is_down() or o.carrier else 0.0)
		if d < least:
			least = d
			best = o
	return best


## Plays one tick. Which pictures are to be taken of it: [close by, from the game's camera].
func play() -> Array[bool]:
	tick += 1
	_t += 1
	var steps: Array = s["spil"]
	if _step < 0 or _is(steps[_step].get("indtil", 0)) and _t > _last(steps[_step]):
		_step += 1
		_t = 0
		hits = 0
		_begin(steps[_step])
	if _points is String:
		mouse.cursor = foe()
	if _goal != null:
		var to: Variant = _what(_goal)
		var at: Vector3 = to if to is Vector3 else (to as Node3D).global_position if to else room.player.global_position
		var far := (at - room.player.global_position).slide(Vector3.UP).length()
		mouse.keys["move"] = room.way(room.player.global_position, at) if far > _near else Vector3.ZERO
	var now: Dictionary = steps[_step]
	over = _step == steps.size() - 1 and _t >= _last(now)
	return [_t in now.get("naert", []), _t in now.get("stort", [])]


func _last(step_now: Dictionary) -> int:
	return ([0] + (step_now.get("naert", []) as Array) + (step_now.get("stort", []) as Array)).max()


func _begin(now: Dictionary) -> void:
	var g: Dictionary = now.get("goer", {})
	for b in BUTTONS if now.has("goer") else []:
		mouse.keys[b] = g.get(b, false)
	if g.has("move"):
		_goal = null
		mouse.keys["move"] = g["move"]
	if g.has("gaar_til"):
		_goal = g["gaar_til"]
		_near = g.get("paa_naer", 0.12)
	if g.has("peger"):
		_points = g["peger"]
		mouse.cursor = _what(_points)
	if now.has("bot"):
		mouse.bot = Bot.new(room, now["bot"][0], now["bot"][1])
	if now.has("sker"):
		(now["sker"] as Callable).call(self)


func _is(until: Variant) -> bool:
	if until is int:
		return _t >= until
	var p := room.player
	if _t > MOST:
		push_warning("scenariet kom ikke videre fra trin %d: %s" % [_step, until])
		return true
	if until is Callable:
		return (until as Callable).call(self)
	match until as String:
		"fremme": return mouse.keys.get("move", Vector3.ZERO) == Vector3.ZERO
		"holder": return p.held != null and p.body.pick >= 1.0 and p.doing == Player.Do.FREE
		"slap": return p.held == null
		"ramt": return hits > 0
		"klar": return p.doing == Player.Do.FREE
	push_error("ukendt betingelse: %s" % until)
	return true


## What the close picture is of, and how wide: him and whom he is with, or him alone when the other one is too far off.
func _frame() -> Array:
	var now: Dictionary = s["spil"][_step]
	if now.has("midt") or s.has("midt"):
		return [now.get("midt", s.get("midt")), 15.0]
	var a := room.player.global_position + Vector3.UP * 0.9
	var o := foe()
	if o == null:
		return [a, ALONE]
	var b := o.hips() if o.is_physical() else o.global_position
	b.y = 0.9
	var tall := maxf(absf(a.z - b.z) * sin(PITCH) + 2.3, absf(a.x - b.x) * 9.0 / 16.0 + 1.3)
	var fov := maxf(rad_to_deg(2.0 * atan(tall / 2.0 / 14.0)), ALONE)
	return [a, ALONE] if fov > 23.0 else [a.lerp(b, 0.5), fov]


## Puts the camera there. Unless the scenario says otherwise it looks the way the game's does.
func place(cam: Camera3D) -> void:
	var v: Dictionary = (s["spil"][_step] as Dictionary).get("naer", s.get("naer", {}))
	var frame := _frame()
	var mid: Vector3 = frame[0]
	cam.fov = float(v.get("fov", frame[1]))
	cam.global_position = mid + (v.get("fra", Vector3(0, sin(PITCH), cos(PITCH))) as Vector3).normalized() * float(v.get("m", 14.0))
	cam.look_at(mid)
