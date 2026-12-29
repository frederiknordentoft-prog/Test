class_name StockPlan
## Where everything in the storeroom has been put, zone by zone. Metres on the floor plan: x to the right, z towards the camera.

const ROOM := Vector2(22.0, 15.0)
const BACK := -7.5                   ## the back wall
## Its sign, the colour of its floor, the floor (x, z, width, depth), the middle of the sign, and how big it is when there is little room.
const ZONES := {
	"kontor": ["KONTOR", Color(0.74, 0.7, 0.62), Rect2(-11, -7.5, 13.6, 4.5), Vector2(-7.0, -4.75)],
	"byggemarked": ["BYGGEMARKED", Color(0.66, 0.5, 0.27), Rect2(4.0, -7.5, 7.0, 3.6), Vector2(6.18, -4.3), 0.87],
	"tekøkken": ["TEKØKKEN", Color(0.42, 0.56, 0.5), Rect2(-11, -3.0, 9.1, 3.4), Vector2(-7.4, -0.95)],
	"supermarked": ["SUPERMARKED", Color(0.46, 0.58, 0.38), Rect2(1.3, -2.2, 9.7, 4.4), Vector2(7.3, -0.3)],
	"storkøkken": ["STORKØKKEN", Color(0.62, 0.47, 0.44), Rect2(-11, 3.9, 5.5, 3.6), Vector2(-8.3, 5.75)],
	"fitnesscenter": ["FITNESS", Color(0.52, 0.45, 0.6), Rect2(-4.6, 1.0, 5.6, 6.5), Vector2(-1.6, 5.75)],
	"møbelhus": ["MØBELHUS", Color(0.63, 0.56, 0.46), Rect2(1.3, 2.4, 9.7, 5.1), Vector2(6.6, 5.75)],
}
## Left and back, width, and shelf by shelf from below: how high, and what lies on it. A number is a carton so many cm wide, or less
## than nothing: so much is left free.
const RACKS := [
	[Vector2(-8.2, BACK), 2.5, [[0.12, [&"water_jug", 38, &"cable_reel", &"desk_drawer", 30]], [0.72, [&"aquarium", &"cash_box", &"laptop", &"hole_punch"]], [1.32, [34, &"ring_binder", -115, &"stapler"]], [1.92, [55, 40, 62]]]],
	[Vector2(5.2, BACK), 2.5, [[0.12, [&"toolbox", 34, &"paint_bucket", &"garden_hose", 40]], [0.72, [&"chain", &"nail_box", &"duct_tape", &"nail_gun"]], [1.32, [&"leaf_blower", &"hammer", &"wrench"]], [1.92, [60, 36, 48, 30]]]],
	[Vector2(-7.95, -2.9), 2.5, [[0.12, [44, 34, &"dish_rack", 42]], [0.68, [&"mug_tray", &"plate_stack", &"cutlery_tray", &"kettle"]], [1.14, [&"coffee_pot", &"fruit_bowl", 24, &"anniversary_cake", &"soda_maker"]]]],
	[Vector2(6.95, -2.1), 2.1, [[0.12, [34, 36, &"shopping_basket", 30]], [0.68, [&"egg_tray", &"leg_of_lamb", &"baguette"]], [1.14, [&"wine_bottle", &"oil_bottle", 26, &"flour_bag", &"canned_food"]]]],
	[Vector2(-8.35, 4.0), 2.6, [[0.12, [&"stock_pot", &"pizza_peel", 30]], [0.68, [&"oven_rack", &"cream_siphon", &"serving_tray", &"meat_mallet"]], [1.14, [&"frying_pan", &"cleaver", &"rolling_pin", &"pot_lid"]]]],
	[Vector2(-2.6, 4.0), 2.6, [[0.12, [&"weight_plate", 40, 46]], [0.68, [&"jump_rope", &"resistance_band"]], [1.14, [&"yoga_mat", 26, &"kettlebell", &"sports_bottle"]]]],
]
## Id, where the middle of it stands and on how high a thing, and how far round it is turned (degrees).
const STANDS := [
	[&"flipchart", Vector3(-10.4, 0.0, -6.95), 24], [&"filing_cabinet", Vector3(-9.55, 0.0, -7.08), 0], [&"trophy", Vector3(-9.55, 1.36, -7.2), -12],
	[&"coat_stand", Vector3(-1.9, 0.0, -5.5), 0], [&"exercise_ball", Vector3(-10.6, 0.0, -5.0), 40],
	[&"globe", Vector3(-3.38, 0.74, -7.2), 30], [&"office_chair", Vector3(-3.1, 0.0, -3.6), 205], [&"trash_bin", Vector3(-2.75, 0.0, -4.75), 0],
	[&"printer", Vector3(0.62, 0.6, -7.15), -6], [&"potted_plant", Vector3(1.32, 0.6, -7.2), 0], [&"umbrella", Vector3(0.4, 0.0, -3.6), 60],
	[&"car_tire", Vector3(9.08, 0.0, -4.4), 0], [&"wheelbarrow", Vector3(8.3, 0.0, -5.0), 95], [&"air_cylinder", Vector3(10.15, 0.0, -7.25), 0],
	[&"step_ladder", Vector3(10.6, 0.0, -6.35), -20], [&"hand_truck", Vector3(10.6, 0.0, -5.4), -75], [&"cement_bag", Vector3(10.15, 0.61, -4.55), 12],
	[&"pallet", Vector3(10.2, 0.45, -4.55), 0], [&"traffic_cone", Vector3(8.5, 0.0, -4.2), 0], [&"lawn_mower", Vector3(4.4, 0.0, -5.0), 180], [&"chainsaw", Vector3(4.5, 0.74, -7.3), 88], [&"angle_grinder", Vector3(4.85, 0.74, -7.03), 75],
	[&"fridge", Vector3(-10.55, 0.0, -2.55), 0],
	[&"freezer_lid", Vector3(9.62, 0.75, -1.67), 0], [&"frozen_salmon", Vector3(10.5, 0.75, -1.6), 8],
	[&"fireworks", Vector3(3.74, 0.35, 1.64), 0], [&"brush_cutter", Vector3(6.72, 0.35, 1.25), 0], [&"weed_burner", Vector3(6.5, 0.35, 1.63), 0], [&"mannequin_doll", Vector3(10.55, 0.0, -0.45), -25], [&"shopping_cart", Vector3(2.4, 0.0, 0.7), 215],
	[&"soup_kettle", Vector3(-9.75, 0.0, 4.35), 0], [&"food_trolley", Vector3(-9.0, 0.0, 4.6), 8], [&"gas_bottle", Vector3(-10.6, 0.0, 5.0), 40],
	[&"soda_crate", Vector3(-3.0, 0.0, -1.9), 15], [&"medicine_ball", Vector3(-3.0, 0.0, 1.6), 0], [&"dumbbell", Vector3(0.1, 0.0, 2.5), 35], [&"katana", Vector3(-1.5, 0.0, 2.35), 12], [&"watermelon", Vector3(1.75, 0.0, 1.55), 0],
	[&"barbell", Vector3(-2.6, 0.45, 7.0), 0],
	[&"dummy_tv", Vector3(5.32, 0.45, 4.25), 4], [&"floor_vase", Vector3(6.6, 0.3, 4.3), 0], [&"mattress", Vector3(7.95, 0.0, 4.25), 0],
	[&"bar_stool", Vector3(3.3, 0.0, 2.8), 0], [&"beanbag", Vector3(1.95, 0.0, 3.0), 30], [&"coffee_table", Vector3(4.6, 0.0, 6.95), -8],
	[&"rug", Vector3(10.35, 0.0, 6.95), 90], [&"pillow", Vector3(5.98, 0.45, 4.25), 0],
	[&"pistol", Vector3(-4.9, 0.74, -6.95), -10],
]
## And one more of these, as in STANDS: a bottle of gas where he sees it from the start, two next to one another by the torch, and one by
## the one in the kitchen, so that the one sets off the other. None by the fireworks: that was a fifth of the debt for one shot. And a
## pistol in front of the till.
const MORE := [
	[&"gas_bottle", Vector3(-3.9, 0.0, 3.1), 20], [&"gas_bottle", Vector3(8.2, 0.35, 1.2), -30], [&"gas_bottle", Vector3(8.2, 0.35, 1.64), 50],
	[&"gas_bottle", Vector3(-10.6, 0.0, 5.6), 10], [&"pistol", Vector3(5.9, 0.7, -1.6), -25],
]
## Leaning, or hanging over an edge, as they came to rest there: id, where, and how they are turned (degrees).
const LEANS := [
	[&"golf_club", Vector3(-6.781, 1.146, -6.982), Vector3(-17.2, -10.2, 103.9)],
	[&"ladder", Vector3(8.381, 1.026, -7.107), Vector3(-7.5, 0.1, -15.1)],
	[&"plank", Vector3(8.546, 1.051, -7.237), Vector3(-7.6, 14.9, -6.0)], [&"shovel", Vector3(8.901, 0.594, -7.329), Vector3(-9.0, 0.8, -13.6)],
	[&"broom", Vector3(9.1, 0.757, -7.356), Vector3(-9.0, 0.0, 0.0)], [&"sledgehammer", Vector3(9.5, 0.452, -7.328), Vector3(0.0, 0.2, 0.0)],
	[&"crowbar", Vector3(9.772, 0.544, -7.409), Vector3(-9.0, 0.0, 0.0)],
]
## On a wall: id, where, how high the bottom of it is, and the wall behind it.
const HANGS := [
	[&"bookshelf", -8.75, 0.0, BACK],
	[&"monitor", -5.25, 0.78, BACK], [&"keyboard", -4.6, 0.78, BACK], [&"desk_phone", -4.12, 0.78, BACK], [&"desk_lamp", -3.75, 0.78, BACK],
	[&"whiteboard", -5.08, 1.6, BACK], [&"framed_picture", -4.2, 1.5, BACK], [&"wall_clock", -3.1, 1.9, BACK],
	[&"partition", -2.1, 0.0, BACK], [&"fire_extinguisher", -1.15, 0.8, BACK], [&"fire_axe", -0.75, 0.9, BACK], [&"metal_rod", -0.3, 0.6, BACK], [&"baseball_bat", 0.0, 0.95, BACK],
	[&"server_unit", 0.65, 1.7, BACK], [&"projector", 1.4, 1.8, BACK], [&"radiator", 1.9, 0.2, BACK], [&"ceiling_speaker", 2.2, 2.1, BACK], [&"paper_shredder", -2.95, 0.3, BACK],
	[&"work_light", 10.6, 0.0, BACK], [&"splitting_axe", 4.38, 1.2, BACK], [&"wrecking_ball", 4.85, 1.0, BACK], [&"shotgun", 9.85, 1.6, BACK],
	[&"fridge_door", -9.8, 0.03, -2.9], [&"microwave", -9.05, 0.78, -2.9], [&"toaster", -8.45, 0.78, -2.9],
	[&"cash_register", 5.47, 0.73, -2.1], [&"hand_scanner", 6.14, 0.73, -2.1], [&"price_sign", 6.6, 0.45, -2.08],
	[&"stand_mixer", -10.5, 0.73, 4.0], [&"punching_bag", -4.1, 0.0, 4.0],
	[&"mirror", 3.15, 0.1, 4.0], [&"floor_lamp", 4.1, 0.0, 4.0],
]
## What stands there for good: a low wall to hang things on, a table, a cupboard, cartons on a pallet. The floor under it, how high.
const WALLS := [[Rect2(-10.15, -3.0, 2.0, 0.1), 1.1], [Rect2(5.2, -2.2, 1.75, 0.1), 1.1], [Rect2(-10.9, 3.9, 0.8, 0.1), 1.1], [Rect2(-4.35, 3.9, 0.5, 0.1), 2.0], [Rect2(2.75, 3.9, 1.8, 0.1), 1.1]]
const TABLES := [[Rect2(4.05, -7.5, 1.12, 0.62), 0.74], [Rect2(-5.62, -7.5, 2.45, 0.7), 0.74], [Rect2(-3.6, 6.75, 2.0, 0.5), 0.45], [Rect2(4.95, 4.0, 1.3, 0.5), 0.45]]
const CUPBOARDS := [[Rect2(0.2, -7.5, 1.35, 0.65), 0.6, Color(0.8, 0.8, 0.78)], [Rect2(-9.45, -2.9, 1.35, 0.5), 0.75, Color(0.86, 0.85, 0.8)], [Rect2(5.25, -2.1, 1.0, 0.6), 0.7, Color(0.35, 0.42, 0.4)],
	[Rect2(9.2, -2.05, 1.75, 0.75), 0.75, Color(0.62, 0.7, 0.75)], [Rect2(-10.85, 4.0, 0.7, 0.45), 0.7, Color(0.7, 0.72, 0.73)], [Rect2(6.3, 4.0, 0.6, 0.6), 0.3, Color(0.5, 0.36, 0.25)]]
