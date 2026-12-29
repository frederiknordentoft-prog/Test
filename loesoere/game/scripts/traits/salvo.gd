extends PropTrait
## Fireworks. A blow, given or taken, a throw, or the button held down lights the fuse; it sputters for 0.8 s and then sends its balls up and
## out to all sides for three and a half. As long as he holds the button down they go where he points. Then it is a cardboard box.

const FUSE_S := 0.8
const BALLS := 14
const EVERY := 15                  ## ticks from one to the next
const HARD_NS := 45.0
const BUMP_NS := 20.0
const SPEED := 9.0
const POINTED_MS := 12.0
const LIVES := Vector2i(24, 40)    ## ticks: they burst in the air,
const LIVES_POINTED := 50
const TURN := 2.399                ## radians from one to the next: no two go the same way
const UP_DEG: Array[float] = [6.0, 34.0, 16.0, 58.0, 0.0, 26.0]
const ASIDE_DEG := 5.0
const HIGH_M := 1.1
const FAR_M := 5.0
const FOE_M := 7.0
const CONE := 0.9
const AT_ONCE := 5                 ## of those that are left, when it goes to pieces with the fuse lit
var lit := false
var left := BALLS
var _t := 0
var _pointed := 0
var _hand: Actor
var _sparks: CPUParticles3D


func runs_s() -> float:
	return left * EVERY / 60.0


func can_hold() -> bool:
	return left > 0


func on_hit(e: HitEvent, _victim: Actor, _thrown: bool) -> void:
	_light(e.attacker)


func on_struck(e: HitEvent) -> bool:
	if e.impulse_ns >= HARD_NS:
		_light(e.attacker)
	return false


func on_launched(v: Vector3) -> void:
	super(v)
	if v.length() > 3.0:
		_light(prop.instigator)


func on_ground_hit(_point: Vector3, impulse: float) -> void:
	if impulse > BUMP_NS and prop.instigator:
		_light(prop.instigator)


func hold(by: Actor, _delta: float) -> bool:
	if left <= 0:
		return false
	_light(by)
	_pointed = 2
	_hand = by
	return true


func _light(who: Node3D) -> void:
	if lit or left <= 0:
		return
	lit = true
	if who:
		prop.instigator = who
	_sparks = ImpactFx.valve(prop, prop.nozzle.position)
	if _sparks:
		_sparks.amount = 20
		_sparks.scale_amount_min = 0.02
		_sparks.scale_amount_max = 0.06
	Events.lit.emit(prop.global_position)


func tick(_delta: float) -> void:
	_pointed -= 1
	if not lit or left <= 0:
		return
	_t += 1
	if _t >= roundi(FUSE_S * 60.0) and (_t - roundi(FUSE_S * 60.0)) % EVERY == 0:
		_send(_pointed > 0 and prop.holder == _hand)
		if left <= 0 and _sparks:
			_sparks.emitting = false


func _send(pointed: bool) -> void:
	left -= 1
	var n := BALLS - left
	var from := prop.mouth().origin
	var way := Vector3.FORWARD.rotated(Vector3.UP, n * TURN)
	way = (way + Vector3.UP * tan(deg_to_rad(UP_DEG[n % UP_DEG.size()]))).normalized() * SPEED
	var who: Variant = prop.holder if prop.holder else prop.instigator
	if pointed:
		var to := _points(_hand)
		var flat := (to - from).slide(Vector3.UP).rotated(Vector3.UP, deg_to_rad((n % 3 - 1) * ASIDE_DEG))
		var s := maxf(flat.length(), 0.5) / POINTED_MS
		way = flat.normalized() * POINTED_MS + Vector3.UP * clampf((to.y - from.y) / s + Cracker.FALLS * s * 0.5, -6.0, 6.0)
		_hand.push_back(-_hand.facing() * 0.8)
	from.y = maxf(from.y, 0.15)
	Cracker.fire(room(), from, way, who if is_instance_valid(who) else null, prop, LIVES_POINTED if pointed else LIVES.x + n * 7 % (LIVES.y - LIVES.x), n)
	fired(from)


## Him he points at, the thing or the shelf, or else whoever is ahead, or straight on.
func _points(by: Actor) -> Vector3:
	var i := (by as Player).intent if by is Player else null
	var him: Actor = i.who if i and is_instance_valid(i.who) and not i.who.dead else null
	if him == null and not (i and (is_instance_valid(i.on) or is_instance_valid(i.stands))):
		for a in around(by.global_position, FOE_M, [by]):
			if (a.body_at() - by.global_position).slide(Vector3.UP).normalized().dot(by.facing()) > CONE:
				him = a
				break
	if him:
		return him.body_at() + Vector3.UP * (0.3 if him.is_down() else HIGH_M)
	if i and is_instance_valid(i.on):
		return i.on.global_position
	if i and is_instance_valid(i.stands):
		return i.at
	return by.global_position + by.facing() * FAR_M + Vector3.UP * HIGH_M


## With the fuse lit some of what is left goes at once.
func on_break(_at: Vector3, _v: Vector3) -> void:
	for i in mini(left, AT_ONCE) if lit else 0:
		_send(false)
