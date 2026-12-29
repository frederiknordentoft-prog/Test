extends PropTrait
## Hold to spray for up to three seconds: the first of it hits like a slap, and then the jet blinds, drives him
## backwards, and pushes the one holding it back. Nothing comes before the horn is out, and nothing is hit before the
## powder is there. The thing needs a hose or a nozzle (PropKit). What comes out of a nozzle its other trait says: water
## pushes twice as hard and leaves a puddle but nobody goes blind from it, cream goes in his face, air only pushes.

const MAX_S := 3.0
const RANGE_M := 3.2          ## from him to the other one
const PAST_M := 0.35          ## the powder goes this much further than to what it hits
const BLIND_S := 2.5
const BURST_NS := 55.0       ## to one who can still see; with two blows after it he is out
const USED_TO_IT_S := BLIND_S ## what blinds nobody only pushes whoever had it so lately: short presses in a row are worth no more than one
const PUSH_NS := 95.0         ## a second
const WATER_NS := 1100.0      ## until it has him going back at WATER_MS: as good as twice as fast as out of the others, and not so fast that he slips
const WATER_MS := 2.2
const BLAST_KG := 8.0          ## out of a bottle this heavy the air comes so hard
const STANDS_S := 0.35         ## that he keeps his feet no longer than this in it
const TOPPLES_MS := 2.6        ## and over he goes, backwards
const AIM_TICKS := 8          ## before anything comes out of a nozzle
const POOL_AFTER_S := 0.4
const POOL := {"life": 20.0}
const COLORS := {Out.POWDER: Color(0.9, 0.9, 0.88), Out.WATER: Color(0.5, 0.72, 0.9), Out.CREAM: Color(1.0, 0.97, 0.88), Out.AIR: Color(0.86, 0.9, 0.93)}
enum Out { POWDER, WATER, CREAM, AIR }
var left := MAX_S
var _puff := 0
var _t := 0.0                 ## how long it has come
var _aim := 0
var _idle := 9                ## ticks since it was last held
var _soaked := {}             ## instance id of whoever has had the first of it -> seconds until it hits him again, when it blinds nobody
var _leant := {}              ## and of whoever has stood against a blast -> how long, s
var _jet: CPUParticles3D      ## out of the nozzle


func _out() -> Out:
	if prop.has_trait(&"WET"):
		return Out.WATER
	if prop.has_trait(&"BLIND"):
		return Out.CREAM
	return Out.POWDER if prop.hose else Out.AIR


func runs_s() -> float:
	return maxf(left, 0.0) if prop.hose or prop.nozzle else -1.0


func can_hold() -> bool:
	return left > 0.0 and (prop.hose != null or prop.nozzle != null)


## Whether the first of it would hit him, or he has just had it.
func stings(a: Actor) -> bool:
	return a.blind_s <= 0.0 if _out() == Out.POWDER or _out() == Out.CREAM else not _soaked.has(a.get_instance_id())


func _ready_to_go() -> bool:
	if prop.hose:
		return prop.hose.is_out()
	_aim = _aim + 1 if _idle <= 2 else 0
	_idle = 0
	return _aim >= AIM_TICKS


func tick(delta: float) -> void:
	_idle += 1
	for id: int in _soaked.keys():
		_soaked[id] -= delta
		if _soaked[id] <= 0.0:
			_soaked.erase(id)
			_leant.erase(id)
	if _jet and _idle > 2:
		_jet.emitting = false


