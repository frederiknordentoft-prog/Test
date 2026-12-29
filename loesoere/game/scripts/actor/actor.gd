class_name Actor
extends CharacterBody3D
## What the player and the opponents have in common: a body, an attack in progress, a thing in the hands, and what a
## blow does to them.

const FALL_G := 9.8
## From where the held thing gets to in the swing to the reach that puts it against a body, m.
const BITE := -0.15
const SOLE_Y := 0.8            ## how high a kick lands, m
const SOLE_R := 0.07
const LEG_M := 1.04            ## from the kicker to his sole on a straight leg, m
const TEMPLE := Vector3(0.0, 0.14, 0.02)   ## the middle of a head, from its joint, high enough to come in over his fists, m
const COVER_OUT := 0.03 ## the knuckles this far outside what they are stopped by, m
const FIST_OUT := 0.11         ## and how far out from there the knuckles are when they touch it, m
const FIST_ON := 0.3              ## how much of what it drives his head it goes on in the tick after it landed,
const FIST_SLOWS := 0.7           ## and of that in each one after
const FIST_BACK := 5           ## ticks until the arm is the clip's own again
const ARMS_M := 0.95           ## two on their feet keep this far apart, from the middle of the one to the middle of the other: any nearer and they are one lump
const PAST_M := 0.45           ## and who goes this far to the side of him goes past
const SEEN_M := Vector2(1.25, 2.2)  ## a man in a fight fills so much of the picture: to the side, and up it, measured along the floor, m
const LIES_LOWER_M := 0.62       ## who lies there is so much further down in it
const NEAR_BY_M := 3.5           ## who is further off than this from the one he strikes is not in the way,
const LET_BE := 0.25             ## and so little of somebody hidden does not matter
const WORTH_IT := 0.2            ## rather that than go another way, for each radian
const COVERED := 0.6             ## behind a counter he is worse hidden than behind a man
const FEET_M := 0.2              ## it is his feet a counter hides, so high up, m
const COVER_M := 3.0             ## what hides him is no further off than this on the way to the camera
const WAYS := 12                 ## so many ways in he looks at
const PULLS_UP := 20.0         ## how hard he brakes for him, m/s per m
const SOFT := 0.75              ## a thing that neither hurts nor moves him more than this gives way when it lands
const CARRIES_MS := Vector2(2.4, 3.2) ## he is taken on this fast after what he swung, when it lands on somebody: a light thing, and one of CARRIES_KG and up
const CARRIES_KG := 3.0
const CLOSE_M := 0.88          ## nearer than this he is up against him already, and stays where he is
const FLAT_ON_S := 0.02        ## what is thrown lands this long after it could have been there

var body: ActorBody
var runner := AttackRunner.new()
var sweep := HitSweep.new()
var held: Prop
var main_left := false
var yaw := 0.0
var max_ns := 220.0
var taken_ns := 0.0
var dead := false
var freeze_ticks := 0             ## he is held where he is so long: by what he turned aside, or his thing in a wall. Never by a blow
var _due := 0                     ## the tick the blow that has landed on him begins to move him
var blind_s := 0.0
var stun_s := 0.0
var pin_s := 0.0
var root_s := 0.0                ## his legs are tied: he stays where he is
var slow_s := 0.0                ## something sticks to him: half as fast
var shock_s := 0.0               ## current in him: he shakes and can do nothing
var hood: Prop                   ## what sits down over his head, see Attached
var look_s := 0.0                ## something over there has his attention
var look_to := Vector3.ZERO
var wears_s := INF               ## no longer than this does anything sit on him, s

var _pending: HitEvent
var _reaction := Defs.Reaction.FLINCH
var _shove := Vector3.ZERO
var _push := Vector3.ZERO
var _prev_prop := Transform3D.IDENTITY
var _prev_hand := Vector3.INF
var _fist_on := Vector3.ZERO      ## where a fist that has landed goes on to in the next tick, m
var _last_hand := Vector3.ZERO


