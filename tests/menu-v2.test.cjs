const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), ts=require("typescript");
require.extensions[".ts"]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
const menu=require("../lib/menu.ts");
const {checkedNutrition}=require("../lib/nutrition.ts");
const qty=require("../lib/ingredient-quantities.ts");
const {aggregateIngredients}=require("../lib/shopping-list.ts");

const prefs={restrictions:[],cuisinePref:"ambas",allergies:null,excludedFoods:null};
const target={calories:2500,protein_g:140,carbs_g:300,fat_g:80,protein_pct:22,carbs_pct:48,fat_pct:30};
function recipe(id,meal_types,calories,extra={}){
  return {id,name:"Receta "+id,origin:"argentina",calories,protein_g:calories*.056,carbs_g:calories*.12,fat_g:calories*.032,prep_minutes:20,
    gluten_free:true,vegetarian:true,vegan:true,lactose_free:true,meal_types,servings:1,
    ingredients:[{item:"papa",cantidad:"100 g"}],min_portion:.75,max_portion:1.5,image_url:null,allergens:null,allergens_verified:false,...extra};
}
const recipes=["desayuno","almuerzo","merienda","cena","snack"].flatMap((type,t)=>Array.from({length:8},(_,i)=>recipe(type+i,[type],[390,500,340,500,310][t]+i%3*5)));

