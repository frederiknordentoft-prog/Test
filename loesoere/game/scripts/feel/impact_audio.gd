class_name ImpactAudio
extends Node
## Two layers for every blow, what it was made of and what it hit, with small changes of pitch so no two are alike.

const VOICES := 20
const VARIANTS := 4
const NAMES := {Defs.Mat.WOOD: "wood", Defs.Mat.METAL: "metal", Defs.Mat.GLASS: "glass", Defs.Mat.CERAMIC: "ceramic", Defs.Mat.PLASTIC: "plastic",
	Defs.Mat.PAPER: "paper", Defs.Mat.FABRIC: "fabric", Defs.Mat.SOIL: "soil"}
const CRASHES := {Defs.Mat.GLASS: "crash_glass", Defs.Mat.CERAMIC: "crash_ceramic", Defs.Mat.PAPER: "paper"}     ## in pieces
const LANDS := {Defs.Mat.METAL: "can"}                     ## and whole, off a shelf and down on the floor
var _voices: Array[AudioStreamPlayer3D] = []
var _next := 0
var _banks := {}
var _rng := RandomNumberGenerator.new()
var _strained: Array[Prop] = []
var _creak := 0
var played := 0


func _ready() -> void:
	_rng.seed = 5
	for i in VOICES:
		var p := AudioStreamPlayer3D.new()
		p.unit_size = 14.0
		p.max_polyphony = 1
		p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
		add_child(p)
		_voices.append(p)
	Events.hit_landed.connect(_on_hit)
	Events.fixed_struck.connect(_on_fixed)
	Events.limb_broken.connect(func(_a: Node3D, _part: StringName, at: Vector3, _way: Vector3) -> void: play("snap", at, 7.0, 1.0))
	Events.limb_torn.connect(func(_a: Node3D, _part: StringName, at: Vector3, _way: Vector3) -> void: play("rip", at, 8.0, 1.0))
	Events.prop_broken.connect(func(p: Node3D, _by: Node3D) -> void: _material(p as Prop, p.global_position, 3.0, 0.8))
	Events.prop_bumped.connect(func(p: Node3D, at: Vector3, ns: float) -> void: _material(p as Prop, at, clampf(ns / 8.0 - 14.0, -14.0, 0.0), 1.0))
	Events.goods_went.connect(_on_goods)
	Events.sign_out.connect(func(at: Vector3) -> void: play("zap", at, 0.0, 1.0))
	Events.goods_landed.connect(func(mat: Defs.Mat, at: Vector3, speed: float) -> void: play(LANDS.get(mat, NAMES[mat]), at, clampf(speed * 2.0 - 16.0, -13.0, -4.0), 1.15))
	Events.fixed_broken.connect(func(mat: Defs.Mat, at: Vector3, size: float) -> void: play(CRASHES.get(mat, "crash_wood"), at, clampf(size * 3.0 - 1.0, 0.0, 4.0), clampf(1.25 - size * 0.2, 0.75, 1.2)))
	Events.body_landed.connect(func(_a: Node3D, at: Vector3, speed: float) -> void: play("floor", at, clampf(speed * 2.0 - 6.0, -6.0, 3.0), 1.0))
	Events.rack_struck.connect(func(who: Node3D, at: Vector3, push: Vector3) -> void:
		if who is Actor:
			play("wood", at, clampf(push.length() * 2.0 - 8.0, -6.0, 4.0), 0.6)
			play("metal", at, clampf(push.length() * 2.0 - 12.0, -9.0, 1.0), 0.7))
	Events.prop_torn.connect(func(p: Node3D, _by: Node3D) -> void:
		play("metal", p.global_position, 2.0, 0.6)
		play("wood", p.global_position, 0.0, 0.7))
	Events.prop_thrown.connect(func(p: Node3D, _by: Node3D) -> void: play("whoosh", p.global_position, 0.0, 0.8))
	Events.swing_started.connect(func(a: Node3D, heavy: bool) -> void: play("whoosh", a.global_position + Vector3.UP, 0.0 if heavy else -5.0, 0.7 if heavy else 1.15))
	Events.cocked.connect(func(a: Node3D) -> void: play("creak", a.global_position + Vector3.UP, -2.0, 2.2))
	Events.prop_state_changed.connect(func(p: Node3D, _from: Defs.PropState, to: Defs.PropState) -> void:
		if to == Defs.PropState.STRAINING:
			_strained.append(p as Prop)
		else:
			_strained.erase(p as Prop))
	Events.heard.connect(play)
	Events.blasted.connect(func(at: Vector3) -> void: play("blast", at, 10.0, 1.0))
	Events.cracked.connect(func(at: Vector3) -> void: play("bang", at, 1.0, 1.0))
	Events.lit.connect(func(at: Vector3) -> void: play("fuse", at, 3.0, 1.0))
	Events.trait_fired.connect(func(_p: Node3D, id: StringName, at: Vector3) -> void:
		if id == &"SPRAY" or id == &"CLOUD":
			play("hiss", at, -4.0, 1.0)
		elif id == &"ROCKET":
			play("gas", at, 4.0, 1.0)
		elif id == &"SALVO":
			play("pop", at, 0.0, 1.0))


