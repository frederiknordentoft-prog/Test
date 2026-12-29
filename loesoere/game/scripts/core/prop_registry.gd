extends Node
## Autoload "PropRegistry": id -> definition and scene. Definitions never point at scenes (that would be circular).

const DEFS := "res://data/props/"
const SCENES := "res://props/%s/%s.scn"
const BROKEN := "res://props/%s/%s_broken.scn"
var _defs := {}
var _kept := {}                    ## path -> what a thing goes to pieces as


func _ready() -> void:
	for f in ResourceLoader.list_directory(DEFS):
		if f.ends_with(".tres"):
			var d := load(DEFS + f) as PropDef
			_defs[d.id] = d


func ids() -> Array[StringName]:
	var out: Array[StringName] = []
	out.assign(_defs.keys())
	out.sort()
	return out


func has_def(id: StringName) -> bool:
	return _defs.has(id)


func get_def(id: StringName) -> PropDef:
	return _defs[id]


func scene_path(id: StringName) -> String:
	return SCENES % [id, id]


func spawn(id: StringName) -> Prop:
	return (load(scene_path(id)) as PackedScene).instantiate() as Prop


## Read from the disk now and not on the tick it goes to pieces: several things at once would be seen as a jerk.
func keep_pieces(id: StringName) -> void:
	var path := BROKEN % [id, id]
	if _kept.has(path) or not ResourceLoader.exists(path):
		return
	_kept[path] = load(path)
	for part in get_def(id).breaks_into:
		_kept[scene_path(part)] = load(scene_path(part))
		keep_pieces(part)


func _exit_tree() -> void:
	_kept.clear()


func spawn_broken(id: StringName) -> Node3D:
	var path := BROKEN % [id, id]
	return (load(path) as PackedScene).instantiate() as Node3D if ResourceLoader.exists(path) else null
