class_name Motor
extends Node3D
## What runs by itself: it ticks over while somebody has it, races when it is held down, and labours when it bites. Its chain or its
## disc goes round, it shakes, and one with a tank smokes. Made by PropKit.motor. It costs nothing until it is taken.

const SPOOLS := 0.12               ## how fast it gets up, a tick, and down
const DIES_S := 0.5
const SHAKES_M := 0.004
const TURN := 0.9                  ## of the disc, radians a tick
const DB := Vector3(-17.0, -5.0, -1.0)    ## ticking over, racing, biting
const PITCH := Vector3(1.0, 1.12, 0.86)
const LABOURS := 0.25              ## how fast it gets to that

var races := false                 ## set every tick by the trait that holds it down
var bites := false
var dry := false
var on := 0.0                      ## 0: ticks over, 1: at full speed
var _p: Prop
var _runs := false
var _left := 0.0                   ## s until it stands still, once nobody has it
var _load := 0.0
var _idle: AudioStreamPlayer3D
var _cut: AudioStreamPlayer3D
var _smoke: CPUParticles3D
var _disc: Node3D
var _axle := Transform3D.IDENTITY
var _teeth: Array[Node3D] = []
var _mesh: Node3D
var _t := 0


static func on_prop(p: Prop) -> Motor:
	if not p.has_node("Motor"):
		return null
	var m := Motor.new()
	m._p = p
	p.add_child(m)
	return m


func _ready() -> void:
	var its := _p.get_node("Motor") as Node3D
	_mesh = _p.get_node_or_null("Mesh") as Node3D
	_disc = _p.get_node_or_null("Disc") as Node3D
	if _disc:
		_axle = (_p.get_node("Axle") as Node3D).transform
	for i: int in [1, 2]:
		if _p.has_node("Teeth%d" % i):
			_teeth.append(_p.get_node("Teeth%d" % i) as Node3D)
			_teeth[-1].visible = i == 1
	var sound := String(its.get_meta(&"sound"))
	_idle = _voice(sound + "_idle")
	_cut = _voice(sound + "_cut")
	if its.get_meta(&"smokes") and DisplayServer.get_name() != "headless":
		_smoke = ImpactFx.exhaust()
		_smoke.position = its.position
		_smoke.direction = its.basis.y
		_p.add_child(_smoke)
	set_physics_process(false)


func _voice(bank: String) -> AudioStreamPlayer3D:
	var v := AudioStreamPlayer3D.new()
	v.stream = load("res://audio/generated/%s.res" % bank)
	v.unit_size = 14.0
	v.volume_db = -60.0
	_p.add_child(v)
	return v


func start() -> void:
	if dry or _runs:
		return
	_runs = true
	_left = DIES_S
	_idle.play()
	_cut.play()
	set_physics_process(true)


func stop() -> void:
	_runs = false
	on = 0.0
	races = false
	_idle.stop()
	_cut.stop()
	if _smoke:
		_smoke.emitting = false
	if _mesh:
		_mesh.position = Vector3.ZERO
	set_physics_process(false)


func _exit_tree() -> void:
	_idle.stop()
	_cut.stop()


func _physics_process(delta: float) -> void:
	_t += 1
	var kept := _p.holder != null and not dry or races
	_left = DIES_S if kept else _left - delta
	if _left <= 0.0:
		stop()
		return
	on = move_toward(on, 1.0 if races else 0.0, SPOOLS)
	_load = lerpf(_load, 1.0 if bites else 0.0, LABOURS)
	var fades := linear_to_db(maxf(_left / DIES_S, 0.001))
	_idle.volume_db = lerpf(DB.x, -40.0, on) + fades
	_idle.pitch_scale = 1.0 + on * 0.8
	_cut.volume_db = lerpf(-40.0, lerpf(DB.y, DB.z, _load), sqrt(on)) + fades
	_cut.pitch_scale = lerpf(0.6, lerpf(PITCH.y, PITCH.z, _load), on) + 0.03 * sin(_t * 0.9)
	if _smoke:
		_smoke.emitting = on > 0.3
	if _mesh:
		_mesh.position = Vector3(sin(_t * 2.3), cos(_t * 2.9), 0.0) * SHAKES_M * (0.25 + 0.75 * on)
	if _disc:
		_disc.transform = _axle * Transform3D(Basis(Vector3.UP, _t * TURN), Vector3.ZERO) * _axle.affine_inverse() if on > 0.05 else _disc.transform
	if _teeth.size() == 2 and on > 0.05:
		_teeth[0].visible = _t % 4 < 2
		_teeth[1].visible = _t % 4 >= 2
	races = false
	bites = false