func _ready() -> void:
	add_to_group("actors")
	collision_layer = Layers.ACTOR
	collision_mask = Layers.WORLD | Layers.ACTOR
	floor_snap_length = 0.3
	var cs := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.25
	cap.height = 1.7
	cs.shape = cap
	cs.position.y = 0.85
	add_child(cs)
	yaw = rotation.y
	body = ActorBody.new()
	add_child(body)
	Events.hit_landed.connect(_on_hit_landed)
	Events.prop_state_changed.connect(func(p: Node3D, _from: Defs.PropState, to: Defs.PropState) -> void:
		if to == Defs.PropState.BROKEN and (body.prop == p or body.spare == p):
			comes_apart(p as Prop))


func facing() -> Vector3:
	return Vector3(sin(yaw), 0.0, cos(yaw))


func face(dir: Vector3, amount := 1.0) -> void:
	if dir.length_squared() > 0.001:
		yaw = lerp_angle(yaw, atan2(dir.x, dir.z), amount)
		rotation.y = yaw


## Where on the floor plan the body is: a body that lies down is not where the actor stands.
func body_at() -> Vector3:
	return global_position


func can_be_hit() -> bool:
	return not dead


func is_down() -> bool:
	return dead


func is_physical() -> bool:
	return false


## Where the head is now.
func head() -> Transform3D:
	return body.bone_world(&"Head")


func bone_at(point: Vector3) -> StringName:
	return &"Head" if point.y > 1.5 else (&"UpperChest" if point.y > 1.05 else (&"Hips" if point.y > 0.75 else &"LeftLowerLeg"))


# --- attacking -------------------------------------------------------------------------------------------------------

func begin_attack(base: AttackDef, heavy := false, from_tick := 0) -> void:
	var d := AttackLib.for_prop(base, held.def) if held and not base.id in [&"kick"] else base
	runner.start(d, heavy, mini(from_tick, maxi(d.windup - 3, 0)))
	if d.impulse_ns > 0.0 and held and base.id != &"kick":
		var clip := ClipLibrary.get_clip(String(d.clip), main_left)
		if d.clip_short and held.front(clip.prop(d.clip_contact_s), main_left) < AttackDef.SHORT_M:
			d = d.duplicate() as AttackDef
			d.clip = d.clip_short
			runner.def = d
			clip = ClipLibrary.get_clip(String(d.clip), main_left)
		if clip.has_prop():
			runner.reach = minf(d.reach_m, held.front(clip.prop(d.clip_contact_s), main_left) + BITE)
	sweep.reset()
	_prev_hand = Vector3.INF
	body.play(String(d.clip), runner.clip_time(), false, 4)


## From straight below or above him on the screen (the camera looks along -Z) the attacker's own back hides what he hits.
## He steps out to one side (`hand` 1: his left, -1: his right) until the line between them runs `deg` across it, or as far
## round as he gets with `far` metres to go and `end` metres left to him when he is there. Reaching him comes first.
func _beside_the_view(to: Vector3, deg: float, end: float, far: float, hand: float) -> Vector3:
	var off := (Vector3.BACK if to.z > 0.0 else Vector3.FORWARD).signed_angle_to(to, Vector3.UP) * -hand
	var least := deg_to_rad(deg)
	if absf(off) >= least or to.length() < 0.1:
		return to.normalized()
	var most := acos(clampf((to.length_squared() + end * end - far * far) / (2.0 * to.length() * end), -1.0, 1.0))
	return to.normalized().rotated(Vector3.UP, minf(minf(least - off, least), most) * -hand)


