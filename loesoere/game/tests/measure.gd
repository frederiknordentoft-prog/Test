extends Node
## Lets the three bots play and writes what happened; the panel reads the numbers.
##   tools/g --fixed-fps 60 res://tests/measure.tscn -- --stil 0|1|2 --ud <fil> [--minutter 5] [--rum legerum] [--fro 11]

var hits := 0
var with_things := 0
var by_thing := {}
var ns_by_thing := {}
var grabs := 0
var broken_grabs := 0
var gaps: Array[float] = []
var _last := 0
var _room: TestRoom
var _was: Prop


func _ready() -> void:
	var args := OS.get_cmdline_user_args()
	var style := int(args[args.find("--stil") + 1])
	var out := args[args.find("--ud") + 1]
	var minutes := float(args[args.find("--minutter") + 1]) if args.has("--minutter") else 5.0
	var where := args[args.find("--rum") + 1] if args.has("--rum") else "test_room"
	_room = (load("res://rooms/%s.tscn" % {"legerum": "storeroom"}.get(where, where)) as PackedScene).instantiate() as TestRoom
	_room.human = false
	add_child(_room)
	var bot := Bot.new(_room, style as Bot.Style, int(args[args.find("--fro") + 1]) if args.has("--fro") else 11)
	Events.hit_landed.connect(_hit)
	for s: Signal in [Events.prop_broken, Events.prop_torn, Events.prop_thrown]:
		s.connect(func(_a: Node3D, _b: Node3D) -> void: _event())
	Events.actor_down.connect(func(_a: Node3D) -> void: _event())
	_last = Engine.get_physics_frames()
	var ticks := int(minutes * 3600.0)
	var from := Time.get_ticks_usec()
	for i in ticks:
		if _room.player.source != bot:
			_room.player.source = bot
			_was = null
		await get_tree().physics_frame
		var g := _room.player._grab
		if g != _was:
			if g:
				grabs += 1
			elif is_instance_valid(_was) and _room.player.held != _was:
				broken_grabs += 1
			_was = g
	var ms := (Time.get_ticks_usec() - from) / 1000.0 / ticks
	var top := ""
	for k: String in by_thing:
		if top == "" or by_thing[k] > by_thing[top]:
			top = k
	var r := {
		"stil": Bot.Style.keys()[style], "minutter": minutes, "traef": hits,
		"andel_fra_inventar": snappedf(with_things / maxf(hits, 1.0), 0.01),
		"forskellige_ting": by_thing.size(), "traef_pr_ting": by_thing, "ns_pr_ting": ns_by_thing,
		"mest_brugte": top, "mest_brugtes_andel": snappedf(float(by_thing.get(top, 0)) / maxf(with_things, 1.0), 0.01),
		"slaaet_ud": _room.total_out, "sekunder_pr_modstander": snappedf(minutes * 60.0 / maxf(_room.total_out, 1.0), 0.1),
		"spilleren_slaaet_ud": _room.total_lost,
		"greb": grabs, "afbrudte_greb": broken_grabs, "ms_pr_tick": snappedf(ms, 0.01),
	}
	r.merge(pauses())
	var f := FileAccess.open(out, FileAccess.WRITE)
	f.store_string(JSON.stringify(r))
	f.close()
	remove_child(_room)
	_room.free()
	for i in 3:                        # cut-off sounds let go on their own thread
		await get_tree().process_frame
		OS.delay_msec(60)
	get_tree().quit(0)


## Asked when it is over: from the last thing that happened until now counts too, or a game that has come to a stop looks lively.
func pauses() -> Dictionary:
	_event()
	return {"laengste_pause_s": snappedf(gaps.max(), 0.1),
		"sekunder_uden_haendelser": snappedf(gaps.reduce(func(a: float, b: float) -> float: return a + maxf(b - 2.0, 0.0), 0.0), 0.1)}


func _event() -> void:
	var now := Engine.get_physics_frames()
	gaps.append((now - _last) / 60.0)
	_last = now


func _hit(e: HitEvent) -> void:
	_event()
	if not (e.victim is Opponent) or not (e.attacker is Player):
		return
	hits += 1
	if e.prop:
		with_things += 1
		if e.prop is LooseLimb:
			return                      # an arm of his is not one of the things of the shop
		var id := String((e.prop as Prop).def.id)
		by_thing[id] = int(by_thing.get(id, 0)) + 1
		ns_by_thing[id] = roundi(float(ns_by_thing.get(id, 0)) + e.impulse_ns)
