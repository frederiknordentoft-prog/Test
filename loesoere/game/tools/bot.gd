class_name Bot
extends RefCounted
## Plays by filling in the player's intent, like a human would. RANDOM presses buttons, FISTS never picks anything up,
## FASTEST always takes the quickest way to put the opponent on the floor for good.

enum Style { RANDOM, FISTS, FASTEST }
var room: TestRoom
var style: Style
var rng := RandomNumberGenerator.new()
var _t := 0
var _until := {}             ## button -> tick it is let go
var _dir := Vector3.ZERO
var _turn_at := 0
var _goal: Prop
var _goal_since := 0
var _sour := {}              ## things that could not be had, and until when


func _init(r: TestRoom, s: Style, a_seed: int) -> void:
	room = r
	style = s
	rng.seed = a_seed


func read(i: Intent, _at: Vector3) -> void:
	_t += 1
	var p := room.player
	if style == Style.RANDOM:
		_random(i, p)
	else:
		_play(i, p)
	for b: String in ["attack", "kick", "grab", "dodge", "parry"]:
		i.set(b, _t < int(_until.get(b, 0)))


func _press(b: String, ticks := 3) -> void:
	if _t > int(_until.get(b, 0)) + 1:       # it has to come up in between, or it is no press
		_until[b] = _t + ticks


# --- random ----------------------------------------------------------------------------------------------------------

func _random(i: Intent, p: Player) -> void:
	var foe := room.opponent if is_instance_valid(room.opponent) else null
	if _t >= _turn_at:
		_turn_at = _t + rng.randi_range(10, 50)
		var r := rng.randf()
		if r < 0.45 and foe and not foe.dead:
			_dir = (foe.global_position - p.global_position).slide(Vector3.UP).normalized()
		elif r < 0.6:
			_dir = Vector3.ZERO
		else:
			_dir = Vector3.FORWARD.rotated(Vector3.UP, rng.randf() * TAU)
	i.move = _dir
	i.aim = (foe.global_position - p.global_position).slide(Vector3.UP).normalized() if foe and rng.randf() < 0.8 else _dir
	if rng.randf() < 0.07:
		var b: String = ["attack", "attack", "attack", "kick", "grab", "grab", "dodge", "parry"][rng.randi() % 8]
		_press(b, rng.randi_range(2, 60) if b in ["grab", "attack"] and rng.randf() < 0.4 else 3)


# --- on purpose ------------------------------------------------------------------------------------------------------

func _play(i: Intent, p: Player) -> void:
	i.move = Vector3.ZERO
	var foe := room.opponent if is_instance_valid(room.opponent) else null
	if foe == null or foe.dead:
		i.aim = Vector3.ZERO
		if style == Style.FASTEST and p.held == null:
			_fetch(i, p, _best_thing(p, p.global_position))
		return
	var to := (foe.hips() if foe.is_physical() else foe.global_position) - p.global_position
	to = to.slide(Vector3.UP)
	i.aim = to.normalized()
	if foe.runner.active() and to.length() < 1.6 and foe.runner.tick > foe.runner.def.windup - 7 and foe.runner.tick < foe.runner.def.windup:
		if rng.randf() < 0.12:
			i.move = -to.normalized()
			_press("dodge")
			return
	if style == Style.FISTS or p.held == null and p._grab == null and _fists_better(p, foe, to.length()):
		_box(i, p, foe, to)
	elif p.held:
		_use(i, p, foe, to)
	else:
		_fetch(i, p, _best_thing(p, foe.global_position))


func _box(i: Intent, p: Player, foe: Opponent, to: Vector3) -> void:
	if p.held:
		_press("grab")
		return
	if to.length() > 1.15:
		i.move = to.normalized()
	elif not foe.is_down() or foe.doing == Opponent.Do.DOWN:
		if _t % 7 == 0:
			_press("kick" if rng.randf() < 0.3 else "attack")


func _use(i: Intent, p: Player, foe: Opponent, to: Vector3) -> void:
	var d := p.held.def
	var left := foe.max_ns - foe.taken_ns
	var fly := d.mass_kg * d.throw_speed_ms
	var blow := AttackLib.for_prop(d.heavy, d) if d.heavy else null
	# throw when that ends it, or when it is worth more than hitting; else walk up and swing
	if to.length() < 5.0 and not foe.is_down() and (fly >= left or fly > (blow.impulse_ns if blow else 0.0) * 1.3 or p.held.hp <= 1):
		_press("grab")
	elif to.length() > (blow.reach_m if blow else 1.0) * 0.8 + 0.25:
		i.move = to.normalized()
	elif _t % 6 == 0 and not p.runner.active():
		_press("attack", 18 if left > 60.0 and not p.held.has_trait(&"SPRAY") else 3)


func _fists_better(p: Player, foe: Opponent, away: float) -> bool:
	var left := foe.max_ns - foe.taken_ns
	var t := _best_thing(p, foe.global_position)
	if t == null:
		return true
	# ticks: walking there and picking up, against punching at about 2.2 N·s a tick
	var with_thing := (t.global_position - p.global_position).slide(Vector3.UP).length() / Player.RUN * 60.0 + 40.0
	return left / 2.2 + away / Player.RUN * 60.0 < with_thing + left / 3.0


func _best_thing(p: Player, near: Vector3) -> Prop:
	var best: Prop = null
	var score := INF
	for n in p.get_tree().get_nodes_in_group("props"):
		var t := n as Prop
		if not t.can_grab() or t.def.grip == Defs.Grip.PUSH or int(_sour.get(t.get_instance_id(), 0)) > _t or t.linear_velocity.length() > 2.0:
			continue
		var walk := (t.global_position - p.global_position).slide(Vector3.UP).length() + (t.global_position - near).slide(Vector3.UP).length()
		var worth := t.def.mass_kg * t.def.throw_speed_ms + (t.def.heavy.impulse_ns if t.def.heavy else 0.0) * minf(t.hp - 1, 3)
		var s := walk / Player.RUN + t.def.anchor_hold_s * (1.0 if t.is_anchored() else 0.0) + 260.0 / maxf(worth, 1.0) * 1.2
		if s < score:
			score = s
			best = t
	return best


func _fetch(i: Intent, p: Player, t: Prop) -> void:
	if p.doing == Player.Do.STRAIN:
		_until["grab"] = _t + 2
		return
	if t == null:
		return
	if t != _goal:
		_goal = t
		_goal_since = _t
	elif _t - _goal_since > 300:
		_sour[t.get_instance_id()] = _t + 600
		return
	var to := (t.global_position - p.global_position).slide(Vector3.UP)
	i.aim = to.normalized()
	if to.length() > 0.95:
		i.move = to.normalized()
	if to.length() < 1.15 and p._grab == null:
		_press("grab", 8)
