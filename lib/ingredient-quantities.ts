// Cantidades de la biblioteca: no se convierten tazas a gramos ni alimentos
// cocidos a crudos. Los modificadores se mantienen como parte de la unidad.
export type IngredientLine={item:string;cantidad?:string};
export type ParsedQuantity={amount:number;unit:string};
const UNITS:Record<string,[string,number]>={
  g:["g",1],gramo:["g",1],gramos:["g",1],kg:["g",1000],
  ml:["ml",1],l:["ml",1000],litro:["ml",1000],litros:["ml",1000],
  u:["u",1],unidad:["u",1],unidades:["u",1],
  cda:["cda",1],cdas:["cda",1],cdta:["cdta",1],cdtas:["cdta",1],
  taza:["taza",1],tazas:["taza",1],
  diente:["diente",1],dientes:["diente",1],hoja:["hoja",1],hojas:["hoja",1],
  rebanada:["rebanada",1],rebanadas:["rebanada",1],atado:["atado",1],atados:["atado",1],
};
export function parseQuantity(raw:string):ParsedQuantity|null {
  const m=raw.trim().toLowerCase().match(/^(?:(\d+)\s+)?(\d+\/\d+|\d+(?:[.,]\d+)?)\s+([a-záéíóú]+)(?:\s+(cocidos?|cocidas?|crudos?|crudas?))?$/u);
  if(!m||!UNITS[m[3]]) return null;
  const fraction=m[2].split("/");
  const quantity=fraction.length===2?Number(fraction[0])/Number(fraction[1]):Number(m[2].replace(",","."));
  const value=Number(m[1]??0)+quantity;
  if(!Number.isFinite(value)||value<0) return null;
  const [base,factor]=UNITS[m[3]];
  if(m[1] && fraction.length!==2) return null;
  const suffix=m[4]?m[4].startsWith("cocid")?" cocido":" crudo":"";
  return {amount:value*factor,unit:base+suffix};
}
export function formatAmount(amount:number) {return amount.toLocaleString("es-AR",{maximumFractionDigits:3,useGrouping:false});}
export function displayQuantity(q:ParsedQuantity) {
  const [unit,...modifier]=q.unit.split(" ");
  const plural:Record<string,string>={u:"unidades",cda:"cdas",cdta:"cdtas",taza:"tazas",diente:"dientes",hoja:"hojas",rebanada:"rebanadas",atado:"atados"};
  const label=unit==="u"&&q.amount===1?"unidad":q.amount===1?unit:plural[unit]??unit;
  return `${formatAmount(q.amount)} ${label}${modifier.length?" ("+modifier.join(" ")+")":""}`;
}
export function scaleIngredientQuantity(raw:string|undefined,factor:number):string {
  if(!raw?.trim()) return "Cantidad a revisar";
  const parsed=parseQuantity(raw);
  if(parsed) return displayQuantity({...parsed,amount:parsed.amount*factor});
  if(/^(a gusto|para dippear)$/i.test(raw.trim())) return raw;
  return `${raw} (cantidad base; revisar ajuste × ${formatAmount(factor)})`;
}
