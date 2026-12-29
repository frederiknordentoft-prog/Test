extends Node
## All tests, one after the other; exit code 0 only when every one is green and the log is clean.
##   tools/g --fixed-fps 60 res://tests/run_all.tscn [-- --kun t03,t04] [--del 0/4]

const TESTS := ["t01_data", "t02_control", "t03_timing", "t04_freeze", "t05_grab", "t06_impulse", "t07_breaking", "t08_anchor", "t09_falls", "t10_endurance", "t11_each_thing", "t12_charge", "t13_traits", "t14_opponents", "t15_together", "t16_storeroom", "t17_debt", "t18_judged", "t19_lift", "t22_smash", "t24_robots", "t25_limbs", "t26_shop", "t27_weapons", "t28_all_at_once", "t29_off", "t30_guns", "t31_heavy", "t32_together"]


## Hears everything the engine and the scripts complain about.
class Ear extends Logger:
	var lines := PackedStringArray()
	var _lock := Mutex.new()

	func _log_error(function: String, file: String, line: int, code: String, rationale: String, _editor: bool, _type: int, _bt: Array[ScriptBacktrace]) -> void:
		_lock.lock()
		lines.append("%s:%d %s: %s %s" % [file, line, function, code, rationale])
		_lock.unlock()


func _ready() -> void:
	var ear := Ear.new()
	OS.add_logger(ear)
	var args := OS.get_cmdline_user_args()
	var only := args[args.find("--kun") + 1].split(",") if args.has("--kun") else PackedStringArray()
	var bad := 0
	for n: String in TESTS:
		if not only.is_empty() and not only.has(n.get_slice("_", 0)):
			continue
		var t := (load("res://tests/%s.gd" % n) as GDScript).new() as TestCase
		t.tree = get_tree()
		t.host = self
		if args.has("--del"):
			var d := args[args.find("--del") + 1].split("/")
			t.part = Vector2i(int(d[0]), int(d[1]))
		ear.lines.clear()
		var from := Time.get_ticks_msec()
		await t.run()
		await t.close()
		for l in ear.lines.slice(0, 6):
			t.fails.append("LOG " + l)
		if ear.lines.size() > 6:
			t.fails.append("LOG ... og %d linjer mere" % (ear.lines.size() - 6))
		print("%s %s (%.1f s)" % ["GRØN " if t.fails.is_empty() else "RØD  ", n, (Time.get_ticks_msec() - from) / 1000.0])
		for f in t.facts:
			print("       ", f)
		for f in t.fails:
			print("   !   ", f)
		bad += 0 if t.fails.is_empty() else 1
	print("TESTS: %s" % ("ALLE GRØNNE" if bad == 0 else "%d RØDE" % bad))
	OS.remove_logger(ear)
	# sounds that were cut off let go of their streams on the sound thread, which keeps real time
	for i in 3:
		await get_tree().process_frame
		OS.delay_msec(60)
	get_tree().quit(0 if bad == 0 else 1)