## The way he goes in on `target` so that the camera sees him clear of all the rest too, also of who lies there: `straight` when
## nobody is near it, else the best way he can get to with `far` metres to go and `end` metres left to him when he is there.
func _clear_of_the_rest(to: Vector3, straight: Vector3, end: float, far: float, target: Actor) -> Vector3:
	var rest: Array[Vector3] = []
	for n in get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a != self and a != target and not (a is Opponent and (a as Opponent).carrier) and (a.seen_at() - target.global_position).slide(Vector3.UP).length() < NEAR_BY_M:
			rest.append(a.seen_at())
	var hidden := func(dir: Vector3) -> float:
		var at := global_position + to - dir * end
		return rest.reduce(func(sum: float, a: Vector3) -> float: return sum + _hides(at, a), COVERED if _covered(at + Vector3.UP * FEET_M) else 0.0)
	var least: float = hidden.call(straight)
	if rest.is_empty() or least < LET_BE or to.length() < 0.1:
		return straight
	var best := straight
	var most := acos(clampf((to.length_squared() + end * end - far * far) / (2.0 * to.length() * end), -1.0, 1.0))
	least += _hides(-straight * end, Vector3.ZERO)
	for i in WAYS + 1:
		var dir := to.normalized().rotated(Vector3.UP, lerpf(-most, most, i / float(WAYS)))
		var cost: float = hidden.call(dir) + _hides(-dir * end, Vector3.ZERO) + absf(dir.signed_angle_to(straight, Vector3.UP)) * WORTH_IT
		if cost < least and not test_move(global_transform, to - dir * end):
			least = cost
			best = dir
	return best


## How much of a man at one place the camera sees on top of a man at the other, 0..1.
static func _hides(a: Vector3, b: Vector3) -> float:
	return maxf(1.0 - absf(a.x - b.x) / SEEN_M.x, 0.0) * maxf(1.0 - absf(a.z - b.z) / SEEN_M.y, 0.0)


## Where he is in the picture. Who lies there is as far down in it as one on his feet who stands so much nearer to the camera.
func seen_at() -> Vector3:
	return body_at() + (Vector3.BACK * LIES_LOWER_M if is_down() else Vector3.ZERO)


## Whether something that stands there for good hides `at` from the camera.
func _covered(at: Vector3) -> bool:
	var a := deg_to_rad(CameraRig.PITCH)
	return not get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(at, at + Vector3(0.0, sin(a), cos(a)) * COVER_M, Layers.WORLD)).is_empty()


var arms_m := ARMS_M              ## what he holds down can take him in closer than that

## Of a speed, what does not take him in where `a` stands. A blow lands from where it is struck.
func keeps_off(v: Vector3, a: Actor) -> Vector3:
	var to := (a.global_position - global_position).slide(Vector3.UP)
	var flat := v.slide(Vector3.UP)
	if a.is_down() or to.length() < 0.01 or flat.dot(to) <= 0.0 or to.cross(flat).length() > PAST_M * flat.length():      # not by its direction: a speed can be too small to have one
		return v
	var least := minf(ARMS_M, _stands()) if runner.active() and runner.def.impulse_ns > 0.0 else arms_m
	var way := to.normalized()
	return v - way * maxf(v.dot(way) - maxf(to.length() - least, 0.0) * (60.0 if runner.active() else PULLS_UP), 0.0)


## How far from him the current blow is struck, m. With something short he has to come closer.
func _stands() -> float:
	var d := runner.def
	if d.stand_m > 0.0:
		return minf(d.stand_m, runner.reach + 0.1) if held else d.stand_m
	return maxf(minf(d.reach_m * 0.78, runner.reach), 0.62) + 0.1


func _tell_body() -> void:
	body.until_contact = maxi(runner.def.contact_tick() - runner.tick, 0) if runner.active() else 0
	body.ahead = runner.glide_left()
	var kicks := runner.active() and runner.def.id == &"kick"
	body.planter.kicker = 1 if kicks else -1
	body.planter.right_first = runner.active() and body.main_left and not "one" in runner.def.clip
	body.planter.storms = runner.active() and runner.def.glide_m > 0.0
	body.planter.sinks = runner.def.stretch_m if runner.active() else 0.22
	body.planter.wall = foot_room(facing()) if kicks and runner.tick >= runner.def.windup else INF


## How far it is along `dir` to what a kick will meet, m. INF when nothing is there.
func foot_room(dir: Vector3) -> float:
	var q := PhysicsShapeQueryParameters3D.new()
	var ball := SphereShape3D.new()
	ball.radius = SOLE_R
	q.shape = ball
	q.transform.origin = global_position + Vector3.UP * SOLE_Y
	q.motion = dir * (LEG_M + 0.3)
	q.collision_mask = Layers.WORLD | Layers.PROPS | Layers.RAGDOLL
	var way := get_world_3d().direct_space_state.cast_motion(q)
	return INF if way.is_empty() or way[0] >= 1.0 else way[0] * (LEG_M + 0.3) + SOLE_R