func hold(by: Actor, delta: float) -> bool:
	if left <= 0.0:
		return false
	if not _ready_to_go():
		_t = 0.0
		_puff = 0
		return true
	left -= delta
	_t += delta
	var dir := by.facing()
	var mouth := prop.mouth()
	var out := _out()
	var blinds := out == Out.POWDER or out == Out.CREAM
	by.push_back(-dir * 1.1)
	if _puff % 9 == 0:
		if out == Out.POWDER:
			Cloud.jet(room(), mouth.origin, mouth.basis.y, RANGE_M)
		fired(mouth.origin)
	_puff += 1
	var ahead := (mouth.origin - by.global_position).dot(dir)
	var before_him: Array[Actor] = []
	var near := RANGE_M
	for n in by.get_tree().get_nodes_in_group("actors"):
		var a := n as Actor
		if a != by and not a.is_down() and _before(by, dir, a):
			before_him.append(a)
			near = minf(near, _off(by, a))
	var reach := maxf(near - ahead, 0.1) + PAST_M
	var there := ahead + Hose.front(_t, reach)
	if prop.hose:
		prop.hose.blow(reach)
	else:
		_blow(mouth.origin, by.global_position + dir * (near + 0.2) + Vector3.UP * 1.35)
	if out == Out.WATER and _t >= POOL_AFTER_S and _t - delta < POOL_AFTER_S:
		FloorPatch.lay(room(), FloorPatch.Kind.WATER, by.global_position + dir * minf(near, RANGE_M * 0.8), 0.9, POOL.merged({"by": by, "prop_id": prop.def.id}))
	for a in before_him:
		if _off(by, a) > there:
			continue
		if stings(a):
			_burst(by, a, dir)
		_soaked[a.get_instance_id()] = USED_TO_IT_S
		if blinds:
			a.blind_for(BLIND_S)
		var more := out == Out.WATER and a.freeze_ticks == 0 and a.velocity.dot(dir) < WATER_MS
		a.shove(dir * (WATER_NS if more else PUSH_NS) * delta)
		if out == Out.AIR and prop.def.mass_kg >= BLAST_KG and a.freeze_ticks == 0:
			_leant[a.get_instance_id()] = float(_leant.get(a.get_instance_id(), 0.0)) + delta
			if _leant[a.get_instance_id()] > STANDS_S:
				_leant.erase(a.get_instance_id())
				a.trip(dir * TOPPLES_MS)
	for n in by.get_tree().get_nodes_in_group("props"):
		var p := n as Prop
		if p != prop and not p.freeze and _before(by, dir, p) and _off(by, p) < there:
			p.apply_central_impulse(dir * (80.0 if out == Out.WATER else 40.0) * delta)
	return true


func _off(by: Actor, what: Node3D) -> float:
	return (what.global_position - by.global_position).slide(Vector3.UP).length()


func _before(by: Actor, dir: Vector3, what: Node3D) -> bool:
	return _off(by, what) < RANGE_M and dir.dot((what.global_position - by.global_position).slide(Vector3.UP).normalized()) > 0.85


func _burst(by: Actor, a: Actor, dir: Vector3) -> void:
	var e := HitEvent.new()
	e.attacker = by
	e.victim = a
	e.prop = prop
	e.jet = true
	e.bone = &"UpperChest"
	e.point = a.global_position + Vector3.UP * 1.4 - dir * 0.15
	e.direction = dir
	e.impulse_ns = BURST_NS
	Events.hit_landed.emit(e)
	if _out() == Out.POWDER or _out() == Out.CREAM:
		ImpactFx.face_dirt(a, Defs.Mat.PAPER)


## A jet from the nozzle to `to`, where it stops.
func _blow(from: Vector3, to: Vector3) -> void:
	if _jet == null:
		_jet = ImpactFx.jet(prop, 0.0, COLORS[_out()])
		if _jet == null:
			return
		_jet.top_level = true
		_jet.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF      # or the first of it leaves from where it was made
	var y := (to - from).normalized()
	var x := y.cross(Vector3.UP).normalized()
	_jet.global_transform = Transform3D(Basis(x, y, x.cross(y)), from)
	_jet.damping_min = Hose.SPEED * Hose.SPEED / (2.0 * from.distance_to(to))
	_jet.damping_max = _jet.damping_min * 1.15
	_jet.emitting = true
