class_name AttackRunner
extends RefCounted
## Counts the ticks of one attack. Knows nothing about bodies, things or sounds.

var def: AttackDef
var tick := 0
var connected := false
var heavy := false
var glide := Vector3.ZERO      ## how far the attack carries the attacker, spread over windup and swing


func start(d: AttackDef, is_heavy := false, from_tick := 0) -> void:
	def = d
	tick = from_tick
	connected = false
	heavy = is_heavy
	glide = Vector3.ZERO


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


## This tick's share of the glide, m.
func glide_step() -> Vector3:
	if def == null or tick > def.contact_tick() or tick < 1:
		return Vector3.ZERO
	var n := float(def.contact_tick())
	var a := (tick - 1) / n
	var b := tick / n
	return glide * (b * b * (3.0 - 2.0 * b) - a * a * (3.0 - 2.0 * a))
