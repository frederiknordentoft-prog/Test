class_name Bot
extends RefCounted
## Plays by filling in the player's intent, like a human would. RANDOM presses buttons, FISTS never picks anything up,
## FASTEST always takes the quickest way to put the opponent on the floor for good.

enum Style { RANDOM, FISTS, FASTEST }
const FIST_RATE := 0.8      ## N·s a tick bare hands get done, as measured with FISTS
const COCK_TICKS := 18       ## held back so long
const AFTER_TICKS := 12.0    ## from one blow with a thing to the next he walks after him for so long,
const HOLDS: Array[StringName] = [&"STUN", &"SHOCK", &"HOT", &"WRAP", &"PIN", &"HOOD", &"BLIND", &"DISARM", &"STICKY"]      ## unless it keeps him there
const SPRAY := preload("res://scripts/traits/spray.gd")
const SAW := preload("res://scripts/traits/saw.gd")
const GUN := preload("res://scripts/traits/gun.gd")
const SHOOTS_M := 3.2         ## from here he shoots, or a shotgun is next to nothing
const SHOOTS_TICKS := 26      ## from one shot to the next: he has to see what it did
## What is held down and runs: how near he goes, for how many ticks he presses, how many go before it does anything, and what a robot loses
## a tick from then on, as T31 has measured it.
const RUNS := {&"SAW": [1.3, 60, 0.0, 0.0], &"REAP": [1.4, 75, 12.0, 3.3], &"FIRE": [1.9, 60, 9.0, 2.4], &"SALVO": [3.2, 240, 48.0, 4.0]}
const SPRAY_TICKS := 30      ## held down for this long he cannot see for long enough to be hit
var room: TestRoom
var style: Style
var rng := RandomNumberGenerator.new()
var _t := 0
var _until := {}             ## button -> tick it is let go
var _dir := Vector3.ZERO
var _turn_at := 0
var _goal: Prop
var _no_dodge := 0
var _stopped := 0
var _aside := 0
var _side := 0.0
var _goal_since := 0
var _takes := {}             ## whom he will pick up, once he can
var _sour := {}              ## things that could not be had, and until when
var _ticks := {}             ## PropDef -> what one blow with it takes: the same every time, and there are 125 of them to weigh,
var _worths := {}            ## and what it is worth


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


## Whoever is nearest of those who can still fight; when there is only one it is him, standing or not.
func _foe(p: Player) -> Opponent:
	var best: Opponent = room.opponent if is_instance_valid(room.opponent) else null
	var near := INF
	for n in p.get_tree().get_nodes_in_group("opponents"):
		var o := n as Opponent
		var d := o.body_at().distance_squared_to(p.global_position) + (100.0 if o.is_down() else 0.0)
		if not o.dead and not p._carries(o) and d < near:
			near = d
			best = o
	return best


# --- random ----------------------------------------------------------------------------------------------------------

func _random(i: Intent, p: Player) -> void:
	var foe := _foe(p)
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
	if _t == _turn_at - 1:
		i.zone = rng.randi_range(-1, 1)      # points at any part of him
	if rng.randf() < 0.07:
		var b: String = ["attack", "attack", "attack", "kick", "grab", "grab", "dodge", "parry"][rng.randi() % 8]
		_press(b, rng.randi_range(2, 60) if b in ["grab", "attack"] and rng.randf() < 0.4 else 3)


# --- on purpose ------------------------------------------------------------------------------------------------------

func _play(i: Intent, p: Player) -> void:
	i.move = Vector3.ZERO
	var foe := _foe(p)
	if foe == null or foe.dead:
		i.aim = Vector3.ZERO
		if style == Style.FASTEST and p.held == null:
			_fetch(i, p, _best_thing(p, p.global_position))
		return
	var to := (foe.hips() if foe.is_physical() else foe.global_position) - p.global_position
	to = to.slide(Vector3.UP)
	i.aim = to.normalized()
	i.zone = 1 if style == Style.FASTEST else 0
	if p.held is HeldBody:
		if to.length() < 1.3 and not foe.is_down() and foe.carrier == null:
			_press("attack")
		else:
			_press("grab")
		return
	if _takes_him(p, foe):
		if to.length() > Player.SEIZE_M - 0.25 and p.doing == Player.Do.FREE:
			i.move = _way(p, to)
		else:
			_press("grab", Player.SEIZE_TICKS + 6)
		return
	if foe.runner.active() and to.length() < 1.6 and foe.runner.tick > foe.runner.def.windup - 7 and foe.runner.tick < foe.runner.def.windup:
		if _t > _no_dodge and rng.randf() < 0.12:
			_no_dodge = _t + 90
			i.move = -to.normalized()
			_press("dodge")
			return
	if style == Style.FISTS or p.held == null and p._grab == null and _fists_better(p, foe, to.length()):
		_box(i, p, foe, to)
	elif p.held:
		_use(i, p, foe, to)
	else:
		_fetch(i, p, _best_thing(p, foe.global_position))