test("cantidades: fracciones, decimales, litros, gramos; no mezcla estados",()=>{
  assert.deepEqual(qty.parseQuantity("1/2 u"),{amount:.5,unit:"u"});
  assert.deepEqual(qty.parseQuantity("3/4 taza"),{amount:.75,unit:"taza"});
  assert.deepEqual(qty.parseQuantity("1 taza cocidos"),{amount:1,unit:"taza cocido"});
  assert.deepEqual(qty.parseQuantity("1 taza cocidas"),{amount:1,unit:"taza cocido"});
  assert.deepEqual(qty.parseQuantity("1 l"),{amount:1000,unit:"ml"});
  assert.deepEqual(qty.parseQuantity("0,5 kg"),{amount:500,unit:"g"});
  assert.equal(qty.parseQuantity("a gusto"),null);
  assert.equal(qty.parseQuantity("para dippear"),null);
  assert.equal(qty.parseQuantity("1/0 u"),null);
  assert.equal(qty.scaleIngredientQuantity("400 g",1.5/2),"300 g");
});
test("todas las cantidades numéricas de la auditoría tienen conversión",()=>{
  const audit=["1 u","1 cda","1/2 u","2 u","150 g","1 cdta","200 g","100 g","30 g","300 g","1/4 u","40 g","80 g","1 diente","1 taza","50 g","400 g","1/2 taza","2 cdas","2 cdtas","200 ml","3 u","5 u","6 u","60 g","1 atado","1 hoja","1 l","1 taza cocidas","1 taza cocidos","1/2 diente","10 u","12 u","15 g","180 g","2 dientes","2 hojas","2 rebanadas","250 g","3 dientes","3/4 taza","300 ml","4 u","500 g","60 ml"];
  for(const q of audit) assert.ok(qty.parseQuantity(q),q);
});
test("agregación semanal cuenta cada aparición y respeta rendimiento",()=>{
  const batch={ingredients:[{item:"pechuga de pollo",cantidad:"400 g"},{item:"huevo",cantidad:"2 u"},{item:"papa",cantidad:"1/2 u"}],factor:1.5/2};
  const items=aggregateIngredients([batch,batch,{ingredients:[{item:"pechuga de pollo",cantidad:"0,2 kg"},{item:"pan rallado integral",cantidad:"30 g"},{item:"cilantro",cantidad:"a gusto"}],factor:1}]);
  assert.equal(items.find(x=>x.name==="Pechuga de pollo").quantity,"800 g");
  assert.equal(items.find(x=>x.name==="Huevo").quantity,"3 unidades");
  assert.equal(items.find(x=>x.name==="Papa").category,"verduras");
  assert.equal(items.find(x=>x.name==="Cilantro").category,"verduras");
  assert.equal(items.find(x=>x.name==="Pan rallado integral").category,"almacen");
  const states=aggregateIngredients([{ingredients:[{item:"arroz",cantidad:"1 taza cocidos"},{item:"arroz",cantidad:"1 taza"},{item:"arroz",cantidad:"100 g"}],factor:1}]);
  assert.match(states[0].quantity,/cocido/);
  assert.match(states[0].quantity,/100 g/);
});
test("restricciones, preferencias, alergias y exclusiones",()=>{
  const r=recipe("a",["almuerzo"],400);
  assert.equal(menu.compatibleRecipe(r,"almuerzo",prefs),true);
  assert.equal(menu.compatibleRecipe(r,"almuerzo",{...prefs,cuisinePref:"brasil"}),false);
  assert.equal(menu.compatibleRecipe({...r,vegan:false},"almuerzo",{...prefs,restrictions:["vegano"]}),false);
  assert.equal(menu.compatibleRecipe(r,"almuerzo",{...prefs,excludedFoods:"PÁPA"}),false);
  assert.equal(menu.compatibleRecipe(r,"almuerzo",{...prefs,allergies:"maní"}),false);
  assert.equal(menu.compatibleRecipe(r,"almuerzo",{...prefs,restrictions:["sin_gluten"]}),false);
  assert.equal(menu.generateWeeklyMenu(recipes,target,{...prefs,allergies:"maní"}),null);
  assert.equal(menu.generateWeeklyMenu(recipes.filter(r=>!r.meal_types.includes("cena")),target,prefs),null);
});
test("plan semanal: 4-6 comidas, orden, porciones, variedad, objetivo factible",()=>{
  const rows=menu.generateWeeklyMenu(recipes,target,prefs);
  assert.ok(rows&&rows.length>=28&&rows.length<=42);
  for(let day=0;day<7;day++){
    const meals=rows.filter(row=>row.day_of_week===day);
    assert.equal(new Set(meals.map(m=>m.recipe_id)).size,meals.length);
    assert.equal(new Set(meals.map(m=>m.meal_order)).size,meals.length);
    assert.ok([1,3,4,6].every(slot=>meals.some(m=>m.meal_order===slot)));
    assert.ok(meals.every(m=>m.portion_multiplier>=.75&&m.portion_multiplier<=1.5&&menu.SLOT_TYPES[m.meal_order]===m.meal_type));
    const total=menu.totalNutrition(meals.map(m=>({recipe:recipes.find(r=>r.id===m.recipe_id),portion:m.portion_multiplier})));
    assert.ok(Math.abs(total.calories-target.calories)/target.calories<=.05,JSON.stringify(total));
  }
  assert.ok(new Set(rows.map(r=>r.recipe_id)).size>10);
});
test("alternativa no repite plato ni hermanos y respeta porción",()=>{
  const r=recipes.find(r=>r.meal_types.includes("almuerzo"));
  const sibling=recipes.find(x=>x.meal_types.includes("almuerzo")&&x.id!==r.id);
  const alt=menu.pickAlternative(recipes,"almuerzo",target,prefs,r.id,[{recipe:sibling,portion:1}],3);
  assert.ok(alt&&alt.recipe.id!==r.id&&alt.recipe.id!==sibling.id&&alt.portion>=.75&&alt.portion<=1.5);
});
test("perfil inválido, menor o objetivo de reducción no admitido",()=>{
  const p={sex:"masculino",age:45,height_cm:190,weight_kg:96,activity_level:"moderado",goal:"mantener"};
  assert.ok(checkedNutrition(p));
  assert.equal(checkedNutrition({...p,age:15}),null);
  assert.equal(checkedNutrition({...p,weight_kg:NaN}),null);
  assert.equal(checkedNutrition({...p,goal:"bajar_grasa",weight_kg:60}),null);
  assert.equal(menu.localDate(new Date("2026-12-28T01:00:00Z")),"2026-12-27");
});
