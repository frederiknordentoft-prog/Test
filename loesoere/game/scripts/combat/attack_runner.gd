class_name AttackRunner
extends RefCounted
## Counts the ticks of one attack. Knows nothing about bodies, things or sounds.

var def: AttackDef
var tick := 0
var connected := false
var heavy := false
var glide := Vector3.ZERO      ## how far the attack carries the attacker, spread over windup and swing
var reach := 0.0               ## def.reach_m, or less when the thing in the hands is shorter than that
var power := 1.0               ## how much harder than usual, for having held it back
var sends := Vector3.ZERO      ## the way it sends whom it hits; zero: the way the attacker then stands to him
var stopped := false           ## by a rack
var _from := 0


func start(d: AttackDef, is_heavy := false, from_tick := 0) -> void:
	def = d
	tick = from_tick
	connected = false
	heavy = is_heavy
	glide = Vector3.ZERO
	sends = Vector3.ZERO
	power = 1.0
	stopped = false
	reach = d.reach_m
	_from = from_tick


## Held back and now let go: from here on, so much harder, and carried so far.
func let_fly(times: float, more_drag: int, way: Vector3) -> void:
	power = times
	def = def.duplicate() as AttackDef
	def.impulse_ns *= times
	if def.hitstop > 0:
		def.hitstop += more_drag
	glide = way
	_from = tick


## It has met something it cannot go through, at `time` in the clip: it lands here and now, and reaches nobody beyond.
func stop_here(time: float, ticks: int) -> void:
	def = def.duplicate() as AttackDef
	def.hitstop = ticks
	def.drags = false
	def.swing = tick - def.windup
	def.clip_contact_s = time
	reach = -1.0
	stopped = true


## What gives way when it lands does not hold on to him for long.
func is_soft(bite: float) -> void:
	drags_for(maxi(roundi(def.hitstop * bite) - 1, mini(def.hitstop, 1)))


## It has landed on something that does not have the weight of a man.
func drags_for(ticks: int) -> void:
	def = def.duplicate() as AttackDef
	def.hitstop = ticks


func stop() -> void:
	def = null


func active() -> bool:
	return def != null


## One tick on. False when the attack is over.
func advance() -> bool:
	if def == null:
		return false
	tick += 1
	if tick > def.total_ticks(connected):
		def = null
		return false
	return true


func swinging() -> bool:
	return def != null and tick > def.windup and tick <= def.contact_tick()


func at_contact() -> bool:
	return def != null and tick == def.contact_tick()


## It has landed and drags through him or through a thing, or a rack has stopped it.
func frozen() -> bool:
	return def != null and connected and tick > def.contact_tick() and tick <= def.contact_tick() + def.hitstop


## Ticks into the recovery, or -1 before it.
func recovery_tick() -> int:
	if def == null:
		return -1
	return maxi(tick - def.contact_tick() - (def.hitstop if connected else 0), -1)


func can_cancel() -> bool:
	return def == null or recovery_tick() >= def.cancel_after


func can_chain() -> bool:
	return def == null or recovery_tick() >= maxi(roundi(def.recovery * 0.55), 3)


func clip_time() -> float:
	return def.clip_time(tick, connected) if def else 0.0


## This tick's share of the glide, m. What is left of it when it lands takes him on against the one he struck.
func glide_step() -> Vector3:
	if def == null or tick < 1:
		return Vector3.ZERO
	if tick > def.contact_tick():
		if not frozen() or stopped:
			return Vector3.ZERO
		return glide * (1.0 - _eased(def.contact_tick() - 1)) / (1.0 - _eased(_from)) * AttackDef.DRAG.y * (1.0 - (tick - def.contact_tick()) / (def.hitstop + 1.0))
	return glide * (_eased(tick) - _eased(tick - 1)) / (1.0 - _eased(_from))


## What is left of it after this tick, m.
func glide_left() -> Vector3:
	return glide * (1.0 - _eased(tick)) / (1.0 - _eased(_from)) if def and tick < def.contact_tick() else Vector3.ZERO


func _eased(t: int) -> float:
	# he who storms up still has speed on when he gets there
	var over := 1.2 if def.glide_m > 0.0 else 1.0
	return smoothstep(0.0, over, t / float(def.contact_tick())) / smoothstep(0.0, over, 1.0)
