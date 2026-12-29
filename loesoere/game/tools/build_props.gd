extends Node
## Reads objects.csv and every props/<id>/build.gd, and writes data/props/<id>.tres, <id>.scn and <id>_broken.scn.
##   godot --headless --path game res://tools/build_props.tscn [-- --ids a,b,c]
## build.gd: const MAT, const BITE, const SHOVE (when it moves him more than it hurts), const TOUGH (when it takes more or less of a beating than its material), const BREAKS (ids), const ROUND (round_grip), const HOLD_S and BREAK_NS (when not those of its anchor), const ATTACKS (light and heavy, when not those of its grip), const HELD_AS (when it is not carried and thrown as its grip says), const WINDS (when WRAP takes all of it), const TEARS (when it takes a limb off more easily than its weight says), static func build(k: PropKit), static func build_broken(k: PropKit).
## Leftovers that are not in the csv bring their own const DATA with the csv columns.

const HOLD := {Defs.Anchor.NONE: [0.0, 0.0], Defs.Anchor.CLIPS: [0.3, 40.0], Defs.Anchor.CABLE: [0.3, 35.0], Defs.Anchor.CASE: [0.5, 60.0],
	Defs.Anchor.BRACKET: [0.8, 90.0], Defs.Anchor.SCREWS: [1.0, 140.0]}
const ATTACKS := {Defs.Grip.ONE_HAND: ["one_light", "one_heavy"], Defs.Grip.LONG: ["long_light", "long_heavy"], Defs.Grip.WIDE: ["wide_light", "wide_heavy"],
	Defs.Grip.OVERHEAD: ["overhead_light", "overhead_heavy"], Defs.Grip.SHIELD: ["shield_light", "shield_heavy"], Defs.Grip.PUSH: ["wide_light", "wide_heavy"]}


func _ready() -> void:
	var only := PackedStringArray()
	var args := OS.get_cmdline_user_args()
	if args.has("--ids"):
		only = args[args.find("--ids") + 1].split(",")
	var rows := read_csv()
	var bad := 0
	for id in DirAccess.get_directories_at("res://props"):
		if (not only.is_empty() and not id in only) or not FileAccess.file_exists("res://props/%s/build.gd" % id):
			continue
		var s := load("res://props/%s/build.gd" % id) as GDScript
		if s == null or not s.can_instantiate():
			printerr("BYG FEJL %s: build.gd kan ikke læses" % id)
			bad += 1
			continue
		var c := s.get_script_constant_map()
		var row: Dictionary = c["DATA"] if c.has("DATA") else rows.get(id, {})
		if row.is_empty():
			printerr("BYG FEJL %s: findes ikke i objects.csv" % id)
			bad += 1
			continue
		var def := make_def(id, row, c)
		for e in def.validate():
			printerr("BYG FEJL %s: %s" % [id, e])
			bad += 1
		ResourceSaver.save(def, "res://data/props/%s.tres" % id)
		var root := RigidBody3D.new()
		root.name = id.to_pascal_case()
		root.set_script(load("res://scripts/props/prop.gd"))
		root.set("def", load("res://data/props/%s.tres" % id))
		var k := PropKit.new(root)
		s.call("build", k)
		k.bake()
		_save(root, "res://props/%s/%s.scn" % [id, id])
		if s.get_script_method_list().any(func(m: Dictionary) -> bool: return m["name"] == "build_broken"):
			var br := Node3D.new()
			br.name = id.to_pascal_case() + "Broken"
			s.call("build_broken", PropKit.new(br))
			_save(br, "res://props/%s/%s_broken.scn" % [id, id])
		print("byggede ", id)
	get_tree().quit(1 if bad > 0 else 0)


static func read_csv() -> Dictionary:
	var out := {}
	var f := FileAccess.open("res://data/objects.csv", FileAccess.READ)
	var head := f.get_csv_line(";")
	while not f.eof_reached():
		var l := f.get_csv_line(";")
		if l.size() < head.size():
			continue
		var d := {}
		for i in head.size():
			d[head[i]] = l[i]
		out[d["id"]] = d
	return out


static func make_def(id: String, row: Dictionary, c: Dictionary) -> PropDef:
	var d := PropDef.new()
	d.id = id
	d.display_name = row["navn"]
	d.mass_kg = float(row["kg"])
	d.grip = Defs.Grip[row["greb"]]
	d.anchor = Defs.Anchor[row["faeste"]]
	d.anchor_hold_s = c.get("HOLD_S", HOLD[d.anchor][0])
	d.anchor_break_ns = c.get("BREAK_NS", HOLD[d.anchor][1])
	d.durability_hits = int(row["slag"])
	d.throw_speed_ms = float(row["kast_ms"])
	for t: String in str(row["traek"]).split("+"):
		d.traits.append(StringName(t))
	d.price_kr = int(row["pris_kr"])
	d.material = c.get("MAT", Defs.Mat.WOOD)
	d.held_as = c.get("HELD_AS", &"")
	d.round_grip = c.get("ROUND", false)
	d.bite = c.get("BITE", 1.0)
	d.shove = c.get("SHOVE", 0.0)
	d.tough = c.get("TOUGH", 0.0)
	d.winds = c.get("WINDS", false)
	d.tears = c.get("TEARS", 1.0)
	d.breaks_into.assign(c.get("BREAKS", []))
	for i in 2:
		var path := "res://data/attacks/%s.tres" % (c.get("ATTACKS", ATTACKS[d.grip]) as Array)[i]
		if ResourceLoader.exists(path):
			d.set(["light", "heavy"][i], load(path))
	return d


func _save(root: Node, path: String) -> void:
	var ps := PackedScene.new()
	ps.pack(root)
	ResourceSaver.save(ps, path, ResourceSaver.FLAG_COMPRESS)
	root.free()
