extends Node
## Den eneste, der afgør, om loopet kører videre. Agenter må ikke vurdere det selv.
const AKSER: Array[String] = ["kontrol", "vaegt", "animation", "rummet", "variation", "laesbarhed"]

static func er_god(r: Dictionary, gulv: float, snit: float) -> bool:
	if not r.get("tests", false):
		return false
	var sum := 0.0
	for a in AKSER:
		var v := float((r.get("akser", {}) as Dictionary).get(a, 0.0))
		if v < gulv:
			return false
		sum += v
	return sum / AKSER.size() >= snit

static func afgoer(alle: Array, cfg: Dictionary, fase: int, aaben_feedback: int) -> Array:
	var f := alle.filter(func(r: Dictionary) -> bool: return int(r.fase) == fase)
	var sidste_fase := fase >= int(cfg.til_fase)
	if f.size() >= int(cfg.min_runder) and aaben_feedback == 0 \
			and er_god(f[-1], float(cfg.gulv), float(cfg.snit)) and er_god(f[-2], float(cfg.gulv), float(cfg.snit)):
		return ["FÆRDIG" if sidste_fase else "NÆSTE_FASE", "to paneler i træk over grænsen"]
	if alle.size() >= int(cfg.maks_runder):
		return ["STOP_LOFT", "%d runder brugt" % alle.size()]
	var uden := 0
	var spring := 0
	for i in range(f.size() - 1, -1, -1):
		if f[i].get("beholdt", false):
			break
		uden += 1
		spring += 1 if f[i].get("spring", false) else 0
	if spring >= int(cfg.maks_spring):
		if not sidste_fase and er_god(f[-1], float(cfg.noedgulv), float(cfg.noedgulv)):
			return ["NÆSTE_FASE", "plateau, men over nødgulvet; svagheden følger med"]
		return ["STOP_PLATEAU", "%d spring uden fremgang" % spring]
	if uden >= int(cfg.plateau):
		return ["SPRING", "%d runder i træk uden fremgang" % uden]
	return ["FORTSÆT", "åben feedback: %d" % aaben_feedback if aaben_feedback > 0 else "ikke god nok endnu"]

func _ready() -> void:
	var rod := ProjectSettings.globalize_path("res://").path_join("../loop").simplify_path()
	var cfg: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(rod.path_join("config.json")))
	var alle: Array = []
	for l in FileAccess.get_file_as_string(rod.path_join("scores.jsonl")).split("\n", false):
		alle.append(JSON.parse_string(l))
	var aaben := FileAccess.get_file_as_string(rod.path_join("FEEDBACK.md")).count("- [ ]")
	var svar := afgoer(alle, cfg, int(cfg.fase), aaben)
	if not alle.is_empty():
		print("SENESTE: ", JSON.stringify(alle[-1]))
	print("GOD_NOK: %s | fase %d | runde %d af %d | %s" % [svar[0], int(cfg.fase), alle.size(), int(cfg.maks_runder), svar[1]])
	get_tree().quit(0)
