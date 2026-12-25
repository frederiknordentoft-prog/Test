class_name Telemetry
extends Node
## Counts what is used, on this machine only and without a word about who plays: one line of JSON for every minute played
## and one when the room closes.

const EVERY_S := 60.0
var path := "user://telemetry.jsonl"
var attacks := {}                  ## attack id -> blows begun
var things := {}                   ## prop id -> hits on opponents
var _t := 0.0
var _all := 0.0


func _ready() -> void:
	Events.swing_started.connect(func(a: Actor, _heavy: bool) -> void:
		if a is Player and a.runner.active():
			_one(attacks, a.runner.def.id))
	Events.prop_thrown.connect(func(_p: Prop, by: Node3D) -> void:
		if by is Player:
			_one(attacks, &"kast"))
	Events.hit_landed.connect(func(e: HitEvent) -> void:
		if e.attacker is Player and e.victim is Opponent:
			_one(things, (e.prop as Prop).def.id if e.prop else &"naever"))


func _one(where: Dictionary, what: StringName) -> void:
	where[what] = int(where.get(what, 0)) + 1


func _physics_process(delta: float) -> void:
	_t += delta
	_all += delta
	if _t >= EVERY_S:
		write()


func _exit_tree() -> void:
	write()


func write() -> void:
	if attacks.is_empty() and things.is_empty():
		_t = 0.0
		return
	var f := FileAccess.open(path, FileAccess.READ_WRITE if FileAccess.file_exists(path) else FileAccess.WRITE)
	if f:
		f.seek_end()
		f.store_line(JSON.stringify({"sekunder": roundi(_t), "spillet": roundi(_all), "angreb": attacks, "traef_med": things}))
	_t = 0.0
	attacks = {}
	things = {}