## Round the shelves, and to the side for a moment when something else he cannot push stops him.
func _way(p: Player, to: Vector3) -> Vector3:
	var dir := room.way(p.global_position, p.global_position + to)
	_stopped = _stopped + 1 if p.doing == Player.Do.FREE and p.get_real_velocity().length() < 0.5 else 0
	if _stopped > 15:
		_stopped = 0
		_aside = _t + 30
		_side = 1.4 if rng.randf() < 0.5 else -1.4
	return dir.rotated(Vector3.UP, _side) if _t < _aside else dir


## Whether he picks up a beaten man: always when there is somebody to throw him at, else about every third.
func _takes_him(p: Player, foe: Opponent) -> bool:
	if style != Style.FASTEST or p.held or p._grab or not foe.weak() or foe.is_down():
		return false
	if not _takes.has(foe.get_instance_id()):
		_takes[foe.get_instance_id()] = rng.randf() < 0.35
	return room.standing() > 1 or _takes[foe.get_instance_id()]


func _box(i: Intent, p: Player, foe: Opponent, to: Vector3) -> void:
	if p.held:
		_press("grab")
		return
	if to.length() > 1.15:
		i.move = _way(p, to)
	elif not foe.is_down() or foe.doing == Opponent.Do.DOWN:
		if _t % 7 == 0:
			_press("kick" if rng.randf() < 0.3 else "attack")


func _use(i: Intent, p: Player, foe: Opponent, to: Vector3) -> void:
	var d := p.held.def
	var left := foe.max_ns - foe.taken_ns
	var worse := d.bite * HitResolver.HEAD
	var fly := d.mass_kg * d.throw_speed_ms * worse
	var blow := AttackLib.for_prop(d.heavy, d) if d.heavy else null
	var jet := p.held.get_trait(&"SPRAY") as SPRAY
	if jet and jet.can_hold() and jet.stings(foe) and not foe.is_down() and left > fly and to.length() < SPRAY.RANGE_M * 0.8:
		if p.doing == Player.Do.FREE:
			_press("attack", SPRAY_TICKS)
		return
	for id: StringName in RUNS:
		if p.held.has_trait(id) and p.held.get_trait(id).can_hold():
			if to.length() > RUNS[id][0]:
				i.move = _way(p, to)
			if to.length() < RUNS[id][0] + 0.3 and p.doing == Player.Do.FREE:
				_press("attack", RUNS[id][1])
			return
	var gun := p.held.get_trait(&"GUN") as GUN
	if gun and gun.points():
		if to.length() > SHOOTS_M:
			i.move = _way(p, to)
		elif not foe.is_down() and p.doing == Player.Do.FREE and gun.since() > (0 if gun.auto() else maxi(SHOOTS_TICKS, int(gun.gun["every"]))):
			_press("attack", RUNS[&"SAW"][1] if gun.auto() else 3)
		return
	# throw when that ends it, or when it is worth more than hitting; else walk up and swing
	if to.length() < 5.0 and not foe.is_down() and (fly >= left or fly > (blow.impulse_ns * worse if blow else 0.0) * (1.0 if p.held.hp <= 1 else 1.3)):
		_press("grab")
	elif to.length() > (blow.reach_m if blow else 1.0) * 0.8 + 0.25:
		i.move = _way(p, to)
	elif _t % 6 == 0 and not p.runner.active():
		_press("attack", COCK_TICKS if left > 60.0 and not d.can_be_held_down() else 3)