func _exit_tree() -> void:
	for v in _voices:
		v.stop()
		v.stream = null
	_banks.clear()


func _physics_process(_delta: float) -> void:
	_creak += 1
	for p in _strained:
		if is_instance_valid(p) and _creak % 9 == 0:
			# the harder it is pulled, the higher it complains
			play("creak", p.global_position, -12.0 + 14.0 * p.anchor.progress(), 0.8 + 0.9 * p.anchor.progress())


func _on_hit(e: HitEvent) -> void:
	if e.grinds:
		return                          # what bites has its own sound, see Motor
	var w := clampf(e.harm_ns() / 110.0, 0.0, 1.0)
	if e.met:
		_material(e.met as Prop, e.point, lerpf(-2.0, 4.0, w), 1.0)
	elif e.victim is Actor:
		play("heavy" if e.harm_ns() >= 60.0 else "body", e.point, lerpf(-6.0, 4.0, w), lerpf(1.2, 0.85, w))
		if e.victim is Opponent and e.prop and not e.jet and not (e.victim as Opponent).is_down() and HitResolver.on_head(e, e.victim as Opponent):
			play("wood", e.point, 1.0, 1.5)      # a skull knocks
	elif e.victim is Prop:
		_material(e.victim as Prop, e.point, lerpf(-6.0, 2.0, w), 1.0)
	if e.prop and not e.jet and not e.shot:
		_material(e.prop as Prop, e.point, lerpf(-7.0, 2.0, w), 1.0)


## The more of them, the louder; one bottle is one bottle.
func _on_goods(mat: Defs.Mat, at: Vector3, many: int, burst: bool) -> void:
	var db := clampf(linear_to_db(many) * 0.5 - 6.0, -6.0, 5.0)
	play(CRASHES[mat] if burst else LANDS.get(mat, NAMES[mat]), at, db, 1.2 if many < 3 else 1.0)


func _on_fixed(e: HitEvent) -> void:
	if e.grinds:
		return
	var w := clampf(e.impulse_ns * Harm.hardness(e) / 150.0, 0.0, 1.0)
	play(NAMES[(e.victim.get_meta(&"stuff") as Array)[0]], e.point, lerpf(-7.0, 3.0, w), 0.6)
	if e.prop and not e.shot:
		_material(e.prop as Prop, e.point, lerpf(-7.0, 1.0, w), 1.0)


## Big things sound lower.
func _material(p: Prop, at: Vector3, db: float, pitch: float) -> void:
	play(NAMES[p.def.material], at, db, pitch * clampf(1.5 - 0.22 * log(1.0 + p.def.mass_kg), 0.55, 1.5))


func play(bank: String, at: Vector3, db: float, pitch: float) -> void:
	var list := _bank(bank)
	if list.is_empty():
		return
	var v := _voices[_next]
	_next = (_next + 1) % VOICES
	v.stream = list[_rng.randi() % list.size()]
	v.global_position = at
	v.volume_db = db + _rng.randf_range(-1.0, 1.0)
	v.pitch_scale = maxf(pitch * _rng.randf_range(0.94, 1.06), 0.1)
	v.play()
	played += 1


func _bank(bank: String) -> Array:
	if _banks.has(bank):
		return _banks[bank]
	var out: Array[AudioStream] = []
	var dir := "res://audio/recorded/%s/" % bank
	for f in ResourceLoader.list_directory(dir):
		var s := load(dir + f) as AudioStream
		if s:
			out.append(s)
	if out.is_empty():
		for i in VARIANTS:
			var path := "res://audio/generated/%s_%d.res" % [bank, i]
			if ResourceLoader.exists(path):
				out.append(load(path) as AudioStream)
	_banks[bank] = out
	return out