const LOADS := [[Rect2(9.45, -4.95, 1.5, 0.8), 0.45]]
## What the shop shows its goods on, see ShopFit; in the places where pallets with cartons stood in the way.
const SHOWCASE := Rect2(4.1, 0.95, 1.1, 0.95)
const PYRAMID := Rect2(-5.9, 0.9, 1.1, 0.9)
const BOTTLES := Rect2(-10.95, 0.9, 1.2, 1.0)
## Two low plinths, one on either side of the showcase: what the shop has in for the season, seen from where he starts.
const FIREWORKS := Rect2(3.42, 1.0, 0.64, 0.86)
const GARDEN := Rect2(5.25, 1.0, 3.2, 0.9)
const PLATES := Rect2(-6.4, 6.45, 1.2, 1.0)
const TOYS := Rect2(1.6, 6.45, 1.0, 1.0)
const BELT := Rect2(3.6, -2.1, 1.65, 0.6)                ## up to the till
const WINDOW := [Vector2(4.95, 3.85), 3, 1.3, 1.1]         ## from where, how many panes, how wide and how high each is
## On each of RACKS, shelf by shelf from below, what is sold where there would else be a carton. Empty: cartons.
const SOLD := [[&"ringbind", &"", &"ringbind", &""], [&"maling", &"", &"", &"maling"], [&"aeske", &"", &"krus"], [&"daase", &"", &"flaske"], [&"tallerken", &"", &"glas"], [&"boette", &"", &"shaker"]]
## Lit, on top of each of RACKS: what it says and its colour. And one on the wall beside the door.
const LIT := [["KONTORVARER", Color(0.35, 0.85, 1.0)], ["ALT TIL HUSET", Color(1.0, 0.62, 0.15)], ["KAFFE & TE", Color(1.0, 0.75, 0.25)], ["DAGLIGVARER", Color(0.5, 1.0, 0.45)], ["TIL KØKKENET", Color(1.0, 0.5, 0.45)], ["SPORT -30 %", Color(0.9, 0.6, 1.0)]]
const OFFER := ["ALT SKAL VÆK", Vector3(2.03, 1.6, BACK), Color(1.0, 0.25, 0.3)]
## Room on the floor of the builders' market for four things more, a metre each way round these.
const TO_LET: Array[Vector2] = [Vector2(4.6, -6.3), Vector2(5.8, -5.9), Vector2(7.0, -5.9), Vector2(5.8, -4.6)]
## Yellow lines on the floor, from the door in to the middle.
const LINES := [Rect2(2.72, -7.5, 0.08, 4.5), Rect2(3.82, -7.5, 0.08, 4.5)]
## Turned to lie along the shelf instead of across it, or on its side (degrees).
const TURNED := {&"leaf_blower": Vector3(0, 90, 0), &"pizza_peel": Vector3(0, 90, 0), &"jump_rope": Vector3(0, 90, 0), &"resistance_band": Vector3(0, 90, 0),
	&"wrench": Vector3(0, 0, 90), &"hammer": Vector3(0, 0, 90), &"yoga_mat": Vector3(0, 0, 90), &"freezer_lid": Vector3(-90, 0, 0), &"pallet": Vector3(-90, 0, 0),
	&"angle_grinder": Vector3(-90, 0, 0), &"katana": Vector3(-90, 0, 90),
	&"brush_cutter": Vector3(-90, 0, 90), &"weed_burner": Vector3(-90, 0, 90)}
