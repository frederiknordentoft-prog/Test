extends TestCase
## T10: five seeds of 18,000 ticks with random input: no errors, no pile-up of nodes, less than 4 ms a tick on average.

const TICKS := 18000


func run() -> void:
	for s in 5:
		if mine(s):
			await _play(s + 1)


func _play(s: int) -> void:
	await close()
	room = (load("res://rooms/test_room.tscn") as PackedScene).instantiate() as TestRoom
	room.human = false
	room.rng_seed = s
	host.add_child(room)
	var bot := Bot.new(room, Bot.Style.RANDOM, s)
	await frame(60)
	var nodes_from := 0
	var from := Time.get_ticks_usec()
	for i in TICKS:
		if room.player.source != bot:
			room.player.source = bot
		await tree.physics_frame
		if i == 3600:
			nodes_from = int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
	var ms := (Time.get_ticks_usec() - from) / 1000.0 / TICKS
	var nodes := int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
	ok(ms < 4.0, "seed %d: %.2f ms pr. tick (højst 4)" % [s, ms])
	ok(nodes < nodes_from + 700, "seed %d: noder vokser fra %d til %d" % [s, nodes_from, nodes])
	ok(room.total_out >= 5, "seed %d: den tilfældige bot slår kun %d ud på 5 min (mindst 5)" % [s, room.total_out])
	fact("seed %d: %.2f ms pr. tick, %d noder, %d slået ud, spilleren slået ud %d gange" % [s, ms, nodes, room.total_out, room.total_lost])