## Which part of the body carries the current attack when nothing is held.
func _striking_bone() -> StringName:
	if runner.def.id == &"kick":
		return &"RightFoot"
	return &"LeftHand" if (runner.def.id == &"jab") != body.main_left else &"RightHand"


## After the pose is worked out: sweep, and land the hit on exactly the contact tick.
func strike() -> void:
	var uses_prop := held != null and runner.active() and runner.def.id != &"kick"
	var hand := body.bone_world(_striking_bone()).origin if runner.active() and not uses_prop else Vector3.INF
	if runner.tick == runner.def.windup + 1 if runner.active() else false:
		Events.swing_started.emit(self, runner.heavy)
	if uses_prop and runner.def.impulse_ns > 0.0 and runner.tick > runner.def.windup - PropTrait.EARLY and runner.tick <= runner.def.contact_tick():
		for t: PropTrait in held.traits.duplicate():
			t.on_swing(self, runner.heavy)
	if runner.swinging() and runner.def.impulse_ns > 0.0:
		if uses_prop:
			sweep.sweep_prop(get_world_3d(), held, _prev_prop, body.prop_world, self)
		else:
			sweep.sweep_ball(get_world_3d(), hand if _prev_hand == Vector3.INF else _prev_hand, hand, 0.17 if runner.def.id == &"kick" else 0.13, self)
	_prev_hand = hand
	var swung := global_basis.inverse() * (body.prop_world * held.center_of_mass - _prev_prop * held.center_of_mass) if held else Vector3.ZERO
	if held:
		_prev_prop = body.prop_world
	if runner.at_contact() and runner.def.impulse_ns > 0.0:
		var n := HitResolver.resolve(self, runner.def, held if uses_prop else null, sweep, facing(), runner.heavy)
		runner.connected = n > 0 or runner.stopped or sweep.drag > 0
		if not runner.active():
			return                      # what he struck with came back at him, or he was struck himself in the same moment
		var full := maxi(runner.def.hitstop, 1)
		if n == 0 and sweep.drag > 0 and not runner.stopped:
			runner.drags_for(sweep.drag)
		if uses_prop and held and maxf(held.def.bite, held.def.shove) < SOFT:
			runner.is_soft(maxf(held.def.bite, held.def.shove))
		on_contact(n)
		if uses_prop and held and runner.connected and not runner.stopped and runner.def.hitstop > 0:
			if n > 0 and runner.def.glide_m <= 0.0 and root_s <= 0.0 and _way_on() > CLOSE_M:
				runner.carries = facing() * lerpf(CARRIES_MS.x, CARRIES_MS.y, minf(held.mass / CARRIES_KG, 1.0)) / 60.0
			var clip := ClipLibrary.get_clip(body.action, main_left)
			if clip.has_prop():
				runner.follows = FollowThrough.new(clip, held, main_left, runner.def, swung, 1.0 - runner.def.hitstop / float(full), runner.def.total_ticks(true) - runner.def.contact_tick())
		if uses_prop and held:
			for t: PropTrait in held.traits.duplicate():
				t.on_contact(self, n, runner.heavy)

## Where a blow from `by` meets something he holds up before him. INF: it meets him.
func cover(_by: Actor) -> Vector3:
	return Vector3.INF


## How far out from the middle of him that is, m.
func cover_m(by: Actor) -> float:
	var at := cover(by)
	return (at - body_at()).slide(Vector3.UP).length() if at.is_finite() else 0.0