## Ticks to knock him out with bare hands from here.
func _by_hand(left: float) -> float:
	return left / FIST_RATE


## Ticks to fetch `t` and knock him out with it, the rest by hand once it is worn out.
func _with(t: Prop, p: Player, near: Vector3, left: float) -> float:
	var walk := (t.global_position - p.global_position).slide(Vector3.UP).length() + (t.global_position - near).slide(Vector3.UP).length()
	var ticks := walk / Player.RUN * 60.0 + 15.0 + (t.def.anchor_hold_s * 60.0 if t.is_anchored() else 0.0)
	if &"SAW" in t.def.traits and t.traits.any(func(x: PropTrait) -> bool: return x.can_hold()):
		return ticks + Player.HEAVY_AFTER + left / (SAW.NS[t.def.grip] * HitResolver.HEAD) * SAW.EVERY
	if &"GUN" in t.def.traits and t.traits.any(func(x: PropTrait) -> bool: return x.points()):
		var shot := GUN.worth(t.def.id)
		return ticks + ceilf(left / shot) * maxf(GUN.GUNS[t.def.id]["every"], SHOOTS_TICKS if shot > 60.0 else 0) + _by_hand(maxf(left - shot * (t.get_trait(&"GUN") as GUN).left, 0.0))
	for id: StringName in [&"REAP", &"FIRE", &"SALVO"]:
		if t.has_trait(id) and t.get_trait(id).can_hold():
			return ticks + Player.HEAVY_AFTER + RUNS[id][2] + left / RUNS[id][3]
	var blow := _worth(t.def) * t.strike_bonus()
	if &"SPRAY" in t.def.traits:
		left -= SPRAY.BURST_NS
		ticks += SPRAY_TICKS
	var blows := mini(ceili(left / blow), t.hp)
	ticks += blows * _takes_ticks(t.def)
	left -= blows * blow
	if left > 0.0 and not t.def.breaks_into.is_empty():        # its best part stays in the hand
		var part := PropRegistry.get_def(t.def.breaks_into[0])
		var more := mini(ceili(left / _worth(part)), part.durability_hits)
		ticks += more * _takes_ticks(part)
		left -= more * _worth(part)
	return ticks + _by_hand(maxf(left, 0.0))


## Ticks for one blow with it: the slow ones for the heavy things, the quick ones for FAST.
func _takes_ticks(d: PropDef) -> float:
	if not _ticks.has(d):
		_ticks[d] = _count_ticks(d)
	return _ticks[d]


func _count_ticks(d: PropDef) -> float:
	var a := d.light if d.can_be_held_down() else d.heavy
	var t := AttackLib.for_prop(a, d).total_ticks(true) + COCK_TICKS if a else COCK_TICKS
	return t + (0.0 if d.traits.any(func(id: StringName) -> bool: return id in HOLDS) else AFTER_TICKS)


## Its best blow or its throw, whichever is harder. What does something else when held down has no heavy blow.
func _worth(d: PropDef) -> float:
	if not _worths.has(d):
		_worths[d] = _count_worth(d)
	return _worths[d]


func _count_worth(d: PropDef) -> float:
	var a := d.light if d.can_be_held_down() else d.heavy
	return maxf(AttackLib.for_prop(a, d).impulse_ns if a else 0.0, d.mass_kg * d.throw_speed_ms) * d.bite * HitResolver.HEAD


func _fists_better(p: Player, foe: Opponent, away: float) -> bool:
	var left := foe.max_ns - foe.taken_ns
	var t := _best_thing(p, foe.global_position, left)
	return t == null or away / Player.RUN * 60.0 + _by_hand(left) < _with(t, p, foe.global_position, left)


func _best_thing(p: Player, near: Vector3, left := Opponent.TOUGHNESS_NS) -> Prop:
	var best: Prop = null
	var score := INF
	for n in p.get_tree().get_nodes_in_group("props"):
		var t := n as Prop
		if not t.can_grab() or t.def.grip == Defs.Grip.PUSH or int(_sour.get(t.get_instance_id(), 0)) > _t or t.linear_velocity.length() > 2.0:
			continue
		var s := _with(t, p, near, left)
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
		i.move = _way(p, to)
	if to.length() < 1.15 and p._grab == null:
		_press("grab", 8)
