extends TestCase
## T13: every trait does what it says. One file each in tests/traits, named after the trait; the pairs of substances are in there too.

const DIR := "res://tests/traits/"


func run() -> void:
	var files := Array(ResourceLoader.list_directory(DIR)).filter(func(f: String) -> bool: return f.ends_with(".gd"))
	files.sort()
	for i in files.size():
		if not mine(i):
			continue
		var t := (load(DIR + files[i]) as GDScript).new() as TestCase
		t.tree = tree
		t.host = host
		await t.run()
		await t.close()
		var n := (files[i] as String).get_basename()
		for f in t.fails:
			fails.append("%s: %s" % [n, f])
		for f in t.facts:
			facts.append("%s: %s" % [n, f])
	if part.x == 0:
		for f in ResourceLoader.list_directory("res://scripts/traits/"):
			if f.ends_with(".gd") and f != "prop_trait.gd":
				ok(files.has(f), "trækket %s har ingen test" % f)