## The fist goes for the side of his head it comes from, and on to where that is when it lands.
## Out of reach it goes where the clip has it.
func _aim_fist(at: Actor) -> void:
	var d := runner.def
	if runner.swinging():
		var to := (at.global_position - global_position).slide(Vector3.UP) if at else Vector3.INF
		body.fist = 0.0
		var cover_at := at.cover(self) if at else Vector3.INF
		if at == null or to.length() - 0.22 - at.cover_m(self) > runner.reach or not at.can_be_hit():
			return
		var from := -to.normalized().rotated(Vector3.UP, deg_to_rad(d.hook_deg))
		body.fist_left = _striking_bone() == &"LeftHand"
		body.fist_to = _fist_goes_for(at) + d.drives(to.normalized()) * d.drives_m + Vector3.DOWN * d.sinks_m + from * FIST_OUT
		if cover_at.is_finite():
			body.fist_to = cover_at - to.normalized() * COVER_OUT
		body.fist = (runner.tick - d.windup) / float(d.swing)
		_fist_on = d.drives(to.normalized()) * d.drives_m * FIST_ON
	else:
		_fist_goes_on()


func _fist_goes_for(a: Actor) -> Vector3:
	return a.head() * TEMPLE


## It has landed.
func _fist_goes_on() -> void:
	if runner.frozen() and body.fist > 0.0:
		# it stays against what it struck, that goes away from under it, slower and slower
		body.fist_to += _fist_on
		_fist_on *= FIST_SLOWS
	elif runner.recovery_tick() > 0 and body.fist > 0.0:
		# the arm goes back into the clip from where it struck
		body.fist = 0.0
		body.transition(FIST_BACK)


func on_contact(_hits: int) -> void: pass


## What he holds leaves his hands along `dir`, to be `aim_y` up when it has gone `dist` metres. False when it sent off
## something else and he keeps it. `right_at`: the way to something so near that it goes straight there.
func throw_held(dir: Vector3, dist: float, aim_y: float, right_at := Vector3.ZERO) -> bool:
	var p := held
	held = null
	body.prop = null
	body.transition(6)
	var speed := p.def.throw_speed_ms * runner.power
	var t := dist / speed
	var up := clampf((aim_y - p.global_position.y) / t + 0.5 * FALL_G * t, -6.0, speed * 0.6)
	var v := dir * speed + Vector3.UP * up if right_at == Vector3.ZERO else right_at * speed
	var round := runner.def.spin.y * (-1.0 if main_left else 1.0)
	if round != 0.0:
		# it turns so fast that it comes flat on when it gets there, not end first; too close for that it turns as it will
		var there := t + FLAT_ON_S
		var left := fposmod(PI * 0.5 - (-dir).signed_angle_to(p.global_basis.y.slide(Vector3.UP), Vector3.UP) * signf(round), PI)
		var flat := (left + PI * maxf(roundf((absf(round) * there - left) / PI), 0.0)) / there
		if flat < absf(round) * 2.0:
			round = signf(round) * flat
	var spin := Vector3.UP.cross(dir) * runner.def.spin.x + Vector3.UP * round
	for tr in p.traits:
		if tr.launches(self, v, spin):
			held = p
			body.prop = p
			return false
	p.let_go(v, spin, true)
	p.instigator = self
	Events.prop_thrown.emit(p, self)
	return true


# --- being hit -------------------------------------------------------------------------------------------------------

func _on_hit_landed(e: HitEvent) -> void:
	if e.victim != self or not can_be_hit():
		return
	var r := reaction_for(e.blow_ns())
	var due := Engine.get_physics_frames() + maxi(e.delay, 1)
	_due = due if _pending == null else mini(_due, due)
	if _pending == null or r >= _reaction:
		_reaction = r
	_pending = e
	taken_ns += costs(e)
	on_struck(e)


## What a blow takes out of him, N·s.
func costs(e: HitEvent) -> float:
	return e.harm_ns()


## The blow behind it when it came with bare hands or feet, else null.
static func fist_of(e: HitEvent) -> AttackDef:
	var by := e.attacker as Actor
	return by.runner.def if by and by.runner.active() and e.prop == null and not e.blast else null


static func reaction_for(ns: float) -> Defs.Reaction:
	if ns < 40.0:
		return Defs.Reaction.FLINCH
	return Defs.Reaction.STUMBLE if ns <= 90.0 else Defs.Reaction.KNOCKDOWN


## Traits can make a blow worse than its weight says.
func escalate(r: Defs.Reaction) -> void:
	_reaction = maxi(_reaction, r) as Defs.Reaction


## Called every tick. True while the actor is held still. The tick after a blow has landed on him it has him.
func tick_freeze() -> bool:
	if _pending and Engine.get_physics_frames() >= _due:
		var e := _pending
		_pending = null
		react(e, _reaction)
		_reaction = Defs.Reaction.FLINCH
		return false
	if freeze_ticks <= 0:
		return false
	freeze_ticks -= 1
	return true


## How far off the nearest of those he has just struck stands, m.
func _way_on() -> float:
	var m := INF
	for who: Variant in sweep.found:
		if who is Actor:
			m = minf(m, ((who as Actor).body_at() - global_position).slide(Vector3.UP).length())
	return m


## A blow has landed on him and does not move him until the next tick.
func is_struck() -> bool:
	return _pending != null


func on_struck(_e: HitEvent) -> void: pass
func react(_e: HitEvent, _r: Defs.Reaction) -> void: pass


## The other one read the blow and turned it aside.
func parried(_by: Actor) -> void:
	runner.stop()


func blind_for(s: float) -> void:
	blind_s = maxf(blind_s, s)


## So much of his speed he has.
func pace() -> float:
	if root_s > 0.0 or shock_s > 0.0:
		return 0.0
	return 0.5 if slow_s > 0.0 else 1.0


## Where a bone is now, seen from outside: of a physical body where the body is.
func bone_now(bone: StringName) -> Transform3D:
	return body.bone_world(bone)


func root_for(s: float) -> void:
	root_s = maxf(root_s, s)


func slow_for(s: float) -> void:
	slow_s = maxf(slow_s, s)


func shock_for(s: float) -> void:
	shock_s = maxf(shock_s, s)
	ImpactFx.sparks(self, Vector3.UP * 0.9, 0.45, false, s)


## Something loud or shiny over there: he looks at it and forgets the rest.
func distract(at: Vector3, s: float) -> void:
	look_to = at
	look_s = maxf(look_s, s)


## His feet go out from under him while he runs along `v`.
func slip(_v: Vector3) -> void: pass
## And here they are caught while the rest of him goes on.
func trip(_v: Vector3) -> void: pass


## Ouch: whatever he has he lets go of, and away from there.
func hop_from(_at: Vector3) -> void:
	drop_item()


func stun_for(s: float) -> void:
	stun_s = maxf(stun_s, s)


func pin_for(s: float) -> void:
	pin_s = maxf(pin_s, s)


func interrupt() -> void:
	runner.stop()


## What he had is somebody else's now, or sits on somebody.
func lose_item() -> void:
	held = null
	body.prop = null
	body.transition(6)


## What he has hold of, or is just getting hold of, has gone to pieces and is gone after this tick.
func comes_apart(p: Prop) -> void:
	if held == p:
		lose_item()
	else:
		body.prop = null
		body.transition(6)


func drop_item() -> void:
	if held:
		var p := held
		held = null
		body.prop = null
		body.transition(6)
		p.let_go(facing() * 1.0 + Vector3.UP * 1.0, Vector3(1, 2, 0))


## A steady push from a jet, N·s this tick.
func shove(impulse: Vector3) -> void:
	_shove += impulse / 75.0


## Pushed back by one's own doing (spraying), as a speed.
func push_back(v: Vector3) -> void:
	_push = v


func _tick_status(delta: float) -> void:
	blind_s = maxf(blind_s - delta, 0.0)
	stun_s = maxf(stun_s - delta, 0.0)
	pin_s = maxf(pin_s - delta, 0.0)
	root_s = maxf(root_s - delta, 0.0)
	slow_s = maxf(slow_s - delta, 0.0)
	shock_s = maxf(shock_s - delta, 0.0)
	look_s = maxf(look_s - delta, 0.0)
	_shove = _shove.move_toward(Vector3.ZERO, 4.0 * delta)
